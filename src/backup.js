/** Backup validation and freshness helpers. Export is the account on this device. */
import { dateKey, daysBetween, formatDisplayDate, localDateKeyFromTimestamp } from "./dates.js";

export const MAX_BACKUP_BYTES = 2_000_000;
export const BACKUP_STALE_DAYS = 7;
export const SUPPORTED_BACKUP_VERSIONS = [1, 2, 3, 4];

export function validateBackupText(text) {
  if (typeof text !== "string") {
    throw new Error("Backup must be a JSON text file.");
  }
  if (text.length > MAX_BACKUP_BYTES) {
    throw new Error("Backup file is too large (max 2 MB).");
  }
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error("Could not parse that file as JSON.");
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("Backup root must be a JSON object.");
  }
  const version = Number(parsed.version ?? 1);
  if (!SUPPORTED_BACKUP_VERSIONS.includes(version)) {
    throw new Error(`Unsupported backup version: ${parsed.version}.`);
  }
  return parsed;
}

export function formatBackupImportError(error) {
  const msg = String(error?.message || "");
  if (/too large|max 2 MB/i.test(msg)) {
    return "File over 2 MB, not imported. Current track unchanged.";
  }
  if (/unsupported backup version/i.test(msg)) {
    return "Backup from a newer app version. Update the app, then import. Current track unchanged.";
  }
  return "Not a Locked-In backup file. Current track unchanged.";
}

export function isBackupStale(lastBackupAt, days = BACKUP_STALE_DAYS) {
  if (!lastBackupAt) return true;
  const t = Date.parse(lastBackupAt);
  if (Number.isNaN(t)) return true;
  return Date.now() - t > days * 24 * 60 * 60 * 1000;
}

export function daysSinceBackup(lastBackupAt) {
  if (!lastBackupAt) return null;
  const t = Date.parse(lastBackupAt);
  if (Number.isNaN(t)) return null;
  return Math.floor((Date.now() - t) / (24 * 60 * 60 * 1000));
}

/** Suppress export nags on sample profiles and fresh profiles (< minDays old). */
export function isBackupNagEligible(state, { now = Date.now(), minDays = 3 } = {}) {
  if (!state || state.preset === "marco") return false;
  if (!isBackupStale(state.settings?.lastBackupAt)) return false;
  if (state.challenge?.startDate) {
    const dayNum = daysBetween(state.challenge.startDate, dateKey(new Date(now))) + 1;
    if (dayNum < minDays) return false;
    return true;
  }
  const created = state.createdAt ? Date.parse(state.createdAt) : NaN;
  if (Number.isNaN(created)) return false;
  const ageDays = Math.floor((now - created) / (24 * 60 * 60 * 1000));
  return ageDays >= minDays;
}

/** Format lastBackupAt using the user's local calendar date (not UTC slice). */
export function formatBackupDate(lastBackupAt) {
  if (!lastBackupAt) return "never";
  const localKey = localDateKeyFromTimestamp(lastBackupAt);
  return localKey ? formatDisplayDate(localKey) : "never";
}

/** Backup download filename using the local calendar date. */
export function backupFilename(date = new Date()) {
  return `locked-in-backup-${dateKey(date)}.json`;
}
