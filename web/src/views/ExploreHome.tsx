import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Check, GitCompare, Search, BadgeCheck } from 'lucide-react';
import { api } from '../api/client';
import { actorPalette, type ActorCard, type ActorDetailResponse } from '../types';
import { SwimlaneCanvas } from '../components/SwimlaneCanvas';

import { authorshipLabel, draftNotice } from '../lib/authorship';

// The home list is split three ways. Organizations and experts are mostly pages the community wrote
// from public sources; the community tab is people who wrote their own page.
type HomeSection = 'organizations' | 'experts' | 'community';

function sectionOf(a: ActorCard): HomeSection {
  if (a.kind === 'organization') return 'organizations';
  return a.authorship_status === 'self_authored' ? 'community' : 'experts';
}

const HOME_SECTIONS: { key: HomeSection; label: string; blurb: string }[] = [
  { key: 'organizations', label: 'Organizations', blurb: 'How the field\u2019s organizations say their work leads to a good outcome.' },
  { key: 'experts', label: 'Experts', blurb: 'Well-known researchers and writers, mapped from their public writing.' },
  { key: 'community', label: 'Community', blurb: 'People who wrote their own page: how they think, what they have built, and what they would lead.' },
];

// The map shown at the top of the home page.
const FEATURED_HANDLE = 'mats-ryan-kidd';

export function ExploreHome() {
  const navigate = useNavigate();
  const [actors, setActors] = useState<ActorCard[]>([]);
  const [featured, setFeatured] = useState<ActorDetailResponse | null>(null);
  const [query, setQuery] = useState('');
  const [section, setSection] = useState<HomeSection>('organizations');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [comparePick, setComparePick] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .listActors()
      .then(setActors)
      .finally(() => setLoading(false));
    // One map on the front page, so a first-time visitor sees what a theory of change looks like.
    api
      .getActor(FEATURED_HANDLE)
      .then(setFeatured)
      .catch(() => setFeatured(null));
  }, []);

  const filteredActors = actors.filter((a) => {
    if (!query.trim() && sectionOf(a) !== section) return false;
    if (statusFilter && a.authorship_status !== statusFilter) return false;
    if (query.trim()) {
      const ql = query.toLowerCase();
      const hay = `${a.display_name} ${a.role_or_affiliation} ${a.summary ?? ''} ${a.tags.join(' ')}`.toLowerCase();
      if (!hay.includes(ql)) return false;
    }
    return true;
  });

  function toggleCompare(handle: string) {
    setComparePick((prev) => {
      if (prev.includes(handle)) return prev.filter((h) => h !== handle);
      if (prev.length >= 2) return [prev[1], handle];
      return [...prev, handle];
    });
  }

  return (
    <main className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6">
      {/* Clean Editorial Hero */}
      <section className="flex flex-col justify-between gap-6 border-b border-[var(--border-hairline)] pb-7 lg:flex-row lg:items-end">
        <div className="max-w-2xl">
          <h1 className="font-editorial text-3xl font-semibold tracking-tight text-[var(--ink-primary)] sm:text-[42px] sm:leading-[1.1]">
            What AI safety actors bet on, and what would change their minds.
          </h1>
          <p className="mt-2.5 text-sm text-[var(--ink-secondary)] sm:text-[15px]">
            Organizations, experts and newcomers lay out their reasoning in the same five steps.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/studio"
            className="inline-flex items-center gap-2 rounded-xl bg-[var(--ink-primary)] px-4 py-2.5 text-sm font-semibold text-white transition hover:opacity-90"
          >
            New Map
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            to="/compare"
            className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-2.5 text-sm font-semibold text-[var(--ink-primary)] transition hover:bg-[var(--bg-subtle)]"
          >
            <GitCompare className="h-4 w-4" />
            Compare
          </Link>
        </div>
      </section>

      {/* Jump links, so the list below the map is easy to find */}
      {!loading && (
        <nav className="mt-5 flex flex-wrap items-center gap-2 text-xs">
          {HOME_SECTIONS.map((sec) => (
            <button
              key={sec.key}
              type="button"
              onClick={() => {
                setQuery('');
                setSection(sec.key);
                document.getElementById('people')?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1.5 font-semibold text-[var(--ink-primary)] transition hover:border-[var(--ink-primary)]"
            >
              {sec.label}{' '}
              <span className="font-normal text-[var(--ink-muted)]">
                {actors.filter((a) => sectionOf(a) === sec.key).length}
              </span>
            </button>
          ))}
          <Link
            to="/calls"
            className="rounded-full border border-[var(--semantic-agree-border)] bg-[var(--semantic-agree-bg)] px-3 py-1.5 font-semibold text-[var(--semantic-agree-text)] transition hover:opacity-90"
          >
            Funder calls
          </Link>
        </nav>
      )}

      {/* One featured map above the fold */}
      {featured?.primary_snapshot &&
        (() => {
          const pal = actorPalette(featured.actor.handle);
          return (
            <section
              className="mt-6 overflow-hidden rounded-2xl border"
              style={{ borderColor: pal.border, backgroundColor: pal.bg }}
            >
              <div className="h-1.5" style={{ backgroundColor: pal.accent }} />
              <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
                <Link to={`/a/${featured.actor.handle}`} className="flex items-center gap-3.5">
                  <div
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border bg-white font-mono-meta text-sm font-bold"
                    style={{ color: pal.text, borderColor: pal.border }}
                  >
                    {featured.actor.avatar_initials}
                  </div>
                  <div>
                    <div className="text-xs font-semibold" style={{ color: pal.text }}>
                      Featured theory of change
                    </div>
                    <div className="font-editorial text-2xl font-semibold leading-tight text-[var(--ink-primary)]">
                      {featured.actor.display_name}
                    </div>
                    <div className="mt-0.5 max-w-3xl text-sm text-[var(--ink-secondary)]">
                      {featured.actor.one_line_stance || featured.actor.role_or_affiliation}
                    </div>
                  </div>
                </Link>
                <Link
                  to={`/a/${featured.actor.handle}`}
                  className="inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white transition hover:opacity-90"
                  style={{ backgroundColor: pal.accent }}
                >
                  Read the full map
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
              <div className="border-t bg-[var(--bg-canvas)]" style={{ borderColor: pal.border }}>
                <SwimlaneCanvas
                  mode="single"
                  nodes={featured.primary_snapshot.nodes}
                  edges={featured.primary_snapshot.edges}
                  updateCriteria={featured.primary_snapshot.update_criteria}
                  concepts={featured.concepts}
                  selectedLocalId={null}
                  onSelectNode={() => navigate(`/a/${featured.actor.handle}`)}
                  defaultHeight={400}
                />
              </div>
            </section>
          );
        })()}

      {/* People & Organizations (Elevated with distinct personal color accents) */}
      <section id="people" className="mt-10 scroll-mt-20">
        <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <h2 className="text-lg font-bold tracking-tight text-[var(--ink-primary)]">
            People & Organizations
          </h2>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-[var(--ink-muted)]" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search people or agendas…"
                className="w-52 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] py-1.5 pl-8 pr-3 text-xs focus:border-[var(--ink-primary)] focus:outline-none"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs text-[var(--ink-secondary)]"
            >
              <option value="">All Status</option>
              <option value="self_authored">Written by the person</option>
              <option value="claimed">Reviewed by the person</option>
              <option value="community_draft">Community-written</option>
            </select>
          </div>
        </div>

        <div className="mb-4 border-b border-[var(--border-hairline)]">
          <div className="flex gap-5 overflow-x-auto">
            {HOME_SECTIONS.map((s) => {
              const n = actors.filter((a) => sectionOf(a) === s.key).length;
              const on = !query.trim() && section === s.key;
              return (
                <button
                  key={s.key}
                  type="button"
                  onClick={() => {
                    setQuery('');
                    setSection(s.key);
                  }}
                  className={`relative whitespace-nowrap py-3 text-sm font-semibold transition ${
                    on
                      ? 'text-[var(--ink-primary)] after:absolute after:inset-x-0 after:bottom-0 after:h-[2px] after:bg-[var(--ink-primary)]'
                      : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  {s.label}
                  {!loading && <span className="ml-1.5 font-normal text-[var(--ink-muted)]">{n}</span>}
                </button>
              );
            })}
          </div>
        </div>
        <p className="mb-4 text-xs text-[var(--ink-secondary)]">
          {query.trim()
            ? 'Search results across every page.'
            : HOME_SECTIONS.find((s) => s.key === section)?.blurb}
          {!query.trim() && section === 'community' && (
            <>
              {' '}
              <Link to="/studio" className="font-semibold underline">
                Add your theory of change
              </Link>
              {' or '}
              <Link to="/calls" className="font-semibold underline">
                see what funders are asking for
              </Link>
              .
            </>
          )}
        </p>

        {loading ? (
          <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-8 text-center text-xs text-[var(--ink-muted)]">
            Loading Theories of Change…
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filteredActors.map((actor) => {
              const picked = comparePick.includes(actor.handle);
              const isVerified = actor.authorship_status !== 'community_draft';
              const pal = actorPalette(actor.handle);

              return (
                <div
                  key={actor.id}
                  className={`group relative flex flex-col justify-between overflow-hidden rounded-2xl border bg-[var(--bg-surface)] p-5 transition ${
                    picked
                      ? 'border-[var(--actor-a-border)] ring-2 ring-purple-500/20'
                      : 'border-[var(--border-hairline)] hover:border-[var(--border-strong)] hover:shadow-xs'
                  }`}
                >
                  {/* Subtle top identity color bar */}
                  <div className="absolute inset-x-0 top-0 h-1" style={{ backgroundColor: pal.accent }} />

                  <div>
                    <div className="flex items-start justify-between gap-3 pt-1">
                      <Link to={`/a/${actor.handle}`} className="flex items-center gap-3">
                        <div
                          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border font-mono-meta text-sm font-bold"
                          style={{ backgroundColor: pal.bg, color: pal.text, borderColor: pal.border }}
                        >
                          {actor.avatar_initials}
                        </div>
                        <div>
                          <div className="flex items-center gap-1.5">
                            <h3 className="text-[15px] font-bold tracking-tight text-[var(--ink-primary)] group-hover:underline">
                              {actor.display_name}
                            </h3>
                            {isVerified && (
                              <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-sky-500" aria-label="Verified author" />
                            )}
                          </div>
                          <p className="text-xs text-[var(--ink-secondary)]">{actor.role_or_affiliation}</p>
                        </div>
                      </Link>

                      <button
                        type="button"
                        onClick={() => toggleCompare(actor.handle)}
                        className={`inline-flex shrink-0 items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                          picked
                            ? 'border-[var(--actor-a-border)] bg-[var(--actor-a-bg)] text-[var(--actor-a-text)]'
                            : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]'
                        }`}
                      >
                        {picked ? <Check className="h-3 w-3" /> : '+'} Compare
                      </button>
                    </div>

                    {actor.summary && (
                      <p className="mt-3.5 text-[13px] leading-relaxed text-[var(--ink-primary)]/90">
                        {actor.summary}
                      </p>
                    )}

                    {actor.primary_bet_title && (
                      <div className="mt-3.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-xs">
                        <span className="font-mono-meta text-[10px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                          Current Bet ·{' '}
                        </span>
                        <span className="font-semibold text-[var(--ink-primary)]">
                          {actor.primary_bet_title}
                        </span>
                      </div>
                    )}
                  </div>

                  {isVerified ? (
                    <div className="-mx-5 -mb-5 mt-4 flex items-center justify-between gap-3 border-t border-[var(--border-hairline)] px-5 py-3 text-[11px] text-[var(--ink-muted)]">
                      <span>
                        <span className="font-semibold text-sky-700">{authorshipLabel(actor.authorship_status, actor.kind)}</span> ·{' '}
                        {actor.update_criteria_count} update {actor.update_criteria_count === 1 ? 'criterion' : 'criteria'}
                      </span>
                      <Link to={`/a/${actor.handle}`} className="shrink-0 font-semibold text-[var(--ink-primary)] hover:underline">
                        Read map →
                      </Link>
                    </div>
                  ) : (
                    /* Drafts: the footer is the same yellow as the banner on the profile page */
                    <div className="-mx-5 -mb-5 mt-4 flex items-center justify-between gap-3 border-t border-amber-300 bg-[var(--semantic-crux-bg)] px-5 py-3 text-[11px]">
                      <span className="font-semibold text-[var(--semantic-crux-text)]">
                        {draftNotice(actor.kind)}
                      </span>
                      <Link to={`/a/${actor.handle}`} className="shrink-0 font-semibold text-[var(--ink-primary)] hover:underline">
                        Read map →
                      </Link>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
      <div className="pb-16" />
    </main>
  );
}
