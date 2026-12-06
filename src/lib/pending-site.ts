/**
 * A site checked on the homepage before signing up. Kept in this browser only (localStorage) for a
 * day; the dashboard offers to add it on the next visit, then forgets it.
 */
const KEY = "wwp:pending-site";
const MAX_AGE_MS = 24 * 60 * 60 * 1000;

export type PendingSite = { name: string; url: string };

export function rememberPendingSite(site: PendingSite) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...site, at: Date.now() }));
  } catch {
    // storage blocked: signup still works, the site just isn't prefilled
  }
}

/** Returns the remembered site (if recent) and clears it. */
export function takePendingSite(): PendingSite | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    localStorage.removeItem(KEY);
    const v = JSON.parse(raw) as Partial<PendingSite> & { at?: number };
    if (typeof v.url !== "string" || typeof v.name !== "string" || !v.at || Date.now() - v.at > MAX_AGE_MS) return null;
    return { name: v.name.slice(0, 100), url: v.url.slice(0, 300) };
  } catch {
    return null;
  }
}

/**
 * A whole list checked in the bulk checker (up to MAX_SITES). Same rules as the single site: this
 * browser only, a day at most, cleared once read. The dashboard adds them one by one through the
 * normal POST /api/sites (plan limit, duplicates, DNS and SSRF checks all apply) until the plan is full.
 */
const LIST_KEY = "wwp:pending-sites";
const MAX_SITES = 20;

export function rememberPendingSites(sites: PendingSite[]) {
  try {
    const list = sites.slice(0, MAX_SITES).map((s) => ({ name: s.name.slice(0, 100), url: s.url.slice(0, 300) }));
    localStorage.setItem(LIST_KEY, JSON.stringify({ sites: list, at: Date.now() }));
  } catch {
    // storage blocked: the first site still rides along in ?site=
  }
}

function readList(): PendingSite[] {
  const raw = localStorage.getItem(LIST_KEY);
  if (!raw) return [];
  const v = JSON.parse(raw) as { sites?: unknown; at?: number };
  if (!Array.isArray(v.sites) || !v.at || Date.now() - v.at > MAX_AGE_MS) return [];
  return v.sites
    .filter((s): s is PendingSite => !!s && typeof s.name === "string" && typeof s.url === "string")
    .slice(0, MAX_SITES)
    .map((s) => ({ name: s.name.slice(0, 100), url: s.url.slice(0, 300) }));
}

/** Returns the remembered list (if recent) and clears it. */
export function takePendingSites(): PendingSite[] {
  try {
    const list = readList();
    localStorage.removeItem(LIST_KEY);
    return list;
  } catch {
    return [];
  }
}

/** How many sites are waiting in the list, without clearing it (signup note). */
export function countPendingSites(): number {
  try {
    return readList().length;
  } catch {
    return 0;
  }
}
