import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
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

function dismiss(handle: string) {
  try {
    sessionStorage.setItem(dismissedKey(handle), '1');
  } catch {
    // ignore
  }
}

/** After sign-in, tell a person about an unclaimed draft that is linked to their sign-in. */
export function ClaimPrompt({ pages }: { pages: OwnedActorLink[] }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [, setTick] = useState(0);
  if (location.pathname.startsWith('/studio')) return null;
  const here = decodeURIComponent(location.pathname).toLowerCase();
  const page = pages.find((p) => !wasDismissed(p.handle) && here !== `/a/${p.handle.toLowerCase()}`);
  if (!page) return null;

  const close = () => {
    dismiss(page.handle);
    setTick((t) => t + 1);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4 backdrop-blur-[1px]">
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-md rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 shadow-xl"
      >
        <div className="flex items-start justify-between gap-3">
          <h3 className="text-base font-bold text-[var(--ink-primary)]">We drafted a page for {page.display_name}</h3>
          <button type="button" aria-label="Close" onClick={close} className="rounded p-1 hover:bg-[var(--bg-subtle)]">
            <X className="h-4 w-4" />
          </button>
        </div>
        <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
          We wrote it from public writing, and it is marked as not yet reviewed. Your sign-in is linked to it, so you
          can review it and make it yours.
        </p>
        <button
          type="button"
          onClick={() => {
            dismiss(page.handle);
            navigate(`/a/${encodeURIComponent(page.handle)}?review=1`);
          }}
          className="mt-5 block w-full rounded-xl bg-[var(--ink-primary)] px-4 py-2.5 text-center text-sm font-semibold text-white hover:opacity-90"
        >
          Review and claim it
        </button>
        <button
          type="button"
          onClick={close}
          className="mt-2 block w-full rounded-xl px-4 py-2 text-center text-sm font-medium text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
        >
          Not now
        </button>
      </div>
    </div>
  );
}
