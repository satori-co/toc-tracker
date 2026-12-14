//! Maintainer revisions to community-written pages, applied at startup.
//!
//! `seed/revisions.json` holds rewritten or new community-written pages. On every start the
//! server applies each one that is not live yet. A revision is skipped when:
//!   - the page has been claimed or is written by its owner (we never write over a person), or
//!   - any version of the page already carries the same changelog note (already applied).
//! So this is safe to run on every deploy, and a failure in one page never stops the server.

use anyhow::{anyhow, Result};
use chrono::Utc;
use serde::Deserialize;
use sha2::{Digest, Sha256};
use toc_core::model::*;
use toc_core::validate::normalize_and_validate_snapshot;
use tracing::{info, warn};

use crate::repo::Repository;

const REVISIONS_JSON: &str = include_str!("../../../seed/revisions.json");

#[derive(Debug, Clone, Deserialize)]
pub struct PageRevision {
    pub handle: String,
    pub display_name: String,
    pub role_or_affiliation: String,
    pub one_line_stance: String,
    pub summary: String,
    pub bio_url: String,
    pub tag: String,
    pub changelog_note: String,
    pub nodes: Vec<RevisionNode>,
    pub edges: Vec<RevisionEdge>,
    pub update_criteria: Vec<RevisionCriterion>,
    pub references: Vec<ReferenceLink>,
    /// Only used when the page is new. Defaults to an organization.
    #[serde(default)]
    pub kind: Option<ActorKind>,
}

#[derive(Debug, Clone, Deserialize)]
pub struct RevisionNode {
    pub local_id: String,
    pub stage: Stage,
    pub stance: NodeStance,
    pub title: String,
    pub description: String,
    pub credence: Option<CredenceBand>,
    pub is_crux: bool,
    pub bet_priority: Option<BetPriority>,
    pub note: Option<String>,
    pub citations: Vec<Citation>,
    /// An existing claim to reuse. Only honored when its title and stage match exactly.
    pub reuse_concept_id: Option<String>,
    /// An existing shared topic this claim belongs under. The claim keeps its own title and
    /// text; it is only grouped with the topic. Honored when the topic exists at the same stage.
    #[serde(default)]
    pub topic_concept_id: Option<String>,
}

#[derive(Debug, Clone, Deserialize)]
pub struct RevisionEdge {
    pub source: String,
    pub target: String,
    pub relation: EdgeRelation,
}

#[derive(Debug, Clone, Deserialize)]
pub struct RevisionCriterion {
    pub target_local_id: Option<String>,
    pub trigger: String,
    pub timeframe: Option<String>,
    pub pivot_action: String,
    pub status: CriterionStatus,
    #[serde(default)]
    pub evidence_urls: Vec<String>,
}

pub fn load_revisions() -> Vec<PageRevision> {
    serde_json::from_str(REVISIONS_JSON).expect("seed/revisions.json must be a valid list of page revisions")
}

#[derive(Debug, PartialEq, Eq)]
pub enum Outcome {
    Applied,
    AlreadyLive,
    SkippedClaimed,
}

fn short_hash(parts: &[&str]) -> String {
    let mut hasher = Sha256::new();
    for p in parts {
        hasher.update(p.as_bytes());
        hasher.update([0u8]);
    }
    hex::encode(hasher.finalize())[..24].to_string()
}

fn initials(name: &str) -> String {
    let s: String = name
        .split_whitespace()
        .filter_map(|w| w.chars().next())
        .take(2)
        .collect::<String>()
        .to_uppercase();
    if s.is_empty() {
        "AI".into()
    } else {
        s
    }
}

/// Pages we drafted and later took down. A page its owner has claimed is never removed.
pub const REMOVED_HANDLES: &[&str] = &["marius-hobbhahn", "claim-test"];

pub async fn remove_page(repo: &dyn Repository, handle: &str) -> Result<bool> {
    let Some(actor) = repo.get_actor_by_handle(handle).await? else { return Ok(false) };
    if actor.authorship_status != AuthorshipStatus::CommunityDraft || actor.owner_user_id.is_some() {
        return Ok(false);
    }
    repo.delete_actor(&actor.id).await?;
    Ok(true)
}

/// Apply every revision that is not live yet. Never fails the caller: problems are logged per page.
pub async fn apply_seed_revisions(repo: &dyn Repository) {
    for handle in REMOVED_HANDLES {
        match remove_page(repo, handle).await {
            Ok(true) => info!(handle, "Removed page"),
            Ok(false) => {}
            Err(e) => warn!(handle, error = %e, "Page removal failed; left as it was"),
        }
    }
    let mut applied = 0;
    for rev in load_revisions() {
        match apply_revision(repo, &rev).await {
            Ok(Outcome::Applied) => {
                applied += 1;
                info!(handle = %rev.handle, "Applied page revision");
            }
            Ok(Outcome::AlreadyLive) => {}
            Ok(Outcome::SkippedClaimed) => {
                info!(handle = %rev.handle, "Page revision skipped: page is claimed or written by its owner");
            }
            Err(e) => warn!(handle = %rev.handle, error = %e, "Page revision failed; left as it was"),
        }
    }
    if applied > 0 {
        info!(applied, "Page revisions applied");
    }
}

pub async fn apply_revision(repo: &dyn Repository, rev: &PageRevision) -> Result<Outcome> {
    let existing = repo.get_actor_by_handle(&rev.handle).await?;

    let (mut actor, snapshots) = match existing {
        Some(actor) => {
            if actor.authorship_status != AuthorshipStatus::CommunityDraft || actor.owner_user_id.is_some() {
                return Ok(Outcome::SkippedClaimed);
            }
            let snaps = repo.list_snapshots_for_actor(&actor.id).await?;
            if snaps.iter().any(|s| s.changelog_note.as_deref() == Some(rev.changelog_note.as_str())) {
                return Ok(Outcome::AlreadyLive);
            }
            (actor, snaps)
        }
        None => (
            Actor {
                id: format!("act_{}", rev.handle.replace('-', "_")),
                handle: rev.handle.clone(),
                display_name: rev.display_name.clone(),
                kind: rev.kind.unwrap_or(ActorKind::Organization),
                role_or_affiliation: String::new(),
                one_line_stance: None,
                contact_preference: None,
                essay_markdown: None,
                references: Vec::new(),
                bio_url: None,
                avatar_initials: initials(&rev.display_name),
                authorship_status: AuthorshipStatus::CommunityDraft,
                owner_user_id: None,
                verified_provider: None,
                verified_handle: None,
                arweave_pubkey: None,
                primary_snapshot_id: None,
                tags: vec![rev.tag.clone()],
                created_at: Utc::now(),
            },
            Vec::new(),
        ),
    };

    // Work out which claim each node points to. New claims get an id derived from their text,
    // so a second run finds them instead of creating copies.
    let live_concepts = repo.list_concepts().await?;
    let mut to_create: Vec<Concept> = Vec::new();
    let mut nodes: Vec<SnapshotNode> = Vec::new();
    for n in &rev.nodes {
        let reused = n.reuse_concept_id.as_ref().and_then(|cid| {
            live_concepts
                .iter()
                .find(|c| &c.id == cid && c.title == n.title && c.stage == n.stage)
                .map(|c| c.id.clone())
        });
        let concept_id = match reused {
            Some(id) => id,
            None => {
                let id = format!("cpt_rev_{}", short_hash(&[&rev.handle, &n.local_id, &n.title, &n.description]));
                let topic = n.topic_concept_id.as_ref().and_then(|tid| {
                    live_concepts.iter().find(|c| &c.id == tid && c.stage == n.stage)
                });
                if !live_concepts.iter().any(|c| c.id == id) && !to_create.iter().any(|c| c.id == id) {
                    to_create.push(Concept {
                        schema_version: CURRENT_SCHEMA_VERSION,
                        id: id.clone(),
                        stage: n.stage,
                        title: n.title.clone(),
                        description: n.description.clone(),
                        parent_concept_id: topic.map(|c| c.id.clone()),
                        root_concept_id: topic.map(|c| c.root_concept_id.clone()).unwrap_or_else(|| id.clone()),
                        tags: Vec::new(),
                        created_by_actor_id: None,
                        arweave_tx_id: None,
                        created_at: Utc::now(),
                    });
                }
                id
            }
        };
        nodes.push(SnapshotNode {
            local_id: n.local_id.clone(),
            concept_id,
            stage: n.stage,
            stance: n.stance,
            is_load_bearing_crux: n.is_crux,
            credence: if n.stance == NodeStance::Rejected { None } else { n.credence.map(Credence::qualitative) },
            bet_priority: n.bet_priority,
            note: n.note.clone(),
            citations: n.citations.clone(),
        });
    }

    let latest = snapshots.iter().max_by_key(|s| s.version);
    let mut snapshot = ToCSnapshot {
        schema_version: CURRENT_SCHEMA_VERSION,
        id: format!("snp_rev_{}", short_hash(&[&rev.handle, &rev.changelog_note])),
        actor_id: actor.id.clone(),
        version: latest.map(|s| s.version + 1).unwrap_or(1),
        previous_snapshot_id: latest.map(|s| s.id.clone()),
        authorship_mode: AuthorshipMode::CommunityDraft,
        summary: rev.summary.clone(),
        essay_markdown: None,
        changelog_note: Some(rev.changelog_note.clone()),
        nodes,
        edges: rev
            .edges
            .iter()
            .map(|e| SnapshotEdge {
                id: format!("e_{}_{}", e.source, e.target),
                source_local_id: e.source.clone(),
                target_local_id: e.target.clone(),
                relation: Some(e.relation),
                note: None,
            })
            .collect(),
        update_criteria: rev
            .update_criteria
            .iter()
            .enumerate()
            .map(|(i, u)| UpdateCriterion {
                id: format!("uc_{}", i + 1),
                target_local_id: u.target_local_id.clone(),
                trigger: u.trigger.clone(),
                timeframe: u.timeframe.clone(),
                pivot_action: u.pivot_action.clone(),
                status: u.status,
                evidence_urls: u.evidence_urls.clone(),
            })
            .collect(),
        omissions: Vec::new(),
        published_at: Utc::now(),
        arweave_tx_id: None,
    };

    // Check the whole page before writing anything, so a bad revision changes nothing.
    if let Err(errs) = normalize_and_validate_snapshot(&mut snapshot) {
        let msgs: Vec<String> = errs.into_iter().map(|e| e.to_string()).collect();
        return Err(anyhow!("revision does not validate: {}", msgs.join("; ")));
    }

    actor.display_name = rev.display_name.clone();
    actor.role_or_affiliation = rev.role_or_affiliation.clone();
    actor.one_line_stance = Some(rev.one_line_stance.clone());
    actor.bio_url = Some(rev.bio_url.clone());
    actor.references = rev.references.clone();
    repo.upsert_actor(actor).await?;

    for concept in to_create {
        repo.create_concept(concept).await?;
    }
    repo.publish_snapshot(snapshot).await?;
    Ok(Outcome::Applied)
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::repo::MemoryRepo;

    async fn seeded() -> MemoryRepo {
        let repo = MemoryRepo::new();
        repo.seed_if_empty().await.unwrap();
        repo
    }

    #[test]
    fn revisions_file_is_clean() {
        let revs = load_revisions();
        assert!(!revs.is_empty());
        for r in &revs {
            assert!(r.display_name.chars().count() <= 80, "{}", r.handle);
            assert!(r.role_or_affiliation.chars().count() <= 160, "{}", r.handle);
            assert!(r.one_line_stance.chars().count() <= 240, "{}", r.handle);
            assert!(r.bio_url.starts_with("https://"), "{}", r.handle);
            assert!(!r.changelog_note.trim().is_empty(), "{}", r.handle);
            for n in &r.nodes {
                assert!(n.title.chars().count() <= 140, "{} {}", r.handle, n.local_id);
                assert!(n.description.chars().count() <= 500, "{} {}", r.handle, n.local_id);
                assert!(!n.citations.is_empty(), "{} {} needs a source", r.handle, n.local_id);
            }
        }
    }

    #[tokio::test]
    async fn every_revision_applies_once_and_only_once() {
        let repo = seeded().await;
        let concepts_before = repo.list_concepts().await.unwrap().len();
        for rev in load_revisions() {
            let had_page = repo.get_actor_by_handle(&rev.handle).await.unwrap().is_some();
            let outcome = apply_revision(&repo, &rev).await.unwrap();
            assert_eq!(outcome, Outcome::Applied, "{}", rev.handle);

            let actor = repo.get_actor_by_handle(&rev.handle).await.unwrap().unwrap();
            assert_eq!(actor.display_name, rev.display_name);
            assert_eq!(actor.authorship_status, AuthorshipStatus::CommunityDraft);
            assert!(actor.owner_user_id.is_none());
            let snaps = repo.list_snapshots_for_actor(&actor.id).await.unwrap();
            assert_eq!(snaps.len(), if had_page { 2 } else { 1 }, "{}", rev.handle);
            let primary = repo
                .get_snapshot_by_id(actor.primary_snapshot_id.as_deref().unwrap())
                .await
                .unwrap()
                .unwrap();
            assert_eq!(primary.changelog_note.as_deref(), Some(rev.changelog_note.as_str()));
            assert_eq!(primary.authorship_mode, AuthorshipMode::CommunityDraft);
            assert_eq!(primary.nodes.len(), rev.nodes.len());
        }
        let concepts_after = repo.list_concepts().await.unwrap().len();
        assert!(concepts_after > concepts_before);

        // A second pass changes nothing.
        for rev in load_revisions() {
            assert_eq!(apply_revision(&repo, &rev).await.unwrap(), Outcome::AlreadyLive, "{}", rev.handle);
        }
        assert_eq!(repo.list_concepts().await.unwrap().len(), concepts_after);
    }

    #[tokio::test]
    async fn each_new_claim_carries_this_pages_own_text() {
        let repo = seeded().await;
        let rev = load_revisions().into_iter().find(|r| r.handle == "buck-shlegeris-redwood").unwrap();
        apply_revision(&repo, &rev).await.unwrap();
        let actor = repo.get_actor_by_handle(&rev.handle).await.unwrap().unwrap();
        let primary = repo
            .get_snapshot_by_id(actor.primary_snapshot_id.as_deref().unwrap())
            .await
            .unwrap()
            .unwrap();
        let concepts = repo.list_concepts().await.unwrap();
        for (node, spec) in primary.nodes.iter().zip(rev.nodes.iter()) {
            let c = concepts.iter().find(|c| c.id == node.concept_id).unwrap();
            assert_eq!(c.title, spec.title);
            if spec.reuse_concept_id.is_none() {
                assert_eq!(c.description, spec.description);
            }
        }
    }

    #[tokio::test]
    async fn a_topic_link_groups_the_claim_and_keeps_its_own_text() {
        let repo = seeded().await;
        let before = repo.list_concepts().await.unwrap();
        let mut linked = 0;
        for rev in load_revisions() {
            apply_revision(&repo, &rev).await.unwrap();
            let concepts = repo.list_concepts().await.unwrap();
            let actor = repo.get_actor_by_handle(&rev.handle).await.unwrap().unwrap();
            let primary = repo
                .get_snapshot_by_id(actor.primary_snapshot_id.as_deref().unwrap())
                .await
                .unwrap()
                .unwrap();
            for (node, spec) in primary.nodes.iter().zip(rev.nodes.iter()) {
                let Some(tid) = &spec.topic_concept_id else { continue };
                let topic = before.iter().find(|c| &c.id == tid).unwrap_or_else(|| panic!("{} {}: no topic {tid}", rev.handle, spec.local_id));
                assert_eq!(topic.stage, spec.stage, "{} {}", rev.handle, spec.local_id);
                assert!(!matches!(spec.stage, Stage::Bet | Stage::Outcome), "{} {}", rev.handle, spec.local_id);
                let c = concepts.iter().find(|c| c.id == node.concept_id).unwrap();
                assert_eq!(c.root_concept_id, topic.root_concept_id);
                assert_eq!(c.parent_concept_id.as_deref(), Some(tid.as_str()));
                assert_eq!(c.title, spec.title);
                assert_eq!(c.description, spec.description);
                linked += 1;
            }
            let topics: Vec<_> = rev.nodes.iter().filter_map(|n| n.topic_concept_id.as_ref()).collect();
            let mut unique = topics.clone();
            unique.sort();
            unique.dedup();
            assert_eq!(topics.len(), unique.len(), "{} links two claims to one topic", rev.handle);
        }
        assert!(linked > 0);
    }

    #[tokio::test]
    async fn a_removed_page_goes_away_unless_claimed() {
        for r in load_revisions() {
            assert!(!REMOVED_HANDLES.contains(&r.handle.as_str()), "{} is both removed and revised", r.handle);
        }
        let repo = seeded().await;
        let h = REMOVED_HANDLES[0];
        let actor = repo.get_actor_by_handle(h).await.unwrap().unwrap();
        let others = repo.list_actors().await.unwrap().len() - 1;
        assert!(remove_page(&repo, h).await.unwrap());
        assert!(repo.get_actor_by_handle(h).await.unwrap().is_none());
        assert!(repo.list_snapshots_for_actor(&actor.id).await.unwrap().is_empty());
        assert_eq!(repo.list_actors().await.unwrap().len(), others);
        assert!(!remove_page(&repo, h).await.unwrap());

        let repo = seeded().await;
        let mut actor = repo.get_actor_by_handle(h).await.unwrap().unwrap();
        actor.authorship_status = AuthorshipStatus::Claimed;
        actor.owner_user_id = Some("usr_someone".into());
        repo.upsert_actor(actor).await.unwrap();
        assert!(!remove_page(&repo, h).await.unwrap());
        assert!(repo.get_actor_by_handle(h).await.unwrap().is_some());
    }

    #[tokio::test]
    async fn a_claimed_page_is_never_touched() {
        let repo = seeded().await;
        let rev = load_revisions().into_iter().find(|r| r.handle == "constellation").unwrap();
        let mut actor = repo.get_actor_by_handle(&rev.handle).await.unwrap().unwrap();
        let name_before = actor.display_name.clone();
        let primary_before = actor.primary_snapshot_id.clone();
        actor.authorship_status = AuthorshipStatus::Claimed;
        actor.owner_user_id = Some("usr_someone".into());
        repo.upsert_actor(actor).await.unwrap();

        assert_eq!(apply_revision(&repo, &rev).await.unwrap(), Outcome::SkippedClaimed);
        let after = repo.get_actor_by_handle(&rev.handle).await.unwrap().unwrap();
        assert_eq!(after.display_name, name_before);
        assert_eq!(after.primary_snapshot_id, primary_before);
    }
}
