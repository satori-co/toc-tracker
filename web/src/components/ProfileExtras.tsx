import { Link } from 'react-router-dom';
import { Hand } from 'lucide-react';
import type { Actor } from '../types';
import { FOUNDER_SECTIONS, callsForTags, type SplitEssay } from '../lib/calls';
import { SimpleMarkdown } from './SimpleMarkdown';

interface ProfileExtrasProps {
  actor: Actor;
  split: SplitEssay;
}

/**
 * The parts of a page that say who the person is, beyond how they reason: their story, what they
 * have built, what they would lead, and who vouches for them. The text comes from the person's own
 * written position, under headings with these names.
 */
export function ProfileExtras({ actor, split }: ProfileExtrasProps) {
  const calls = callsForTags(actor.tags);
  // Names of other people appear only on pages the person wrote or reviewed themselves.
  const ownPage = actor.authorship_status !== 'community_draft';
  const shown = FOUNDER_SECTIONS.filter((s) => {
    if (s.key === 'vouches' && !ownPage) return false;
    if (s.key === 'lead') return Boolean(split.sections.lead) || calls.length > 0;
    return Boolean(split.sections[s.key]?.body);
  });
  if (shown.length === 0) return null;

  return (
    <section className="mx-auto mt-5 grid max-w-4xl gap-4">
      {shown.map((s) => {
        const sec = split.sections[s.key];
        return (
          <div
            key={s.key}
            className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 sm:p-8"
          >
            <h2 className="font-editorial text-xl font-semibold text-[var(--ink-primary)]">
              {s.heading}
              {sec?.title ? `: ${sec.title}` : ''}
            </h2>

            {s.key === 'lead' && calls.length > 0 && (
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span className="text-xs text-[var(--ink-muted)]">Hand raised for</span>
                {calls.map((c) => (
                  <Link
                    key={c.slug}
                    to={`/call/${c.slug}`}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[var(--semantic-agree-border)] bg-[var(--semantic-agree-bg)] px-2.5 py-1 text-xs font-semibold text-[var(--semantic-agree-text)] hover:underline"
                  >
                    <Hand className="h-3 w-3" />
                    {c.name}
                  </Link>
                ))}
              </div>
            )}

            {sec?.body && (
              <div className="mt-4">
                <SimpleMarkdown content={sec.body} />
              </div>
            )}

            {s.key === 'vouches' && (
              <p className="mt-4 text-xs text-[var(--ink-muted)]">
                Listed by {actor.display_name}. Check with the people named before relying on it.
              </p>
            )}
          </div>
        );
      })}
    </section>
  );
}
