import { DAY_NAMES, blocksFor, dayType, uid } from "./schedule.js";
import { parseDateKey, parseTimeToMinutes, parseTimeRangeMinutes, todayKey, nowMinutes } from "./dates.js";

/** Minutes past a block's scheduled end before checking requires late attestation. */
export const RETROACTIVE_THRESHOLD_MINUTES = 180;

/** Return a new array of blocks sorted chronologically; untimed blocks go last in relative order. */
export function sortBlocksChronological(blocks = []) {
  return [...(blocks || [])]
    .map((block, index) => ({ block, index, mins: parseTimeToMinutes(block?.time) }))
    .sort((a, b) => {
      if (a.mins == null && b.mins == null) return a.index - b.index;
      if (a.mins == null) return 1;
      if (b.mins == null) return -1;
      if (a.mins !== b.mins) return a.mins - b.mins;
      return a.index - b.index;
    })
    .map((x) => x.block);
}

/**
 * Return { start, end } minute bounds for a block within a chronologically sorted day list.
 * Single start-time blocks default to a 60-minute window clamped by the next timed block.
 */
export function blockTimeWindow(block, sortedBlocks = []) {
  const { start, end } = parseTimeRangeMinutes(block?.time);
  if (start == null) return { start: null, end: null };
  if (end != null) {
    return { start, end: end <= start ? end + 1440 : end };
  }
  const idx = sortedBlocks.findIndex((b) => b && b.id === block?.id);
  let fallbackEnd = start + 60;
  if (idx >= 0) {
    for (let i = idx + 1; i < sortedBlocks.length; i++) {
      const nextStart = parseTimeToMinutes(sortedBlocks[i]?.time);
      if (nextStart != null && nextStart > start) {
        if (nextStart < fallbackEnd) fallbackEnd = nextStart;
        break;
      }
    }
  }
  return { start, end: fallbackEnd };
}

/**
 * Classify a single block relative to nowMins (null disables missed/current inference).
 * Returns "done" | "untimed" | "upcoming" | "current" | "missed".
 */
export function classifyBlockTiming(block, doneLookup = {}, nowMins = 0, sortedBlocks = []) {
  if (doneLookup?.[block?.id]) return "done";
  const { start, end } = blockTimeWindow(block, sortedBlocks);
  if (start == null || nowMins == null) return "untimed";
  if (nowMins < start) return "upcoming";
  if (end != null && nowMins >= end) return "missed";
  return "current";
}

/**
 * Determine whether checking a core block requires retroactive late attestation.
 */
export function isLateRetroactiveCheck(
  block,
  {
    date,
    today = todayKey(),
    nowMins = nowMinutes(),
    blocks = [],
    thresholdMinutes = RETROACTIVE_THRESHOLD_MINUTES,
  } = {}
) {
  if (!block || block.soft || !date || date > today) {
    return { late: false, minutesLate: 0 };
  }
  if (date < today) {
    // Yesterday catch-up: always honest attestation before it can seal.
    return { late: true, minutesLate: 24 * 60 };
  }
  if (nowMins == null) return { late: false, minutesLate: 0 };
  const sorted = sortBlocksChronological(blocks);
  const { end } = blockTimeWindow(block, sorted);
  if (end == null) return { late: false, minutesLate: 0 };
  const minutesLate = nowMins - end;
  return {
    late: minutesLate >= thresholdMinutes,
    minutesLate: Math.max(0, minutesLate),
  };
}

/**
 * Find the next incomplete core block chronologically.
 * Guarantees:
 * - focus is never an already-checked block or soft block.
 * - past unchecked blocks are tracked in `missed` / `missedIds`.
 * - mode is "next" ONLY for an upcoming block, never for a past missed block.
 */
export function findNextCoreBlock(blocks = [], doneLookup = {}, nowMins = 0) {
  const sorted = sortBlocksChronological(blocks);
  const openCore = sorted.filter((b) => b && !b.soft && !doneLookup?.[b.id]);
  if (!openCore.length) {
    return { focus: null, mode: "sealed", current: null, next: null, missed: [], missedIds: [] };
  }

  let current = null;
  let next = null;
  let untimed = null;
  const missed = [];

  for (const b of openCore) {
    const timing = classifyBlockTiming(b, doneLookup, nowMins, sorted);
    if (timing === "current") current = b;
    else if (timing === "upcoming" && !next) next = b;
    else if (timing === "missed") missed.push(b);
    else if (timing === "untimed" && !untimed) untimed = b;
  }

  const focus = current || next || untimed || missed[0] || null;
  const mode =
    current && focus?.id === current.id
      ? "now"
      : next && focus?.id === next.id
        ? "next"
        : untimed && focus?.id === untimed.id
          ? "focus"
          : "catchup";

  return {
    focus,
    mode,
    current,
    next,
    missed,
    missedIds: missed.map((b) => b.id),
  };
}

export function workBlocksForShift(dateKey, start = "10:00 AM", end = "7:30 PM", isSample = false) {
  const suffix = dateKey.replaceAll("-", "");
  if (isSample) {
    return [
      {
        id: `ov-wake-${suffix}`,
        time: "7:30 - 8:30 AM",
        label: "Morning routine + breakfast",
        details: "",
        tags: ["work-day"],
      },
      {
        id: `ov-commute-${suffix}`,
        time: "8:30 - 9:45 AM",
        label: "Commute / buffer",
        details: "",
        tags: ["work-day"],
      },
      {
        id: `ov-shift-${suffix}`,
        time: `${start} - ${end}`,
        label: "Day shift",
        details: "Sample work block.",
        tags: ["work"],
      },
      {
        id: `ov-walk-${suffix}`,
        time: "After shift · ~1hr",
        label: "Evening walk, decompress",
        details: "",
        tags: ["work-day"],
      },
      {
        id: `ov-dinner-${suffix}`,
        time: "Dinner window",
        label: "Dinner",
        details: "",
        tags: ["work-day"],
      },
      {
        id: `ov-evening-${suffix}`,
        time: "9:30 - 11:30 PM",
        label: "Evening side block",
        details: "Pick 2 nights/week max. Soft target.",
        soft: true,
        tags: ["soft"],
      },
      {
        id: `ov-wind-${suffix}`,
        time: "11:30 PM - 1:00 AM",
        label: "Wind down / free time",
        details: "",
        soft: true,
        tags: ["soft"],
      },
    ];
  }
  return [
    {
      id: `ov-wake-${suffix}`,
      time: "7:30 - 8:30 AM",
      label: "Morning routine",
      details: "",
      tags: ["work-day"],
    },
    {
      id: `ov-commute-${suffix}`,
      time: "8:30 - 9:45 AM",
      label: "Commute / buffer",
      details: "",
      tags: ["work-day"],
    },
    {
      id: `ov-shift-${suffix}`,
      time: `${start} - ${end}`,
      label: "Work shift",
      details: "",
      tags: ["work"],
    },
    {
      id: `ov-decompress-${suffix}`,
      time: "After shift",
      label: "Decompress",
      details: "",
      tags: ["work-day"],
    },
    {
      id: `ov-dinner-${suffix}`,
      time: "Dinner window",
      label: "Dinner",
      details: "",
      tags: ["work-day"],
    },
    {
      id: `ov-evening-${suffix}`,
      time: "9:30 - 11:00 PM",
      label: "Evening focus",
      details: "Optional evening block. Soft target.",
      soft: true,
      tags: ["soft"],
    },
    {
      id: `ov-wind-${suffix}`,
      time: "11:00 PM - 12:00 AM",
      label: "Wind down",
      details: "",
      soft: true,
      tags: ["soft"],
    },
  ];
}

export function offDayBlocks(dateKey, isSample = false) {
  const suffix = dateKey.replaceAll("-", "");
  if (isSample) {
    return [
      {
        id: `off-wake-${suffix}`,
        time: "8:30 - 9:30 AM",
        label: "Morning routine",
        details: "Sample off-day rhythm.",
        tags: ["off"],
      },
      {
        id: `off-workout-${suffix}`,
        time: "9:30 - 11:00 AM",
        label: "Workout",
        details: "",
        tags: ["off", "fitness"],
      },
      {
        id: `off-focus-${suffix}`,
        time: "11:00 AM - 4:00 PM",
        label: "Deep work block",
        details: "Use the open day for your priority project.",
        tags: ["off"],
      },
      {
        id: `off-walk-${suffix}`,
        time: "4:00 - 5:00 PM",
        label: "Afternoon walk",
        details: "",
        tags: ["off"],
      },
      {
        id: `off-evening-${suffix}`,
        time: "5:00 - 9:30 PM",
        label: "Dinner + evening reset",
        details: "",
        tags: ["off"],
      },
      {
        id: `off-wind-${suffix}`,
        time: "9:30 PM - 1:00 AM",
        label: "Wind down",
        details: "",
        soft: true,
        tags: ["soft", "off"],
      },
    ];
  }
  return [
    {
      id: `off-wake-${suffix}`,
      time: "8:30 - 9:30 AM",
      label: "Morning routine",
      details: "Off-day rhythm.",
      tags: ["off"],
    },
    {
      id: `off-workout-${suffix}`,
      time: "9:30 - 11:00 AM",
      label: "Workout",
      details: "",
      tags: ["off", "fitness"],
    },
    {
      id: `off-focus-${suffix}`,
      time: "11:00 AM - 4:00 PM",
      label: "Deep focus",
      details: "Use the open day for your priority project.",
      tags: ["off"],
    },
    {
      id: `off-reset-${suffix}`,
      time: "4:00 - 5:00 PM",
      label: "Walk / reset",
      details: "",
      tags: ["off"],
    },
    {
      id: `off-evening-${suffix}`,
      time: "5:00 - 9:30 PM",
      label: "Dinner + evening",
      details: "",
      tags: ["off"],
    },
    {
      id: `off-wind-${suffix}`,
      time: "9:30 PM - 11:00 PM",
      label: "Wind down",
      details: "",
      soft: true,
      tags: ["soft", "off"],
    },
  ];
}

/** Resolve blocks for a concrete calendar date. */
export function resolveBlocksForDate(state, dateKey) {
  if (state.dateSchedules?.[dateKey]?.length) {
    return state.dateSchedules[dateKey];
  }

  const isSample = state?.preset === "marco";
  const override = state.workOverrides?.[dateKey];
  if (override?.type === "work") {
    return workBlocksForShift(dateKey, override.start || "10:00 AM", override.end || "7:30 PM", isSample);
  }
  if (override?.type === "off") {
    return offDayBlocks(dateKey, isSample);
  }

  const dow = parseDateKey(dateKey).getDay();
  return blocksFor(state, dow).map((b) => ({
    ...b,
    details: b.details || "",
    tags: b.tags || (b.soft ? ["soft"] : []),
  }));
}

export function upcomingEvents(state, fromKey, days = 45) {
  const events = state.events || [];
  const start = parseDateKey(fromKey);
  const out = [];
  for (let i = 0; i < days; i++) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const md = key.slice(5);
    for (const ev of events) {
      const match = ev.recurYearly ? ev.date.slice(5) === md : ev.date === key;
      if (match) out.push({ ...ev, occursOn: key });
    }
    const ov = state.workOverrides?.[key];
    if (ov) {
      out.push({
        id: `work-${key}`,
        type: "shift",
        title:
          ov.type === "work"
            ? `Work ${ov.start || "10:00 AM"} to ${ov.end || "7:30 PM"}`
            : "Day off",
        occursOn: key,
      });
    }
  }
  return out;
}

export function describeOverride(override) {
  if (!override) return null;
  if (override.type === "off") return "Off day override";
  return `Work ${override.start || "10:00 AM"} to ${override.end || "7:30 PM"}`;
}

export function weekdayLabel(dateKey) {
  return DAY_NAMES[parseDateKey(dateKey).getDay()];
}

export function createEmptyBlock() {
  return {
    id: uid("custom"),
    label: "",
    time: "",
    details: "",
    soft: false,
    tags: [],
  };
}
