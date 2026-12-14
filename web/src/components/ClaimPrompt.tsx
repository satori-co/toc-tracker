import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { X } from 'lucide-react';
import type { OwnedActorLink } from '../types';

const dismissedKey = (handle: string) => `toc_claim_prompt_dismissed:${handle.toLowerCase()}`;

function wasDismissed(handle: string) {
  try {
    return sessionStorage.getItem(dismissedKey(handle)) === '1';
  } catch {
    return false;
  }
}

/** After sign-in, tell a person about any unclaimed draft that is linked to their sign-in. */
export function ClaimPrompt({ pages }: { pages: OwnedActorLink[] }) {
  const location = useLocation();
  const [, setTick] = useState(0);
  if (location.pathname.startsWith('/studio')) return null;
  const here = decodeURIComponent(location.pathname).toLowerCase();
  const shown = pages.filter((p) => !wasDismissed(p.handle) && here !== `/a/${p.handle.toLowerCase()}`);
  if (shown.length === 0) return null;

  return (
    <div className="border-b border-amber-300 bg-[var(--semantic-crux-bg)]">
      {shown.map((p) => (
        <div
          key={p.handle}
          className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-2.5 text-sm text-[var(--ink-primary)] sm:px-6"
        >
          <p>
            We drafted a page for <strong>{p.display_name}</strong> from public writing. It is marked as not yet
            reviewed. Is that what you are here for?
          </p>
          <div className="flex items-center gap-2">
            <Link
              to={`/a/${encodeURIComponent(p.handle)}?review=1`}
              className="rounded-lg bg-[var(--ink-primary)] px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90"
            >
              Review and claim it
            </Link>
            <button
              type="button"
              aria-label="Not now"
              onClick={() => {
                try {
                  sessionStorage.setItem(dismissedKey(p.handle), '1');
                } catch {
                  // ignore
                }
                setTick((t) => t + 1);
              }}
              className="rounded p-1 hover:bg-black/5"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
