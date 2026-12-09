// Groups (a cohort, an organization, a conference) are stored on a page as tags of the form
// `group:<name>`. The group's web address uses a slug made from the name.

export const GROUP_TAG_PREFIX = 'group:';

export function groupSlug(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** Group names on a page, in the order they were added. */
export function groupNames(tags: string[] | undefined | null): string[] {
  return (tags ?? [])
    .filter((t) => t.toLowerCase().startsWith(GROUP_TAG_PREFIX))
    .map((t) => t.slice(GROUP_TAG_PREFIX.length).trim())
    .filter(Boolean);
}

/** Tags that are not groups (topic tags and the like). */
export function plainTags(tags: string[] | undefined | null): string[] {
  return (tags ?? []).filter((t) => !t.toLowerCase().startsWith(GROUP_TAG_PREFIX));
}

/** "bluedot-sprint" -> "Bluedot Sprint". Used only when no page has spelled the name yet. */
export function nameFromSlug(slug: string): string {
  return slug
    .split('-')
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

/** The spelling members already use for this group, or a guess from the slug. */
export function resolveGroupName(slug: string, pages: { tags: string[] }[]): string {
  for (const p of pages) {
    const hit = groupNames(p.tags).find((n) => groupSlug(n) === slug);
    if (hit) return hit;
  }
  return nameFromSlug(slug);
}

// The group someone is joining is kept in the browser so it survives the sign-in redirect.
const PENDING_KEY = 'toc_pending_group';

export function readPendingGroup(): string {
  try {
    return window.localStorage.getItem(PENDING_KEY) ?? '';
  } catch {
    return '';
  }
}

export function savePendingGroup(name: string) {
  try {
    if (name.trim()) window.localStorage.setItem(PENDING_KEY, name.trim());
    else window.localStorage.removeItem(PENDING_KEY);
  } catch {
    // ignore
  }
}
