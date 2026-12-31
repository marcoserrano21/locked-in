import { challengeProgress } from "./challenge.js";
import { todayKey } from "./dates.js";
import { completionForDate, streakAtRisk } from "./streaks.js";
import { resolveBlocksForDate } from "./work.js";
import { copy } from "./copy/voice.js";

function isWorkoutBlock(block) {
  if (!block) return false;
  const label = String(block.label || "").toLowerCase();
  const tags = (block.tags || []).map((t) => String(t.label || t).toLowerCase());
  return tags.includes("workout") || /workout|gym|lift|train/.test(label);
}

/**
 * Rule-based Coach Brain. Deterministic, on-device, no cloud ML.
 */
export function coachHints(state, opts = {}) {
  const hints = [];
  const today = todayKey();
  const isToday = true;
  const blocks = resolveBlocksForDate(state, today);
  const completion = completionForDate(state, today);
  const progress = challengeProgress(state.challenge);
  const dayNum = progress.dayNumber;
  const lengthDays = progress.lengthDays;
  const hour = new Date().getHours();
  const focusBlock = opts.focusBlock || null;

  const emptyWeek = Object.values(state.schedule || {}).every((day) => !(day || []).length);
  if (emptyWeek && !state.settings?.setupWizardCompleted && state.preset === "blank") {
    hints.push({
      id: "empty-wizard",
      message: copy.coach.emptyWizard,
      action: "open-edit",
      actionLabel: "Open Edit",
    });
  }

  if (blocks.length && isToday && streakAtRisk(state)) {
    const left = Math.max(0, completion.coreCount - completion.doneCore);
    hints.push({
      id: "streak-risk",
      message: `${left} core still open today.`,
      action: "set-tab",
      actionLabel: "Open Today",
      tab: "today",
    });
  }

  const workoutBlock = blocks.find((b) => isWorkoutBlock(b));
  const hasWorkoutToday = (state.fitnessLog || []).some(
    (s) => s.date === today && (s.completedAt || (s.exercises || []).length > 0)
  );
  const suppressWorkoutHint =
    (focusBlock && isWorkoutBlock(focusBlock)) || hasWorkoutToday;
  if (workoutBlock && !hasWorkoutToday && isToday && !suppressWorkoutHint) {
    hints.push({
      id: "workout-block",
      message: hour >= 20 ? copy.coach.workoutLate : copy.coach.workoutBlock,
      action: "open-fitness-today",
      actionLabel: "Open Train",
    });
  }

  const questions = state.day30Questions || [];
  const answers = state.day30Answers || {};
  const qCount = questions.length || 5;
  let unanswered = 0;
  for (let i = 0; i < qCount; i++) {
    if (!answers[`q${i}`]?.status) unanswered += 1;
  }
  if (progress.nearEnd && unanswered > 0) {
    hints.push({
      id: "day30-early",
      message: copy.coach.reviewEarly(dayNum, lengthDays, unanswered),
      action: "set-tab",
      actionLabel: "Open Proof",
      tab: "proof",
    });
  }
  if (progress.lateEnd && unanswered / qCount >= 0.5) {
    hints.push({
      id: "day30-late",
      message: copy.coach.reviewLate(dayNum, lengthDays),
      action: "set-tab",
      actionLabel: "Open Proof",
      tab: "proof",
    });
  }

  if (completion.complete) {
    return hints.filter(
      (h) =>
        h.id === "day30-early" ||
        h.id === "day30-late" ||
        h.id === "workout-block" ||
        h.id === "empty-wizard"
    );
  }

  return hints;
}

export { isWorkoutBlock };
