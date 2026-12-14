import { useEffect, useState } from 'react';
import { CheckCircle2, Mail, ShieldCheck, X } from 'lucide-react';
import { api } from '../api/client';
import type { PublicUser } from '../types';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: (user: PublicUser) => void;
}

export function AuthModal({ open, onClose, onSuccess }: AuthModalProps) {
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [xHandle, setXHandle] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [magicSent, setMagicSent] = useState<string | null>(null);
  const [providers, setProviders] = useState({
    x_oauth_enabled: false,
    github_oauth_enabled: false,
    google_oauth_enabled: false,
    magic_link_enabled: false,
    dev_email_login_enabled: true,
  });

  useEffect(() => {
    if (open) {
      setError(null);
      setMagicSent(null);
      api.authProviders().then(setProviders).catch(() => {});
    }
  }, [open]);

  if (!open) return null;

  const currentPath = window.location.pathname + window.location.search;
  const nextUrl = encodeURIComponent(currentPath);
  // Google sign-in is hidden until its return address is approved in the
  // Google Cloud console (it fails with redirect_uri_mismatch today).
  const showGoogle = false && providers.google_oauth_enabled;
  const oauthCount = [
    showGoogle,
    providers.x_oauth_enabled,
    providers.github_oauth_enabled,
  ].filter(Boolean).length;
  const hasOAuth = oauthCount > 0;
  const showEmailForm = providers.magic_link_enabled || providers.dev_email_login_enabled;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (providers.magic_link_enabled) {
        const res = await api.requestMagicLink({
          email,
          display_name: displayName || undefined,
          x_handle: xHandle || undefined,
          next: currentPath,
        });
        setMagicSent(res.message);
      } else {
        const res = await api.devLogin({
          email,
          display_name: displayName || undefined,
          x_handle: xHandle || undefined,
        });
        onSuccess(res.user);
        onClose();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4 backdrop-blur-[1px]">
      <div className="w-full max-w-md rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 shadow-xl">
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-lg font-bold tracking-tight text-[var(--ink-primary)]">Sign in</h2>
            <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
              Publish your map or claim a draft.
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {hasOAuth && (
          <>
            <div className={`mt-4 grid gap-2 ${oauthCount >= 2 ? 'grid-cols-2' : 'grid-cols-1'}`}>
              {showGoogle && (
                <a
                  href={`/auth/google/start?next=${nextUrl}`}
                  className={`flex items-center justify-center gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2.5 text-xs font-semibold text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)] ${oauthCount === 3 ? 'col-span-2' : ''}`}
                >
                  <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 shrink-0" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47a5.53 5.53 0 0 1-2.4 3.63v3.02h3.88c2.27-2.09 3.54-5.17 3.54-8.89Z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.07 7.94-2.91l-3.88-3.02c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.27v3.12A12 12 0 0 0 12 24Z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.28 14.27a7.2 7.2 0 0 1 0-4.54V6.61H1.27a12 12 0 0 0 0 10.78l4.01-3.12Z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.78c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.27 6.61l4.01 3.12C6.23 6.89 8.88 4.78 12 4.78Z"
                    />
                  </svg>
                  Continue with Google
                </a>
              )}
              {providers.x_oauth_enabled && (
                <a
                  href={`/auth/x/start?next=${nextUrl}`}
                  className="flex items-center justify-center gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2.5 text-xs font-semibold text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)]"
                >
                  <span>𝕏</span> Continue with X
                </a>
              )}
              {providers.github_oauth_enabled && (
                <a
                  href={`/auth/github/start?next=${nextUrl}`}
                  className="flex items-center justify-center gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2.5 text-xs font-semibold text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)]"
                >
                  <svg viewBox="0 0 24 24" fill="currentColor" className="h-3.5 w-3.5 shrink-0" aria-hidden="true">
                    <path
                      fillRule="evenodd"
                      clipRule="evenodd"
                      d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
                    />
                  </svg>
                  Continue with GitHub
                </a>
              )}
            </div>

            {showEmailForm && (
              <div className="my-4 flex items-center gap-3">
                <div className="h-px flex-1 bg-[var(--border-hairline)]" />
                <span className="font-mono-meta text-[10px] uppercase tracking-wider text-[var(--ink-muted)]">
                  or email
                </span>
                <div className="h-px flex-1 bg-[var(--border-hairline)]" />
              </div>
            )}
          </>
        )}

        {magicSent ? (
          <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-950">
            <div className="flex items-center gap-2 font-semibold">
              <CheckCircle2 className="h-4 w-4 text-emerald-700" />
              Sign-in link sent
            </div>
            <p className="mt-1 leading-relaxed text-emerald-900">{magicSent}</p>
          </div>
        ) : showEmailForm ? (
          <form onSubmit={handleSubmit} className="mt-4 space-y-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--ink-secondary)]">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@domain.org"
                className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-sm focus:border-[var(--ink-primary)] focus:outline-none"
              />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--ink-secondary)]">Name</label>
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Jane Doe"
                  className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-sm focus:border-[var(--ink-primary)] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--ink-secondary)]">X handle (optional)</label>
                <input
                  type="text"
                  value={xHandle}
                  onChange={(e) => setXHandle(e.target.value)}
                  placeholder="@handle"
                  className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-sm focus:border-[var(--ink-primary)] focus:outline-none"
                />
              </div>
            </div>

            {error && <p className="text-xs font-medium text-rose-700">{error}</p>}

            <button
              type="submit"
              disabled={loading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[var(--ink-primary)] px-4 py-2.5 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-50"
            >
              {providers.magic_link_enabled && <Mail className="h-4 w-4" />}
              {loading
                ? 'Sending…'
                : providers.magic_link_enabled
                  ? 'Email me a sign-in link'
                  : 'Continue'}
            </button>
          </form>
        ) : (
          !hasOAuth && (
            <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
              No sign-in provider configured yet. Set Google OAuth, X OAuth, GitHub OAuth, or Resend API keys on the server.
            </p>
          )
        )}

        <div className="mt-4 flex items-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2.5 text-[11px] text-[var(--ink-secondary)]">
          <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-700" />
          <span>Open JSON data · Ed25519-signed · Export your key anytime.</span>
        </div>
      </div>
    </div>
  );
}
