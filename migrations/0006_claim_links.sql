-- Private claim links: an admin makes a one-time link for an unclaimed page and sends it to
-- the person, who can then claim the page with any sign-in. Only the SHA-256 of the token is
-- stored. The previous_* columns hold what was on the page before the claim, so an admin can
-- undo it.
CREATE TABLE IF NOT EXISTS claim_links (
    id TEXT PRIMARY KEY,
    actor_id TEXT NOT NULL REFERENCES actors(id) ON DELETE CASCADE,
    token_hash TEXT NOT NULL UNIQUE,
    created_by_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expires_at TIMESTAMPTZ NOT NULL,
    revoked_at TIMESTAMPTZ,
    used_at TIMESTAMPTZ,
    used_by_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
    previous_verified_provider TEXT,
    previous_verified_handle TEXT,
    previous_arweave_pubkey TEXT
);

CREATE INDEX IF NOT EXISTS idx_claim_links_actor ON claim_links(actor_id, created_at DESC);
