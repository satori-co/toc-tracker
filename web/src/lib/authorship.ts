// Plain words for who wrote a map. An organization's page says "this organization".

export function ownerNoun(kind: string | undefined | null): string {
  return kind === 'organization' ? 'this organization' : 'this person';
}

export function authorshipLabel(status: string, kind?: string | null): string {
  if (status === 'self_authored') return `Written by ${ownerNoun(kind)}`;
  if (status === 'claimed') return `Reviewed by ${ownerNoun(kind)}`;
  return 'Community-written, not yet reviewed';
}

export function draftNotice(kind?: string | null): string {
  return `Community-written. Not yet reviewed by ${ownerNoun(kind)}.`;
}
