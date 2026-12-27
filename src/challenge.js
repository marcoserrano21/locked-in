import { daysBetween, todayKey } from "./dates.js";
import { CHALLENGE_META } from "./schedule.js";

const FREE_LENGTHS = [7, 14, 30];
const PREMIUM_PRESETS = [7, 14, 30, 90];

/** Resolve challenge length for free vs premium tier. Returns null if not allowed. */
export function resolveChallengeLength(days, premiumUnlocked = false) {
  const n = Number(days);
  if (!Number.isFinite(n)) return null;
  if (premiumUnlocked && n >= 7 && n <= 365) return Math.round(n);
  if (FREE_LENGTHS.includes(n)) return n;
  if (n === 90 && premiumUnlocked) return 90;
  return null;
}

export function challengeProgress(challenge, refDateKey = todayKey()) {
  const defaultLength = Math.max(1, Number(challenge?.lengthDays) || CHALLENGE_META.lengthDays);
  if (!challenge?.startDate) {
    return {
      started: false,
      status: "idle",
      statusLabel: "Not started",
      dayNumber: 0,
      rawDay: 0,
      lengthDays: defaultLength,
      daysUntilStart: 0,
      daysPastEnd: 0,
      unlocked: false,
      nearEnd: false,
      lateEnd: false,
      label: "Not started",
    };
  }
  const lengthDays = defaultLength;
  const rawDay = daysBetween(challenge.startDate, refDateKey) + 1;
  if (rawDay < 1) {
    const daysUntilStart = 1 - rawDay;
    return {
      started: false,
      status: "upcoming",
      statusLabel: "Upcoming",
      dayNumber: 0,
      rawDay,
      lengthDays,
      daysUntilStart,
      daysPastEnd: 0,
      unlocked: false,
      nearEnd: false,
      lateEnd: false,
      label: daysUntilStart === 1 ? "Starts tomorrow" : `Starts in ${daysUntilStart} days`,
    };
  }
  if (rawDay > lengthDays) {
    return {
      started: true,
      status: "completed",
      statusLabel: "Completed",
      dayNumber: lengthDays,
      rawDay,
      lengthDays,
      daysUntilStart: 0,
      daysPastEnd: rawDay - lengthDays,
      unlocked: true,
      nearEnd: true,
      lateEnd: true,
      label: `Completed · Day ${lengthDays} of ${lengthDays}`,
    };
  }
  if (rawDay === lengthDays) {
    return {
      started: true,
      status: "final_day",
      statusLabel: "Final day",
      dayNumber: lengthDays,
      rawDay,
      lengthDays,
      daysUntilStart: 0,
      daysPastEnd: 0,
      unlocked: true,
      nearEnd: true,
      lateEnd: true,
      label: `Day ${lengthDays} of ${lengthDays} · Final day`,
    };
  }
  return {
    started: true,
    status: "active",
    statusLabel: "Active",
    dayNumber: rawDay,
    rawDay,
    lengthDays,
    daysUntilStart: 0,
    daysPastEnd: 0,
    unlocked: false,
    nearEnd: rawDay >= Math.max(1, Math.ceil(lengthDays * 0.7)),
    lateEnd: rawDay >= Math.max(1, Math.ceil(lengthDays * 0.85)),
    label: `Day ${rawDay} of ${lengthDays}`,
  };
}

export function challengeDayNumber(challenge, refDateKey = todayKey()) {
  return challengeProgress(challenge, refDateKey).dayNumber;
}

export function isChallengeUnlocked(challenge, refDateKey = todayKey()) {
  return challengeProgress(challenge, refDateKey).unlocked;
}

export function startChallenge(state) {
  const premium = Boolean(state.settings?.premiumUnlocked);
  const resolved = resolveChallengeLength(state.settings?.challengeLength, premium);
  const lengthDays = resolved ?? CHALLENGE_META.lengthDays;
  return {
    ...state,
    challenge: {
      startDate: todayKey(),
      lengthDays,
      status: "active",
    },
  };
}
