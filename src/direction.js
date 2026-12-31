/**
 * Locked-In Daylight Camp (Direction C) is the default and only rendered direction.
 * ?dir= query param is accepted harmlessly (a/b/invalid also resolve to "c").
 * NEVER persisted to localStorage, NEVER added to store state or backups.
 */

export const DEFAULT_DIRECTION = "c";
export const VALID_DIRECTIONS = ["a", "b", "c"];

export const DIRECTION_META = {
  a: { id: "a", short: "A", name: "Dawn Board", guestSlot: "proto-a" },
  b: { id: "b", short: "B", name: "Signal Panel", guestSlot: "proto-b" },
  c: { id: "c", short: "C", name: "Daylight Camp", guestSlot: "proto-c" },
};

const PROD_HOST = "locked-in-marco.vercel.app";

export function parseDirection(_search = typeof window !== "undefined" ? window.location.search : "") {
  return DEFAULT_DIRECTION;
}

export function hasDirectionParam(search = typeof window !== "undefined" ? window.location.search : "") {
  try {
    return new URLSearchParams(search).has("dir");
  } catch {
    return false;
  }
}

/** Active direction resolved once at boot (always "c" — Daylight Camp). */
export const activeDirection = parseDirection();

export function initDirection(
  doc = typeof document !== "undefined" ? document : null,
  _dir = activeDirection,
  opts = {}
) {
  if (!doc?.documentElement) return DEFAULT_DIRECTION;
  const ds = doc.documentElement.dataset;
  ds.direction = DEFAULT_DIRECTION;
  const explicit =
    opts.explicitTheme ??
    doc.documentElement.getAttribute?.("data-theme-explicit") ??
    (doc.documentElement.getAttribute?.("data-theme") === "high" ? "high" : null);
  if (explicit === "dark" || explicit === "high") {
    delete ds.directionSurface;
  } else {
    // In-memory only so Daylight Camp renders daylight-first until user explicitly chooses dark/high.
    ds.directionSurface = "daylight";
  }
  return DEFAULT_DIRECTION;
}

export function clearDirectionSurfaceOverride(doc = typeof document !== "undefined" ? document : null) {
  if (!doc?.documentElement?.dataset) return;
  delete doc.documentElement.dataset.directionSurface;
}

export function shouldAllowAnalyticsForLocation(loc = typeof window !== "undefined" ? window.location : null) {
  if (!loc) return false;
  const protocol = String(loc.protocol || "").toLowerCase();
  if (protocol !== "https:" && protocol !== "http:") return false;
  const host = String(loc.hostname || "").toLowerCase();
  if (!host) return false;
  if (
    host === "localhost" ||
    host === "127.0.0.1" ||
    host === "::1" ||
    host === "[::1]" ||
    host === "0.0.0.0" ||
    host.endsWith(".localhost") ||
    host.endsWith(".local")
  ) {
    return false;
  }
  if (hasDirectionParam(loc.search || "")) return false;
  if (host.endsWith(".vercel.app") && host !== PROD_HOST) return false;
  if (host.includes("-git-") || host.includes("preview")) return false;
  if (host.endsWith(".netlify.app") || host.endsWith(".pages.dev")) return false;
  return true;
}

export function buildDirectionUrl(locationLike, targetDir, opts = {}) {
  const pathname = locationLike?.pathname || "/";
  const hash = locationLike?.hash || "";
  const params = new URLSearchParams(locationLike?.search || "");

  if (VALID_DIRECTIONS.includes(targetDir)) {
    params.set("dir", targetDir);
  } else {
    params.delete("dir");
  }

  if (Object.prototype.hasOwnProperty.call(opts, "guest")) {
    if (opts.guest) params.set("guest", opts.guest);
    else params.delete("guest");
  }

  const qs = params.toString();
  return `${pathname}${qs ? `?${qs}` : ""}${hash}`;
}

export function buildSwitcherLinks(
  locationLike = typeof window !== "undefined"
    ? window.location
    : { pathname: "/", search: "", hash: "" }
) {
  const sameData = VALID_DIRECTIONS.map((id) => ({
    ...DIRECTION_META[id],
    href: buildDirectionUrl(locationLike, id),
  }));
  const isolatedGuests = VALID_DIRECTIONS.map((id) => ({
    ...DIRECTION_META[id],
    href: buildDirectionUrl(locationLike, id, { guest: DIRECTION_META[id].guestSlot }),
  }));
  const legacyUrl = buildDirectionUrl(locationLike, null);
  return { sameData, isolatedGuests, legacyUrl };
}
