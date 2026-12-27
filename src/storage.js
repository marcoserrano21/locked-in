import { validateBackupText } from "./backup.js";

/** Recovery storage key for a given primary store key. */
export function recoveryKeyFor(storeKey) {
  return `${storeKey}:recovery`;
}

/**
 * Safely serialize and persist state to a Storage-like object.
 * Never throws; returns { ok, error }.
 */
export function safePersist(storage, storeKey, value) {
  if (!storage || typeof storage.setItem !== "function") {
    return { ok: false, error: "Storage unavailable" };
  }
  try {
    storage.setItem(storeKey, JSON.stringify(value));
    return { ok: true, error: null };
  } catch (err) {
    return { ok: false, error: err?.message || "Storage full or restricted" };
  }
}

/**
 * Preserve corrupt raw data under a recovery key before reinitializing.
 * Falls back to writing rawText directly if the JSON wrapper hits quota.
 */
export function quarantineCorruptStore(storage, storeKey, rawText, reason = "Corrupt data") {
  const key = recoveryKeyFor(storeKey);
  const quarantinedAt = new Date().toISOString();
  const raw = String(rawText ?? "");
  let saved = false;
  if (storage && typeof storage.setItem === "function") {
    try {
      storage.setItem(key, JSON.stringify({ quarantinedAt, reason, raw }));
      saved = true;
    } catch {
      try {
        storage.setItem(key, raw);
        saved = true;
      } catch {
        saved = false;
      }
    }
  }
  return { key, saved, quarantinedAt, reason };
}

/**
 * Read and validate the primary v4 store blob.
 * If corrupt or structurally invalid, quarantines raw data before returning.
 */
export function loadRawStore(storage, storeKey) {
  if (!storage || typeof storage.getItem !== "function") {
    return { status: "empty" };
  }
  let raw;
  try {
    raw = storage.getItem(storeKey);
  } catch (err) {
    return {
      status: "corrupt",
      recoveryKey: recoveryKeyFor(storeKey),
      saved: false,
      reason: err?.message || "Could not read storage",
      rawLength: 0,
    };
  }
  if (raw == null || raw === "") {
    return { status: "empty" };
  }

  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    const q = quarantineCorruptStore(storage, storeKey, raw, "Invalid JSON in saved store");
    return {
      status: "corrupt",
      recoveryKey: q.key,
      saved: q.saved,
      reason: q.reason,
      rawLength: raw.length,
    };
  }

  const hasValidProfiles =
    parsed &&
    typeof parsed === "object" &&
    !Array.isArray(parsed) &&
    parsed.profiles &&
    typeof parsed.profiles === "object" &&
    !Array.isArray(parsed.profiles) &&
    Object.keys(parsed.profiles).length > 0 &&
    Boolean(parsed.activeProfileId);

  if (!hasValidProfiles) {
    const q = quarantineCorruptStore(storage, storeKey, raw, "Invalid saved store structure");
    return {
      status: "corrupt",
      recoveryKey: q.key,
      saved: q.saved,
      reason: q.reason,
      rawLength: raw.length,
    };
  }

  return { status: "ok", parsed };
}

/**
 * Validate backup JSON text and build a replacement preview summary.
 */
export function summarizeBackupImport(jsonText) {
  const parsed = validateBackupText(jsonText);
  const version = Number(parsed.version ?? 1);
  const profiles =
    parsed.profiles && typeof parsed.profiles === "object" && !Array.isArray(parsed.profiles)
      ? Object.values(parsed.profiles)
      : [parsed];

  const profileNames = profiles
    .map((p) => String(p?.settings?.displayName || "").trim() || "Untitled track")
    .filter(Boolean);

  let completionDays = 0;
  let workouts = 0;
  let moneyEntries = 0;
  let outreachEntries = 0;

  for (const p of profiles) {
    const comps = p?.completions && typeof p.completions === "object" ? p.completions : {};
    for (const dayVal of Object.values(comps)) {
      if (Array.isArray(dayVal)) {
        if (dayVal.length > 0) completionDays += 1;
      } else if (dayVal && typeof dayVal === "object") {
        if (Object.values(dayVal).some(Boolean)) completionDays += 1;
      }
    }
    const fLog = Array.isArray(p?.fitnessLog) ? p.fitnessLog : [];
    workouts += fLog.filter((s) => s && s.completedAt).length;
    moneyEntries += Array.isArray(p?.uberLog) ? p.uberLog.length : 0;
    outreachEntries += Array.isArray(p?.outreachLog) ? p.outreachLog.length : 0;
  }

  return {
    version,
    profileCount: profiles.length,
    profileNames,
    completionDays,
    workouts,
    moneyEntries,
    outreachEntries,
    rawText: jsonText,
  };
}
