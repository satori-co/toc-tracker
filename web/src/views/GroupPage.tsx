import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowRight, Check, Copy } from 'lucide-react';
import { api } from '../api/client';
import type { ActorCard } from '../types';
import { groupNames, groupSlug, resolveGroupName } from '../lib/groups';

function authorshipLabel(status: string) {
  if (status === 'self_authored') return 'Written by this person';
  if (status === 'claimed') return 'Reviewed by this person';
  return 'Drafted from public writing, not yet reviewed';
}

/** One group's maps: a cohort, an organization, a conference. */
export function GroupPage() {
  const { slug = '' } = useParams();
  const [actors, setActors] = useState<ActorCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setLoading(true);
    api
      .listActors()
      .then(setActors)
      .finally(() => setLoading(false));
  }, [slug]);

  const members = useMemo(
    () =>
      actors
        .filter((a) => groupNames(a.tags).some((n) => groupSlug(n) === slug))
        .sort((a, b) => a.display_name.localeCompare(b.display_name)),
    [actors, slug]
  );
  const name = resolveGroupName(slug, members);
  const joinPath = `/studio?group=${encodeURIComponent(slug)}`;
  const pageUrl = `${window.location.origin}/group/${slug}`;

  useEffect(() => {
    document.title = `${name} · toctracker.com`;
  }, [name]);

  return (
    <main className="mx-auto max-w-[1100px] px-4 py-8 sm:px-6">
      <section className="flex flex-col justify-between gap-5 border-b border-[var(--border-hairline)] pb-7 sm:flex-row sm:items-end">
        <div className="max-w-2xl">
          <h1 className="font-editorial text-3xl font-semibold tracking-tight text-[var(--ink-primary)] sm:text-[40px] sm:leading-[1.1]">
            {name}
          </h1>
          <p className="mt-2.5 text-sm text-[var(--ink-secondary)]">
            {loading
              ? 'Loading…'
              : members.length === 0
                ? 'No maps in this group yet. Add the first one.'
                : `${members.length} ${members.length === 1 ? 'map' : 'maps'} in this group.`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to={joinPath}
            className="inline-flex items-center gap-2 rounded-xl bg-[var(--ink-primary)] px-4 py-2.5 text-sm font-semibold text-white transition hover:opacity-90"
          >
            Add your map to this group
            <ArrowRight className="h-4 w-4" />
          </Link>
          <button
            type="button"
            onClick={() => {
              navigator.clipboard?.writeText(pageUrl);
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            }}
            className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-2.5 text-sm font-semibold text-[var(--ink-primary)] transition hover:bg-[var(--bg-subtle)]"
          >
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            {copied ? 'Copied' : 'Copy link'}
          </button>
        </div>
      </section>

      {members.length > 0 && (
        <section className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {members.map((a) => (
            <Link
              key={a.id}
              to={`/a/${encodeURIComponent(a.handle)}`}
              className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 transition hover:border-[var(--ink-primary)]"
            >
              <div className="text-sm font-bold text-[var(--ink-primary)]">{a.display_name}</div>
              <div className="mt-0.5 text-xs text-[var(--ink-secondary)]">{a.role_or_affiliation}</div>
              {a.one_line_stance && (
                <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-[var(--ink-secondary)]">
                  {a.one_line_stance}
                </p>
              )}
              {a.authorship_status === 'community_draft' ? (
                <div className="mt-3 inline-block rounded-full border border-amber-300 bg-[var(--semantic-crux-bg)] px-2 py-0.5 text-[11px] font-semibold text-[var(--semantic-crux-text)]">
                  Best guess from public writing. Not yet reviewed.
                </div>
              ) : (
                <div className="mt-3 text-[11px] font-semibold text-sky-700">{authorshipLabel(a.authorship_status)}</div>
              )}
            </Link>
          ))}
        </section>
      )}

      <p className="mt-8 text-xs text-[var(--ink-muted)]">
        Anyone can add their own map to a group. <Link to="/" className="underline">See every map</Link>
      </p>
    </main>
  );
}
