import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, Hand } from 'lucide-react';
import { api } from '../api/client';
import type { ActorCard } from '../types';
import { CALLS_FUNDER, CALLS_PROGRAM, CALLS_SOURCE_URL, FUNDER_CALLS } from '../data/calls';
import { callsForTags } from '../lib/calls';

/** One color per group of calls, in the order the funder lists them. */
const GROUP_COLORS = ['#2563EB', '#7C3AED', '#DC2626', '#0891B2', '#059669', '#D97706', '#DB2777'];

/** Every funder call, with how many people have said they would lead it. */
export function CallsIndex() {
  const [actors, setActors] = useState<ActorCard[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    document.title = 'Funder calls · toctracker.com';
    api
      .listActors()
      .then(setActors)
      .finally(() => setLoading(false));
  }, []);

  const counts = useMemo(() => {
    const m = new Map<string, number>();
    for (const a of actors) for (const c of callsForTags(a.tags)) m.set(c.slug, (m.get(c.slug) ?? 0) + 1);
    return m;
  }, [actors]);

  const groups = useMemo(() => {
    const order: string[] = [];
    for (const c of FUNDER_CALLS) if (!order.includes(c.group)) order.push(c.group);
    return order.map((g) => ({ group: g, calls: FUNDER_CALLS.filter((c) => c.group === g) }));
  }, []);

  const raised = [...counts.values()].reduce((a, b) => a + b, 0);
  const open = FUNDER_CALLS.filter((c) => !counts.get(c.slug)).length;

  return (
    <main className="mx-auto max-w-[1100px] px-4 py-8 sm:px-6">
      <section className="border-b border-[var(--border-hairline)] pb-7">
        <h1 className="font-editorial text-3xl font-semibold tracking-tight text-[var(--ink-primary)] sm:text-[40px] sm:leading-[1.1]">
          Funder calls
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[var(--ink-secondary)]">
          Projects a funder has said it wants someone to build. If you would lead one, write down how you think
          and raise your hand, so the funder can find you without a search.
        </p>
        <p className="mt-3 text-xs text-[var(--ink-muted)]">
          {FUNDER_CALLS.length} calls from {CALLS_FUNDER}&apos;s {CALLS_PROGRAM}
          {loading ? '' : ` · ${raised} ${raised === 1 ? 'hand' : 'hands'} raised · ${open} with nobody yet`} ·{' '}
          <a href={CALLS_SOURCE_URL} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 underline">
            Source <ExternalLink className="h-3 w-3" />
          </a>
        </p>
      </section>

      {groups.map(({ group, calls }, gi) => {
        const color = GROUP_COLORS[gi % GROUP_COLORS.length];
        return (
        <section key={group} className="mt-8">
          <h2 className="flex items-center gap-2 text-lg font-bold tracking-tight text-[var(--ink-primary)]">
            <span aria-hidden className="inline-block h-2.5 w-2.5 rounded-[3px]" style={{ background: color }} />
            {group}
            <span className="text-xs font-normal text-[var(--ink-muted)]">
              {calls.length} {calls.length === 1 ? 'call' : 'calls'}
            </span>
          </h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {calls.map((c) => {
              const n = counts.get(c.slug) ?? 0;
              return (
                <Link
                  key={c.slug}
                  to={`/call/${c.slug}`}
                  className="flex flex-col justify-between rounded-2xl border border-l-4 border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 transition hover:border-[var(--ink-primary)]"
                  style={{ borderLeftColor: color }}
                >
                  <div>
                    <div className="text-sm font-bold text-[var(--ink-primary)]">{c.name}</div>
                    <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink-secondary)]">{c.tagline}</p>
                  </div>
                  <div
                    className={`mt-3 inline-flex w-fit items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                      n > 0
                        ? 'border-[var(--semantic-agree-border)] bg-[var(--semantic-agree-bg)] text-[var(--semantic-agree-text)]'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--ink-muted)]'
                    }`}
                  >
                    <Hand className="h-3 w-3" />
                    {n > 0 ? `${n} would lead this` : 'Nobody yet'}
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
        );
      })}

      <p className="mt-10 text-xs text-[var(--ink-muted)]">
        Call names and descriptions are the funder&apos;s own words. A raised hand is a person&apos;s own statement, not
        an endorsement by the funder.
      </p>
    </main>
  );
}
