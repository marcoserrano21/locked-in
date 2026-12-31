import { CHALLENGE_META, DAY_NAMES, DAY_NAMES_FULL, dayType } from "../schedule.js";
import {
  todayKey,
  yesterdayKey,
  nowMinutes,
  formatDisplayDate,
  dateKey,
  addDays,
  parseDateKey,
} from "../dates.js";
import { challengeProgress } from "../challenge.js";
import {
  computeStreak,
  longestStreak,
  dayCompletion,
  completionForDate,
  countSealedDays,
  countDaysWithChecks,
  isDone,
  isPreStartDate,
  weekSplit,
} from "../streaks.js";
import {
  describeOverride,
  resolveBlocksForDate,
  sortBlocksChronological,
  findNextCoreBlock,
} from "../work.js";
import { coachHints } from "../coach.js";
import { mergePlaybookFor } from "../hustle-playbook.js";
import { isBackupNagEligible, daysSinceBackup, BACKUP_STALE_DAYS } from "../backup.js";
import {
  completedSessions,
  defaultFitnessSettings,
  formatVolume,
  sessionVolume,
  sessionsThisWeek,
  workoutStreak,
} from "../fitness.js";
import { escapeHtml, icon, pctLabel } from "../ui/dom.js";
import { tabLabelFor } from "../ui/Nav.js";
import { renderFlash, renderInstallTip } from "../ui/Install.js";
import { renderPlan } from "../ui/Plan.js";
import { formatTimeShort } from "../ui/plan/ScheduleTimeline.js";
import { buildSwitcherLinks } from "../direction.js";

const STATUS_DUPLICATE_HINTS = new Set(["empty-wizard", "streak-risk"]);

const DAY30_STATUSES = [
  { id: "yes", label: "Yes" },
  { id: "partial", label: "Partial" },
  { id: "no", label: "No" },
  { id: "skip", label: "Skip" },
];

const COACH_SAMPLE = {
  q0: {
    text: "Deep work slipped. Move the priority block earlier in Edit, then protect it in Track.",
    action: "open-edit",
    actionLabel: "Open Edit",
  },
  q1: {
    text: "Weekly reset drifted. Add a short tidy block on a build day so Sunday stays light.",
    action: "open-edit",
    actionLabel: "Open Edit",
  },
  q2: {
    text: "Side-income math is fuzzy. Log every session and respect the soft stop before the hard cap.",
    action: "open-miles",
    actionLabel: "Open Miles",
  },
  q3: {
    text: "Monday outreach missed. Clear research / post / send before the week escapes.",
    action: "open-hustle-flow",
    actionLabel: "Open Hustle Flow",
  },
  q4: {
    text: "Check-in call skipped. Put a soft reminder on the calendar day and treat it as a kept promise.",
    action: "today-mode",
    actionLabel: "Open Today Track",
    mode: "track",
  },
};

const COACH_GENERIC = {
  q0: {
    text: "A core block slipped. Put it back on a build day in Edit, then protect it in Track.",
    action: "open-edit",
    actionLabel: "Open Edit",
  },
  q1: {
    text: "A habit drifted. Add a short block on a build day so it does not pile up.",
    action: "open-edit",
    actionLabel: "Open Edit",
  },
  q2: {
    text: "Money math is fuzzy. Log the session and respect the soft stop before the hard cap.",
    action: "open-miles",
    actionLabel: "Open Money",
  },
  q3: {
    text: "Weekly flow is still open. Clear research / post / send before the week escapes.",
    action: "open-hustle-flow",
    actionLabel: "Open Hustle Flow",
  },
  q4: {
    text: "A kept-promise block was skipped. Put it on the calendar day and treat it as core.",
    action: "today-mode",
    actionLabel: "Open Today Track",
    mode: "track",
  },
};

export function buildCueLine(block, prevBlock, index) {
  const label = String(block?.label || "next block").trim();
  const timeShort = block?.time ? formatTimeShort(block.time) : "";
  const prevLabel = prevBlock?.label ? String(prevBlock.label).trim() : "";

  if (index === 0 && timeShort) return `IF ${timeShort} → THEN ${label}`;
  if (prevLabel && timeShort) return `IF after ${prevLabel} (${timeShort}) → THEN ${label}`;
  if (prevLabel) return `IF after ${prevLabel} → THEN ${label}`;
  if (timeShort) return `IF ${timeShort} → THEN ${label}`;
  return `IF ready to begin → THEN ${label}`;
}

export function formatRunLabel(progress) {
  if (!progress.started && progress.status === "upcoming") {
    return `Starts in ${progress.daysUntilStart}d`;
  }
  if (progress.status === "completed") {
    return `Done ${progress.lengthDays}/${progress.lengthDays}`;
  }
  return `Day ${progress.dayNumber}/${progress.lengthDays}`;
}

function buildBackupBanner(state) {
  const s = state?.settings || {};
  if (s.backupNudgeDismissed) return "";
  if (!isBackupNagEligible(state)) return "";
  const since = daysSinceBackup(s.lastBackupAt);
  const age =
    since == null ? `${BACKUP_STALE_DAYS}+ days` : `${since} day${since === 1 ? "" : "s"}`;
  return `
    <aside class="dir-nudge" data-region="today-nudge" role="status" aria-label="Backup reminder">
      <p class="dir-nudge-eyebrow">Backup</p>
      <p class="dir-nudge-text">No fresh export (${escapeHtml(age)}). Export is your account on this device.</p>
      <div class="dir-nudge-actions">
        <button type="button" class="btn btn-primary flex-1" data-action="export-backup">Export JSON</button>
        <button type="button" class="btn flex-1" data-action="dismiss-backup-nudge">Not now</button>
      </div>
    </aside>`;
}

export function buildTomorrowSummary(state, selectedDate) {
  const tomorrow = dateKey(addDays(parseDateKey(selectedDate), 1));
  const dow = parseDateKey(tomorrow).getDay();
  const isRest = dayType(dow, state) !== "foundation";
  const blocks = sortBlocksChronological(resolveBlocksForDate(state, tomorrow));
  const first = blocks[0] || null;
  const firstTime = first?.time ? formatTimeShort(first.time) : "";
  const firstCue = first ? buildCueLine(first, null, 0) : "";
  return {
    date: tomorrow,
    dayShort: DAY_NAMES[dow],
    dayFull: DAY_NAMES_FULL[dow],
    isRest,
    modeLabel: isRest ? "Rest day" : "Build day",
    firstLabel: first?.label || "",
    firstTime,
    firstCue,
  };
}

export function buildDirectionTodayCtx(state, ui = {}, opts = {}) {
  const realToday = todayKey();
  const selectedDate = ui.selectedDate || realToday;
  const selectedDay = parseDateKey(selectedDate).getDay();
  const isToday = selectedDate === realToday;
  const isYesterday = selectedDate === yesterdayKey();
  const isFuture = selectedDate > realToday;
  const isPreStart = isPreStartDate(state, selectedDate);
  const canEdit =
    !isPreStart && (isToday || (isYesterday && state.settings?.yesterdayCatchUp !== false));
  const isPastLocked = !isToday && !isFuture && !canEdit;

  const rawBlocks = resolveBlocksForDate(state, selectedDate);
  const completion = completionForDate(state, selectedDate);
  const type = dayType(selectedDay, state);
  const isRestDay = type !== "foundation";
  const doneLookup = state.completions?.[selectedDate] || {};
  const currentNowMins = opts.nowMins != null ? opts.nowMins : nowMinutes();

  const { focus: rawFocus, mode, missed = [], missedIds = [] } = findNextCoreBlock(
    rawBlocks,
    doneLookup,
    isToday ? currentNowMins : null
  );
  const missedSet = new Set(isToday ? missedIds : []);
  const sortedRaw = sortBlocksChronological(rawBlocks);

  const blocks = sortedRaw.map((block, idx) => {
    const prevBlock = idx > 0 ? sortedRaw[idx - 1] : null;
    const done = isDone(state, selectedDate, block.id);
    const isFocus = canEdit && Boolean(rawFocus && block.id === rawFocus.id);
    const isCarried = isToday && !done && !block.soft && missedSet.has(block.id);
    return {
      ...block,
      num: String(idx + 1).padStart(2, "0"),
      done,
      isFocus,
      isCarried,
      timeShort: block?.time ? formatTimeShort(block.time) : "",
      cueLine: buildCueLine(block, prevBlock, idx),
    };
  });

  const focus = rawFocus ? blocks.find((b) => b.id === rawFocus.id) || null : null;
  const softRemaining = blocks.filter((b) => b.soft && !b.done).length;
  const override = state.workOverrides?.[selectedDate] || null;
  const overrideText = describeOverride(override);
  const pct = completion.coreCount
    ? Math.round((completion.doneCore / completion.coreCount) * 100)
    : 0;
  const progress = challengeProgress(state.challenge);
  const streak = computeStreak(state);
  const sealedTotal = countSealedDays(state);
  const isSample = state?.preset === "marco";
  const displayName = String(state?.settings?.displayName || "").trim();

  const startOffset = state.settings?.yesterdayCatchUp !== false ? -1 : 0;
  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const key = dateKey(addDays(parseDateKey(realToday), startOffset + i));
    const dow = parseDateKey(key).getDay();
    const c = completionForDate(state, key);
    return {
      key,
      dow,
      dayShort: DAY_NAMES[dow],
      dayFull: DAY_NAMES_FULL[dow],
      dateNum: formatDisplayDate(key).slice(0, 5),
      dayOfMonth: key.slice(8, 10),
      active: key === selectedDate,
      sealed: c.complete,
      isToday: key === realToday,
      isRest: dayType(dow, state) !== "foundation",
      doneCore: c.doneCore,
      coreCount: c.coreCount,
    };
  });

  const tomorrowSummary = buildTomorrowSummary(state, selectedDate);
  const playbook = mergePlaybookFor(state);
  const allHints = coachHints(state, { playbook, focusBlock: rawFocus });
  const coachHint = isToday && !completion.complete
    ? allHints.find((h) => !STATUS_DUPLICATE_HINTS.has(h.id)) || null
    : null;

  const nudgeHtml =
    buildBackupBanner(state) ||
    renderInstallTip(state, {
      canInstall: Boolean(opts.canInstall),
      standalone: opts.standalone,
    });

  const sealedBefore = Object.keys(state.completions || {}).some(
    (key) => completionForDate(state, key).complete
  );
  const showTour = !state.settings?.tourCompleted && !sealedBefore;

  const liveAnnouncement = completion.complete
    ? `Day sealed. ${completion.doneCore} of ${completion.coreCount} core complete. ${sealedTotal} total sealed days.`
    : focus
      ? `${completion.doneCore} of ${completion.coreCount} core complete. Next block: ${focus.label}.`
      : `${completion.doneCore} of ${completion.coreCount} core complete.`;

  const lockNote = isPreStart
    ? `Before your track starts (${formatDisplayDate(state.challenge?.startDate || selectedDate)}). View only.`
    : isFuture
      ? `Preview only. Checks unlock on ${formatDisplayDate(selectedDate)}.`
      : isPastLocked
        ? "Past day. View only."
        : "";

  return {
    realToday,
    selectedDate,
    selectedDateLabel: formatDisplayDate(selectedDate),
    selectedDay,
    selectedDayFull: DAY_NAMES_FULL[selectedDay],
    selectedDayShort: DAY_NAMES[selectedDay],
    isToday,
    isYesterday,
    isFuture,
    isPreStart,
    isPastLocked,
    canEdit,
    isRestDay,
    dayModeLabel: overrideText || (isRestDay ? "Rest day" : "Build day"),
    blocks,
    completion,
    left: Math.max(0, completion.coreCount - completion.doneCore),
    focus,
    mode,
    missed,
    missedIds: isToday ? missedIds : [],
    softRemaining,
    override,
    overrideText,
    pct,
    progress,
    runLabel: formatRunLabel(progress),
    streak,
    sealedTotal,
    isSample,
    displayName,
    weekDays,
    tomorrowSummary,
    coachHint,
    nudgeHtml,
    showTour,
    liveAnnouncement,
    lockNote,
  };
}

function summarizeDay30(answers, total) {
  let onTrack = 0;
  let atRisk = 0;
  let answered = 0;
  for (let i = 0; i < total; i++) {
    const status = answers[`q${i}`]?.status;
    if (!status) continue;
    answered += 1;
    if (status === "yes" || status === "partial") onTrack += 1;
    if (status === "no" || status === "partial") atRisk += 1;
  }
  return { answered, onTrack, atRisk, unanswered: total - answered };
}

export function buildDirectionProofCtx(state, ui = {}) {
  const streak = computeStreak(state);
  const longest = longestStreak(state);
  const sealedTotal = countSealedDays(state);
  const daysWithChecks = countDaysWithChecks(state);
  const split = weekSplit(state);
  const progress = challengeProgress(state.challenge);
  const isSample = state?.preset === "marco";

  const log = state.fitnessLog || [];
  const fitnessSettings = { ...defaultFitnessSettings(), ...(state.fitnessSettings || {}) };
  const unit = fitnessSettings.preferredUnit || "lb";
  const fitStreak = workoutStreak(log);
  const weekSessions = sessionsThisWeek(log);
  const weekWorkouts = weekSessions.length;
  const weekVolRaw = weekSessions.reduce((sum, s) => sum + sessionVolume(s, unit), 0);
  const weekVol = formatVolume(weekVolRaw);

  const recentDays = [];
  for (let i = 0; i < 14; i++) {
    const c = dayCompletion(state, i);
    const isRest = c.type !== "foundation";
    const statusTag = c.preStart
      ? "Before track"
      : c.complete
        ? isRest
          ? "Rest sealed"
          : "Sealed"
        : c.doneCore > 0
          ? "Carried"
          : "Open";
    recentDays.push({
      date: c.date,
      displayDate: formatDisplayDate(c.date),
      dayShort: DAY_NAMES[c.dow],
      dayNumLabel: c.date.slice(8, 10),
      isRest,
      modeLabel: isRest ? "Rest" : "Build",
      doneCore: c.doneCore,
      coreCount: c.coreCount,
      pct: Math.round(c.pct * 100),
      complete: c.complete,
      preStart: c.preStart,
      statusTag,
      statusKey: c.preStart
        ? "prestart"
        : c.complete
          ? isRest
            ? "rest-sealed"
            : "sealed"
          : c.doneCore > 0
            ? "carried"
            : "open",
    });
  }
  const recentDaysChrono = [...recentDays].reverse();

  const questions =
    Array.isArray(state.day30Questions) && state.day30Questions.length
      ? state.day30Questions
      : CHALLENGE_META.reviewQuestions || [];
  const answers = state.day30Answers || {};
  const openId = ui.day30Open || null;
  const showCoach = Boolean(ui.day30Coach);
  const summary = summarizeDay30(answers, questions.length);
  const sectionOpen =
    ui.day30SectionOpen != null
      ? Boolean(ui.day30SectionOpen)
      : progress.unlocked || progress.nearEnd;
  const edits = state.scheduleEdits?.length || 0;
  const milesTabLabel = tabLabelFor("miles", state);

  const shareScope = ui.proofShareScope === "month" ? "month" : "week";
  const heatCount = Math.min(30, Math.max(7, progress.lengthDays));

  return {
    streak,
    longest,
    sealedTotal,
    daysWithChecks,
    split,
    buildPctLabel: pctLabel(split.buildPct),
    maintainPctLabel: pctLabel(split.maintainPct),
    buildPctInt: Math.round(split.buildPct * 100),
    maintainPctInt: Math.round(split.maintainPct * 100),
    progress,
    runLabel: formatRunLabel(progress),
    isSample,
    unit,
    fitStreak,
    weekWorkouts,
    weekVol,
    recentDays,
    recentDaysChrono,
    shareScope,
    heatCount,
    day30: {
      questions,
      answers,
      openId,
      showCoach,
      summary,
      sectionOpen,
      nearEnd: progress.nearEnd,
      unlocked: progress.unlocked,
      dayNum: progress.dayNumber,
      lengthDays: progress.lengthDays,
      edits,
      milesTabLabel,
      coachNotes: isSample ? COACH_SAMPLE : COACH_GENERIC,
    },
  };
}

export function renderDay30ReviewModule(ctx) {
  const { day30 } = ctx;
  if (!day30?.nearEnd && !day30?.unlocked) return "";
  const earlyNudge = day30.nearEnd && !day30.unlocked;

  const board = day30.questions
    .map((q, i) => {
      const id = `q${i}`;
      const ans = day30.answers[id] || {};
      const isOpen = day30.openId === id;
      const status = ans.status || "";
      return `
        <div class="review-row ${status ? `is-${status}` : ""}">
          <button type="button" class="review-head" data-action="day30-open" data-id="${id}" aria-expanded="${isOpen}">
            <span class="dir-tabular font-bold" style="color:var(--build)">${String(i + 1).padStart(2, "0")}</span>
            <span class="min-w-0 flex-1 text-left">
              <span class="block text-sm leading-snug">${escapeHtml(q)}</span>
              <span class="block mt-1 text-xs" style="color:var(--mute)">${status ? escapeHtml(status) : "Tap to answer"}</span>
            </span>
            <span class="chevron-rot ${isOpen ? "is-open" : ""} shrink-0" aria-hidden="true">${icon("down", "h-4 w-4")}</span>
          </button>
          ${
            isOpen
              ? `<div class="review-body">
                  <div class="flex flex-wrap gap-2" role="group" aria-label="Answer question ${i + 1}">
                    ${DAY30_STATUSES.map(
                      (s) =>
                        `<button type="button" class="chip ${status === s.id ? "chip-build" : ""}" data-action="day30-status" data-id="${id}" data-status="${s.id}" aria-pressed="${status === s.id}">${s.label}</button>`
                    ).join("")}
                  </div>
                  <form class="mt-3 space-y-2" data-action="day30-note" data-id="${id}">
                    <div class="flex items-center justify-between gap-2">
                      <label class="block help-text" for="note-${id}">Note (optional)</label>
                      <span class="field-counter" data-counter-for="note-${id}">${String(ans.note || "").length}/200</span>
                    </div>
                    <input class="input" id="note-${id}" name="note" maxlength="200" placeholder="One-line proof or lesson" value="${escapeHtml(ans.note || "")}" />
                    <button class="btn w-full" type="submit">Save note</button>
                  </form>
                </div>`
              : ""
          }
        </div>`;
    })
    .join("");

  const weakNotes = day30.questions
    .map((_, i) => {
      const id = `q${i}`;
      const status = day30.answers[id]?.status;
      if (status !== "no" && status !== "partial") return "";
      const coach = day30.coachNotes[id];
      if (!coach) return "";
      const actionAttr =
        coach.action === "today-mode"
          ? 'data-action="set-tab" data-tab="today"'
          : `data-action="${coach.action}"`;
      const label = coach.action === "open-miles" ? `Open ${day30.milesTabLabel}` : coach.actionLabel;
      return `<li class="space-y-2">
        <p class="text-sm" style="color:var(--text-soft)"><strong style="color:var(--text)">Q${i + 1}:</strong> ${escapeHtml(coach.text)}</p>
        <button type="button" class="btn w-full" ${actionAttr}>${escapeHtml(label)}</button>
      </li>`;
    })
    .filter(Boolean)
    .join("");

  return `
    <section class="panel dir-review-panel" id="day30-review" aria-label="End review">
      <button type="button" class="review-head w-full !px-0" data-action="toggle-day30-section" aria-expanded="${day30.sectionOpen}">
        <span class="min-w-0 text-left">
          <span class="block eyebrow mb-0">Day ${day30.lengthDays} review</span>
          <span class="block mt-1 text-xs" style="color:var(--mute)">Answered ${day30.summary.answered}/${day30.questions.length} · ${day30.unlocked ? "Unlocked" : `Day ${day30.dayNum}/${day30.lengthDays}`}</span>
        </span>
        <span class="chevron-rot ${day30.sectionOpen ? "is-open" : ""}" aria-hidden="true">${icon("down", "h-5 w-5")}</span>
      </button>
      ${
        day30.sectionOpen
          ? `<div class="mt-3 space-y-3">
              ${
                earlyNudge
                  ? `<div class="banner banner-warn" role="status">Day ${day30.dayNum}/${day30.lengthDays}. Start the review when ready. Early notes help shape the next run.</div>`
                  : ""
              }
              <div class="flex flex-wrap gap-3 text-xs" style="color:var(--mute)">
                <span>On track: <strong style="color:var(--build)">${day30.summary.onTrack}</strong></span>
                <span>Carry/adjust: <strong style="color:var(--text)">${day30.summary.atRisk}</strong></span>
                <span>Plan edits: ${day30.edits}</span>
              </div>
              <div class="space-y-2">${board}</div>
              <button type="button" class="btn btn-primary w-full" data-action="day30-coach" aria-expanded="${day30.showCoach}" ${day30.summary.atRisk === 0 ? "disabled" : ""}>
                ${day30.showCoach ? "Hide adjust notes" : "Generate adjust notes"}
              </button>
              ${
                day30.summary.atRisk === 0
                  ? `<p class="help-text text-center">Mark any answer Partial or No to generate adjust notes.</p>`
                  : ""
              }
              ${
                day30.showCoach && day30.summary.atRisk > 0
                  ? `<div class="rounded-lg p-3" style="background:var(--surface-2)">
                      <p class="eyebrow mb-2">Adjust notes</p>
                      ${
                        weakNotes
                          ? `<ul class="space-y-3">${weakNotes}</ul>`
                          : `<p class="text-sm" style="color:var(--mute)">No adjustment items yet.</p>`
                      }
                    </div>`
                  : ""
              }
            </div>`
          : ""
      }
    </section>`;
}

export function renderCoachStrip(coachHint) {
  if (!coachHint) return "";
  const actionAttr =
    coachHint.action === "set-tab"
      ? `data-action="set-tab" data-tab="${escapeHtml(coachHint.tab || "proof")}"`
      : coachHint.action
        ? `data-action="${escapeHtml(coachHint.action)}"`
        : "";
  return `
    <div class="dir-coach-note" role="status">
      <p class="dir-coach-note-text">${escapeHtml(coachHint.message)}</p>
      ${
        coachHint.action
          ? `<button type="button" class="dir-coach-note-btn" ${actionAttr}>${escapeHtml(coachHint.actionLabel || "Open")} →</button>`
          : ""
      }
    </div>`;
}

export function renderPrototypeSwitcher(activeDir, locationLike) {
  const links = buildSwitcherLinks(locationLike);
  return `
    <aside class="proto-chrome" aria-label="Prototype direction switcher">
      <span class="proto-chrome-label">Prototype</span>
      <div class="proto-chrome-group" role="group" aria-label="Switch direction keeping current data">
        ${links.sameData
          .map((item) => {
            const isActive = activeDir === item.id;
            return `<a class="proto-link ${isActive ? "is-active" : ""}" href="${escapeHtml(item.href)}"${isActive ? ' aria-current="true"' : ""} title="${escapeHtml(item.name)}">${escapeHtml(item.short)}<span class="proto-link-name"> ${escapeHtml(item.name)}</span></a>`;
          })
          .join("")}
      </div>
      <details class="proto-slots">
        <summary class="proto-slots-trigger">Fresh slots</summary>
        <div class="proto-slots-menu">
          <p class="proto-slots-note">Isolated guest slots start at welcome:</p>
          ${links.isolatedGuests
            .map(
              (item) =>
                `<a class="proto-slot-link" href="${escapeHtml(item.href)}">Fresh ${escapeHtml(item.short)} · ${escapeHtml(item.guestSlot)}</a>`
            )
            .join("")}
          <a class="proto-slot-link proto-slot-legacy" href="${escapeHtml(links.legacyUrl)}">Current UI</a>
        </div>
      </details>
    </aside>`;
}

export function renderUnknownRouteNotice(unknownRouteHash) {
  const clean = String(unknownRouteHash || "").trim();
  if (!clean) return "";
  return `
    <aside class="dir-unknown-route" role="status" data-region="unknown-route-notice">
      <p class="dir-unknown-route-text">Route ${escapeHtml(clean)} is not a board view. Showing Today.</p>
      <button type="button" class="dir-unknown-route-btn" data-action="set-tab" data-tab="today">Dismiss</button>
    </aside>`;
}

export function renderEntrySkeleton(dir) {
  return `
    <div class="dir-skeleton dir-skeleton-${escapeHtml(dir)}" data-dir-skeleton aria-busy="true" aria-label="Loading board preview">
      <div class="dir-skeleton-bar is-wide" aria-hidden="true"></div>
      <div class="dir-skeleton-bar is-mid" aria-hidden="true"></div>
      <div class="dir-skeleton-bar is-short" aria-hidden="true"></div>
    </div>`;
}

export function renderDirectionEditView(state, ui, dirLabel) {
  const prog = challengeProgress(state.challenge);
  const isSample = state?.preset === "marco";
  return `
    <section class="screen dir-edit-screen">
      <header class="dir-edit-header">
        <div class="min-w-0">
          <p class="eyebrow">${isSample ? `${escapeHtml(dirLabel)} · Edit the track · Sample` : `${escapeHtml(dirLabel)} · Edit the track`}</p>
          <h1 class="display">Today</h1>
          <p class="mt-2 text-sm" style="color:var(--header-soft)">Day ${prog.dayNumber} of ${prog.lengthDays}. Adjust blocks here, then return to Track.</p>
        </div>
        <button type="button" class="btn shrink-0 !min-h-11 !px-4" data-action="today-mode" data-mode="track">Track</button>
      </header>
      ${renderFlash(ui.flash)}
      ${renderPlan(state, ui, { embedded: true })}
    </section>`;
}
