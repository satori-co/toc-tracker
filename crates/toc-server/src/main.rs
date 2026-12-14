mod ai;
mod auth;
mod og;
mod repo;
mod claim_access;
mod revisions;
mod routes;

use std::path::PathBuf;
use std::sync::Arc;
use std::time::Duration;

use toc_storage::{LocalMockAdapter, StorageAdapter, TurboArweaveAdapter};
use tracing::{error, info, warn};

use crate::repo::{MemoryRepo, PostgresRepo, Repository};
use crate::routes::{build_router, AppState};

fn resolve_database_url() -> Option<(String, &'static str)> {
    for var_name in [
        "DATABASE_URL",
        "DATABASE_PRIVATE_URL",
        "DATABASE_PUBLIC_URL",
        "POSTGRES_URL",
    ] {
        if let Ok(val) = std::env::var(var_name) {
            let trimmed = val.trim();
            if trimmed.starts_with("postgres://") || trimmed.starts_with("postgresql://") {
                return Some((trimmed.to_string(), var_name));
            }
        }
    }
    // Assemble from standard Railway/libpq PG* env vars if present
    let host = std::env::var("PGHOST").ok().map(|s| s.trim().to_string()).filter(|s| !s.is_empty())?;
    let user = std::env::var("PGUSER").ok().map(|s| s.trim().to_string()).filter(|s| !s.is_empty())?;
    let db = std::env::var("PGDATABASE").ok().map(|s| s.trim().to_string()).filter(|s| !s.is_empty())?;
    let pass = std::env::var("PGPASSWORD").unwrap_or_default();
    let port = std::env::var("PGPORT").ok().map(|s| s.trim().to_string()).filter(|s| !s.is_empty()).unwrap_or_else(|| "5432".into());
    let url = if pass.is_empty() {
        format!("postgres://{user}@{host}:{port}/{db}")
    } else {
        format!("postgres://{user}:{}@{host}:{port}/{db}", urlencoding::encode(&pass))
    };
    Some((url, "PGHOST/PGUSER/PGDATABASE"))
}

#[tokio::main]
async fn main() -> anyhow::Result<()> {
    let _ = dotenvy::dotenv();
    tracing_subscriber::fmt()
        .with_env_filter(
            tracing_subscriber::EnvFilter::try_from_default_env()
                .unwrap_or_else(|_| "toc_server=info,tower_http=info".into()),
        )
        .init();

    let (repo, repo_mode): (Arc<dyn Repository>, &'static str) = match resolve_database_url() {
        Some((url, source)) => {
            info!(source, "Connecting to PostgreSQL and running migrations...");
            (Arc::new(PostgresRepo::connect_and_migrate(&url).await?), "postgres")
        }
        None => {
            warn!("No valid PostgreSQL URL found (checked DATABASE_URL, DATABASE_PRIVATE_URL, DATABASE_PUBLIC_URL, POSTGRES_URL, PGHOST) — running with ephemeral MemoryRepo. Data & sessions will reset on restart!");
            (Arc::new(MemoryRepo::new()), "memory")
        }
    };
    repo.seed_if_empty().await?;
    // Maintainer rewrites of community-written pages. Skips claimed pages and anything already applied.
    revisions::apply_seed_revisions(repo.as_ref()).await;

    let storage: Arc<dyn StorageAdapter> = match std::env::var("ARWEAVE_UPLOAD_ENDPOINT") {
        Ok(endpoint) if !endpoint.trim().is_empty() => {
            let graphql = std::env::var("ARWEAVE_GRAPHQL_ENDPOINT")
                .unwrap_or_else(|_| "https://arweave.net/graphql".into());
            let token = std::env::var("ARWEAVE_API_TOKEN").ok();
            let signer_secret = std::env::var("ARWEAVE_SIGNER_SECRET_B64").ok();
            let adapter = TurboArweaveAdapter::new(endpoint.clone(), graphql, token, signer_secret);
            info!(
                endpoint = %endpoint,
                pubkey = %adapter.publisher_pubkey_b64(),
                "Using TurboArweaveAdapter (ANS-104 Ed25519)"
            );
            Arc::new(adapter)
        }
        _ => {
            info!("ARWEAVE_UPLOAD_ENDPOINT not set — using LocalMockAdapter for deterministic open-data archiving.");
            Arc::new(LocalMockAdapter)
        }
    };

    // When live Arweave Turbo is enabled, automatically backfill any seeded/unarchived primary snapshots (<100 KiB free tier)
    if storage.adapter_name() == "arweave-turbo" {
        match repo.enqueue_unarchived_snapshots(100).await {
            Ok(n) if n > 0 => info!(queued = n, "Enqueued unarchived primary snapshots for Arweave Turbo backfill"),
            Ok(_) => {}
            Err(e) => warn!("Arweave backfill enqueue check failed: {e}"),
        }
    }

    // Spawn background Arweave outbox publisher
    let bg_repo = repo.clone();
    let bg_storage = storage.clone();
    tokio::spawn(async move {
        let mut interval = tokio::time::interval(Duration::from_secs(3));
        loop {
            interval.tick().await;
            match bg_repo.pop_pending_outbox(10).await {
                Ok(items) => {
                    for item in items {
                        match bg_storage.publish(&item.envelope).await {
                            Ok(tx_id) => {
                                info!(
                                    record_type = %item.envelope.record_type,
                                    record_id = %item.envelope.record_id,
                                    arweave_tx = %tx_id,
                                    "Published open-data record"
                                );
                                let _ = bg_repo
                                    .mark_outbox_published(
                                        &item.id,
                                        &item.envelope.record_type,
                                        &item.envelope.record_id,
                                        &tx_id,
                                    )
                                    .await;
                            }
                            Err(e) => {
                                error!("Failed to publish outbox {}: {e}", item.id);
                                let _ = bg_repo.mark_outbox_failed(&item.id, &e.to_string()).await;
                            }
                        }
                    }
                }
                Err(e) => error!("Outbox poll error: {e}"),
            }
        }
    });

    let web_dist_dir = std::env::var("WEB_DIST_DIR")
        .map(PathBuf::from)
        .unwrap_or_else(|_| PathBuf::from("web/dist"));
    let port: u16 = std::env::var("PORT")
        .ok()
        .and_then(|p| p.parse().ok())
        .unwrap_or(3001);
    let public_base_url = std::env::var("PUBLIC_BASE_URL")
        .unwrap_or_else(|_| format!("http://localhost:{port}"));

    let state = Arc::new(AppState {
        repo,
        repo_mode,
        storage,
        oauth_states: auth::OAuthStateStore::default(),
        magic_links: auth::MagicLinkStore::default(),
        rate_limiter: routes::RateLimiter::default(),
        web_dist_dir,
        public_base_url,
    });

    let app = build_router(state);
    let addr = format!("0.0.0.0:{port}");
    let listener = tokio::net::TcpListener::bind(&addr).await?;
    info!("toctracker.com server listening on http://localhost:{port}");
    axum::serve(listener, app)
        .with_graceful_shutdown(shutdown_signal())
        .await?;
    Ok(())
}

async fn shutdown_signal() {
    let ctrl_c = async {
        let _ = tokio::signal::ctrl_c().await;
    };

    #[cfg(unix)]
    let terminate = async {
        if let Ok(mut sig) = tokio::signal::unix::signal(tokio::signal::unix::SignalKind::terminate()) {
            sig.recv().await;
        }
    };

    #[cfg(not(unix))]
    let terminate = std::future::pending::<()>();

    tokio::select! {
        _ = ctrl_c => {},
        _ = terminate => {},
    }
    info!("Received shutdown signal, draining active requests...");
}
