//! Who may claim each page by signing in.
//!
//! `seed/claim-access.json` lists, per page, extra X handles and the hashes of email addresses
//! that may claim it. Addresses are stored only as SHA-256 hashes, so the file names no one.
//! The X handle stored on the page itself keeps working as before.

use std::collections::HashMap;
use std::sync::OnceLock;

use serde::Deserialize;
use sha2::{Digest, Sha256};

use crate::repo::UserRecord;
use toc_core::model::Actor;

const CLAIM_ACCESS_JSON: &str = include_str!("../../../seed/claim-access.json");

#[derive(Debug, Clone, Default, Deserialize)]
pub struct PageAccess {
    #[serde(default)]
    pub x: Vec<String>,
    #[serde(default)]
    pub email_sha256: Vec<String>,
}

/// A seeded page with no X handle stored on it, given test-only access below.
#[cfg(test)]
pub const TEST_PAGE: &str = "holden-karnofsky";
#[cfg(test)]
pub const TEST_EMAIL: &str = "invited@example.test";

fn table() -> &'static HashMap<String, PageAccess> {
    static TABLE: OnceLock<HashMap<String, PageAccess>> = OnceLock::new();
    TABLE.get_or_init(|| {
        let raw: HashMap<String, PageAccess> = serde_json::from_str(CLAIM_ACCESS_JSON).expect("seed/claim-access.json must parse");
        #[allow(unused_mut)]
        let mut out: HashMap<String, PageAccess> = raw.into_iter().map(|(k, v)| (k.to_ascii_lowercase(), v)).collect();
        #[cfg(test)]
        out.insert(
            TEST_PAGE.into(),
            PageAccess { x: vec!["Extra_Claimer".into()], email_sha256: vec![email_hash(TEST_EMAIL)] },
        );
        out
    })
}

pub fn norm_handle(h: &str) -> String {
    h.trim().trim_start_matches('@').to_ascii_lowercase()
}

pub fn email_hash(email: &str) -> String {
    let mut hasher = Sha256::new();
    hasher.update(b"toc-claim-email:");
    hasher.update(email.trim().to_ascii_lowercase().as_bytes());
    hex::encode(hasher.finalize())
}

/// The sign-ins that can claim a page: X handles (lowercase, no @) and whether an email is on file.
pub struct Ways {
    pub x_handles: Vec<String>,
    email_hashes: Vec<String>,
}

impl Ways {
    pub fn has_email(&self) -> bool {
        !self.email_hashes.is_empty()
    }

    /// "x" or "email" when this sign-in may claim the page.
    pub fn matched(&self, user: &UserRecord) -> Option<&'static str> {
        if let Some(h) = user.verified_x_handle().map(norm_handle) {
            if !h.is_empty() && self.x_handles.contains(&h) {
                return Some("x");
            }
        }
        if let Some(e) = user.email.as_deref().filter(|e| e.contains('@')) {
            if self.email_hashes.contains(&email_hash(e)) {
                return Some("email");
            }
        }
        None
    }

    /// What to tell someone whose sign-in does not match.
    pub fn how_to(&self) -> String {
        let x = self.x_handles.iter().map(|h| format!("@{h}")).collect::<Vec<_>>().join(" or ");
        match (x.is_empty(), self.has_email()) {
            (false, true) => format!("To claim this page, sign in with X as {x}, or with the email address we wrote to you at."),
            (false, false) => format!("To claim this page, sign in with X as {x}."),
            (true, true) => "To claim this page, sign in with the email address we wrote to you at.".into(),
            (true, false) => "This page isn't linked to a sign-in yet. Send a claim request and we'll link it to your account.".into(),
        }
    }
}

pub fn ways_for(actor: &Actor) -> Ways {
    let extra = table().get(&actor.handle.to_ascii_lowercase()).cloned().unwrap_or_default();
    let mut x_handles: Vec<String> = Vec::new();
    for h in actor.verified_handle.iter().chain(extra.x.iter()) {
        let h = norm_handle(h);
        if !h.is_empty() && !x_handles.contains(&h) {
            x_handles.push(h);
        }
    }
    Ways { x_handles, email_hashes: extra.email_sha256.iter().map(|h| h.to_ascii_lowercase()).collect() }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn file_holds_hashes_and_handles_only() {
        assert!(!CLAIM_ACCESS_JSON.contains('@'), "no addresses or @ signs in seed/claim-access.json");
        for (page, access) in table().iter().filter(|(p, _)| p.as_str() != TEST_PAGE) {
            for h in &access.email_sha256 {
                assert!(h.len() == 64 && h.chars().all(|c| c.is_ascii_hexdigit()), "{page}: bad hash");
            }
            for x in &access.x {
                assert!(!x.is_empty() && x.chars().all(|c| c.is_ascii_alphanumeric() || c == '_'), "{page}: bad handle {x}");
            }
        }
    }

    #[test]
    fn every_listed_page_is_a_seeded_draft() {
        let revisions: Vec<serde_json::Value> = serde_json::from_str(include_str!("../../../seed/revisions.json")).unwrap();
        let bundle = include_str!("../../../seed/seed-bundle.json");
        for page in table().keys() {
            let known = revisions.iter().any(|r| r["handle"].as_str() == Some(page.as_str()))
                || bundle.contains(&format!("\"handle\": \"{page}\""))
                || bundle.contains(&format!("\"handle\":\"{page}\""));
            assert!(known, "{page} is not a page on the site");
        }
    }

    #[test]
    fn email_hash_ignores_case_and_spaces() {
        assert_eq!(email_hash(" Someone@Example.org "), email_hash("someone@example.org"));
        assert_ne!(email_hash("someone@example.org"), email_hash("someone@example.com"));
    }
}
