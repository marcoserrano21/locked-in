import { test } from "node:test";
import assert from "node:assert/strict";
import { validateBackupText } from "../src/backup.js";
import {
  recoveryKeyFor,
  safePersist,
  quarantineCorruptStore,
  loadRawStore,
  summarizeBackupImport,
} from "../src/storage.js";

function memoryStorage(initial = {}, { failWrite = false } = {}) {
  const data = new Map(Object.entries(initial));
  return {
    data,
    getItem(k) {
      return data.has(k) ? data.get(k) : null;
    },
    setItem(k, v) {
      if (failWrite) throw new Error("QuotaExceededError");
      data.set(k, String(v));
    },
    removeItem(k) {
      data.delete(k);
    },
  };
}

test("validateBackupText accepts v4 object and rejects malformed or unsupported data", () => {
  assert.throws(() => validateBackupText("not json"), /parse/i);
  assert.throws(() => validateBackupText("[]"), /object/i);
  assert.throws(() => validateBackupText(JSON.stringify({ version: 99 })), /Unsupported/i);
  const ok = validateBackupText(JSON.stringify({ version: 4, activeProfileId: "p1", profiles: { p1: {} } }));
  assert.equal(ok.version, 4);
});

test("safePersist surfaces write failures instead of throwing silently", () => {
  const good = memoryStorage();
  const ok = safePersist(good, "k", { a: 1 });
  assert.equal(ok.ok, true);
  assert.equal(good.getItem("k"), '{"a":1}');

  const full = memoryStorage({}, { failWrite: true });
  const fail = safePersist(full, "k", { a: 1 });
  assert.equal(fail.ok, false);
  assert.match(fail.error, /Quota/i);
});

test("loadRawStore quarantines corrupt JSON and invalid shapes under recovery key", () => {
  const broken = memoryStorage({ "store-v4": "{bad json" });
  const res1 = loadRawStore(broken, "store-v4");
  assert.equal(res1.status, "corrupt");
  assert.equal(res1.saved, true);
  assert.equal(res1.recoveryKey, recoveryKeyFor("store-v4"));
  const saved1 = JSON.parse(broken.getItem(res1.recoveryKey));
  assert.equal(saved1.raw, "{bad json");

  const emptyProfiles = memoryStorage({ "store-v4": JSON.stringify({ version: 4, profiles: {}, activeProfileId: "x" }) });
  const res2 = loadRawStore(emptyProfiles, "store-v4");
  assert.equal(res2.status, "corrupt");
  assert.equal(res2.saved, true);

  const rawQ = quarantineCorruptStore(memoryStorage(), "s", "raw-text", "test");
  assert.equal(rawQ.saved, true);
});

test("summarizeBackupImport builds accurate replacement counts", () => {
  const backup = JSON.stringify({
    version: 4,
    activeProfileId: "p1",
    profiles: {
      p1: {
        settings: { displayName: "Alex" },
        completions: {
          "2026-12-26": { a: true, b: true },
          "2026-12-27": { a: false },
        },
        fitnessLog: [
          { id: "w1", completedAt: "2026-12-26T10:00:00Z" },
          { id: "w2", completedAt: null },
        ],
        uberLog: [{ id: "m1", miles: 10, earnings: 20 }],
        outreachLog: [{ id: "o1", who: "Studio" }, { id: "o2", who: "Cafe" }],
      },
    },
  });
  const summary = summarizeBackupImport(backup);
  assert.equal(summary.version, 4);
  assert.equal(summary.profileCount, 1);
  assert.deepEqual(summary.profileNames, ["Alex"]);
  assert.equal(summary.completionDays, 1);
  assert.equal(summary.workouts, 1);
  assert.equal(summary.moneyEntries, 1);
  assert.equal(summary.outreachEntries, 2);
});
