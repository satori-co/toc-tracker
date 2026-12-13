import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Check, Copy, ExternalLink, Hand } from 'lucide-react';
import { api } from '../api/client';
import type { ActorCard, OwnedActorLink, PublicUser } from '../types';
import { CALLS_FUNDER, CALLS_PROGRAM, CALLS_SOURCE_URL } from '../data/calls';
import { MAX_GROUPS, callBySlug, callGroupName, hasRaisedHand } from '../lib/calls';
import { groupNames } from '../lib/groups';
import { authorshipLabel, draftNotice } from '../lib/authorship';

interface CallPageProps {
  user: PublicUser | null;
  ownedActors: OwnedActorLink[];
  onOpenAuth: () => void;
}

/** One funder call and the people who have said they would lead it. */
export function CallPage({ user, ownedActors, onOpenAuth }: CallPageProps) {
  const { slug = '' } = useParams();
  const call = callBySlug(slug);
  const [actors, setActors] = useState<ActorCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  const load = useCallback(() => {
    return api
      .listActors()
      .then(setActors)
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    setLoading(true);
    load();
  }, [load, slug]);

  useEffect(() => {
    document.title = `${call ? call.name : 'Funder call'} · toctracker.com`;
  }, [call]);

  const members = useMemo(
    () =>
      call
        ? actors
            .filter((a) => hasRaisedHand(a.tags, call))
            .sort((a, b) => a.display_name.localeCompare(b.display_name))
        : [],
    [actors, call]
  );

  if (!call) {
    return (
      <main className="mx-auto max-w-[1100px] px-4 py-8 sm:px-6">
        <p className="text-sm text-[var(--ink-secondary)]">
          No call at this address. <Link to="/calls" className="underline">See every call</Link>
        </p>
      </main>
    );
  }

  const myHandle = ownedActors[0]?.handle;
  const mine = myHandle ? actors.find((a) => a.handle === myHandle) : undefined;
  const raised = mine ? hasRaisedHand(mine.tags, call) : false;
  // A raised hand points at a theory of change, so the person needs a published map first.
  const hasMap = Boolean(mine?.primary_snapshot_id);
  const pageUrl = `${window.location.origin}/call/${call.slug}`;

  async function toggleHand() {
    if (!call) return;
    setError('');
    if (!user) {
      onOpenAuth();
      return;
    }
    if (!myHandle) return;
    setBusy(true);
    try {
      // Read the page fresh so groups added elsewhere are kept.
      const detail = await api.getActor(myHandle);
      const current = groupNames(detail.actor.tags);
      const name = callGroupName(call);
      const has = hasRaisedHand(detail.actor.tags, call);
      let next: string[];
      if (has) {
        next = current.filter((g) => g.toLowerCase() !== name.toLowerCase());
      } else {
        if (current.length >= MAX_GROUPS) {
          setError(`A page can be in ${MAX_GROUPS} groups or calls at most. Withdraw from one first.`);
          return;
        }
        next = [...current, name];
      }
      await api.updateProfile(myHandle, { groups: next });
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto max-w-[1100px] px-4 py-8 sm:px-6">
      <Link to="/calls" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]">
        <ArrowLeft className="h-3.5 w-3.5" /> All funder calls
      </Link>

      <section className="mt-4 border-b border-[var(--border-hairline)] pb-7">
        <p className="text-xs text-[var(--ink-muted)]">
          {CALLS_FUNDER} · {CALLS_PROGRAM} · {call.group}
        </p>
        <h1 className="mt-1 font-editorial text-3xl font-semibold tracking-tight text-[var(--ink-primary)] sm:text-[40px] sm:leading-[1.1]">
          {call.name}
        </h1>
        <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-[var(--ink-primary)]">{call.tagline}</p>
        {call.wants && (
          <blockquote className="mt-4 max-w-2xl border-l-2 border-[var(--border-strong)] pl-4 text-sm leading-relaxed text-[var(--ink-secondary)]">
            &ldquo;{call.wants}&rdquo;
            <a
              href={CALLS_SOURCE_URL}
              target="_blank"
              rel="noreferrer"
              className="ml-2 inline-flex items-center gap-1 whitespace-nowrap text-xs underline"
            >
              {CALLS_FUNDER} <ExternalLink className="h-3 w-3" />
            </a>
          </blockquote>
        )}

        <div className="mt-6 flex flex-wrap items-center gap-2.5">
          {user && !(myHandle && (hasMap || raised)) ? (
            <Link
              to={myHandle ? `/studio?edit=${encodeURIComponent(myHandle)}` : '/studio'}
              className="inline-flex items-center gap-2 rounded-xl bg-[var(--ink-primary)] px-4 py-2.5 text-sm font-semibold text-white transition hover:opacity-90"
            >
              <Hand className="h-4 w-4" /> Add your theory of change, then raise your hand
            </Link>
          ) : (
            <button
              type="button"
              disabled={busy}
              onClick={toggleHand}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition disabled:opacity-50 ${
                raised
                  ? 'border border-[var(--semantic-agree-border)] bg-[var(--semantic-agree-bg)] text-[var(--semantic-agree-text)]'
                  : 'bg-[var(--ink-primary)] text-white hover:opacity-90'
              }`}
            >
              {raised ? <Check className="h-4 w-4" /> : <Hand className="h-4 w-4" />}
              {busy ? 'Saving…' : raised ? 'Your hand is raised · withdraw' : 'I would lead this'}
            </button>
          )}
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
        {error && <p className="mt-3 text-xs font-semibold text-[var(--semantic-disagree-text)]">{error}</p>}
      </section>

      <section className="mt-7">
        <h2 className="text-lg font-bold tracking-tight text-[var(--ink-primary)]">
          {loading
            ? 'Loading…'
            : members.length === 0
              ? 'Nobody has raised a hand yet'
              : `${members.length} ${members.length === 1 ? 'person' : 'people'} would lead this`}
        </h2>
        {!loading && members.length === 0 && (
          <p className="mt-2 max-w-2xl text-sm text-[var(--ink-secondary)]">
            If this is the project you would build, write down your theory of change and your story, then raise your
            hand here. Anyone looking for a founder for this call will see your page.
          </p>
        )}

        {members.length > 0 && (
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {members.map((a) => (
              <Link
                key={a.id}
                to={`/a/${encodeURIComponent(a.handle)}`}
                className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 transition hover:border-[var(--ink-primary)]"
              >
                <div className="text-sm font-bold text-[var(--ink-primary)]">{a.display_name}</div>
                <div className="mt-0.5 text-xs text-[var(--ink-secondary)]">{a.role_or_affiliation}</div>
                {a.one_line_stance && (
                  <p className="mt-2 line-clamp-4 text-xs leading-relaxed text-[var(--ink-secondary)]">{a.one_line_stance}</p>
                )}
                {a.authorship_status === 'community_draft' ? (
                  <div className="mt-3 inline-block rounded-full border border-amber-300 bg-[var(--semantic-crux-bg)] px-2 py-0.5 text-[11px] font-semibold text-[var(--semantic-crux-text)]">
                    {draftNotice(a.kind)}
                  </div>
                ) : (
                  <div className="mt-3 text-[11px] font-semibold text-sky-700">{authorshipLabel(a.authorship_status, a.kind)}</div>
                )}
              </Link>
            ))}
          </div>
        )}
      </section>

      <p className="mt-10 text-xs text-[var(--ink-muted)]">
        A raised hand is a person&apos;s own statement. It is not an application to {CALLS_FUNDER} and not an
        endorsement by them.
      </p>
    </main>
  );
}
