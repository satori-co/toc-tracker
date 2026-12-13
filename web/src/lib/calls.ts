// A hand-raise ("I would lead this") is stored on a person's page as a group tag named
// `Call: <call name>`, so it uses the same save path as groups and needs no new fields.

import { FUNDER_CALLS, type FunderCall } from '../data/calls';
import { groupNames, groupSlug } from './groups';

export const CALL_GROUP_PREFIX = 'Call: ';
/** The server allows three groups per page, so a person can raise a hand for at most three calls. */
export const MAX_GROUPS = 3;

export function callGroupName(call: FunderCall): string {
  return `${CALL_GROUP_PREFIX}${call.tagName ?? call.name}`;
}

export function callBySlug(slug: string): FunderCall | undefined {
  return FUNDER_CALLS.find((c) => c.slug === slug);
}

/** The call a group name points at, if it is a hand-raise. */
export function callForGroupName(name: string): FunderCall | undefined {
  const slug = groupSlug(name);
  return FUNDER_CALLS.find((c) => groupSlug(callGroupName(c)) === slug);
}

/** Calls this page has raised a hand for, in the order they were added. */
export function callsForTags(tags: string[] | undefined | null): FunderCall[] {
  return groupNames(tags)
    .map(callForGroupName)
    .filter((c): c is FunderCall => Boolean(c));
}

/** Group names on a page that are ordinary groups, not hand-raises. */
export function plainGroupNames(tags: string[] | undefined | null): string[] {
  return groupNames(tags).filter((n) => !callForGroupName(n));
}

export function hasRaisedHand(tags: string[] | undefined | null, call: FunderCall): boolean {
  return callsForTags(tags).some((c) => c.slug === call.slug);
}

// The sections a person can add to their written position by using these headings.
export const FOUNDER_SECTIONS = [
  { key: 'story', heading: 'My story', hint: 'Where you come from and what led you to this work.' },
  { key: 'built', heading: "What I've built", hint: 'Things you made or ran, with links.' },
  { key: 'lead', heading: "What I'd lead", hint: 'The project you would take on, and why you.' },
  { key: 'vouches', heading: 'Who vouches for me', hint: 'People who know your work and agreed to be named.' },
  { key: 'work', heading: 'How I work', hint: 'Optional: working style, or results of any test you want to share.' },
] as const;

export type FounderSectionKey = (typeof FOUNDER_SECTIONS)[number]['key'];

function normalizeHeading(s: string): string {
  return s
    .toLowerCase()
    .replace(/[’`]/g, "'")
    .replace(/[^a-z0-9' ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export interface SplitEssay {
  /** Founder sections found, keyed by section. `title` keeps any text after a colon in the heading. */
  sections: Partial<Record<FounderSectionKey, { title: string; body: string }>>;
  /** Everything else, shown as the written position. */
  rest: string;
}

/**
 * Pull the founder sections out of a written position. A section starts at a `## ` heading that
 * begins with one of the known names ("## What I'd lead: the AI safety holding company" counts)
 * and runs to the next `## ` heading.
 */
export function splitFounderSections(markdown: string | null | undefined): SplitEssay {
  const out: SplitEssay = { sections: {}, rest: '' };
  if (!markdown) return out;
  const rest: string[] = [];
  let current: FounderSectionKey | null = null;
  let buf: string[] = [];
  const flush = () => {
    if (current) {
      const sec = out.sections[current];
      if (sec) sec.body = buf.join('\n').trim();
    }
    buf = [];
  };
  for (const line of markdown.split('\n')) {
    const m = /^##\s+(.*)$/.exec(line);
    if (m) {
      flush();
      const text = m[1].trim();
      const norm = normalizeHeading(text);
      const hit = FOUNDER_SECTIONS.find((s) => {
        const h = normalizeHeading(s.heading);
        return norm === h || norm.startsWith(`${h} `);
      });
      if (hit && !out.sections[hit.key]) {
        current = hit.key;
        const after = text.slice(hit.heading.length).replace(/^[\s:–—-]+/, '').trim();
        out.sections[hit.key] = { title: after, body: '' };
        continue;
      }
      current = null;
    }
    if (current) buf.push(line);
    else rest.push(line);
  }
  flush();
  out.rest = rest.join('\n').trim();
  return out;
}

export const FOUNDER_TEMPLATE = FOUNDER_SECTIONS.map((s) => `## ${s.heading}\n\n${s.hint}\n`).join('\n');
