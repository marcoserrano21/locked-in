import { DAY_NAMES, DAY_NAMES_FULL, dayType } from "../schedule.js";
import {
  todayKey,
  yesterdayKey,
  nowMinutes,
  parseTimeToMinutes,
  formatDisplayDate,
  dateKey,
  addDays,
  parseDateKey,
} from "../dates.js";
import { challengeProgress } from "../challenge.js";
import { computeStreak, completionForDate, isDone, isPreStartDate } from "../streaks.js";
import {
  describeOverride,
  resolveBlocksForDate,
  sortBlocksChronological,
  findNextCoreBlock,
} from "../work.js";
import { escapeHtml, icon, tagChips } from "./dom.js";
import { tagsToFormValue } from "../tags.js";
import { formatTimeShort } from "./plan/ScheduleTimeline.js";
import { renderPlan } from "./Plan.js";
import { renderFlash, renderInstallTip } from "./Install.js";
import { coachHints } from "../coach.js";
import { mergePlaybookFor } from "../hustle-playbook.js";
import { isBackupNagEligible, daysSinceBackup, BACKUP_STALE_DAYS } from "../backup.js";
import { copy } from "../copy/voice.js";
import { renderDateField } from "./DatePicker.js";

const AT_RISK_HOUR = 18; // 6pm local

function isAtRisk(blocks, doneLookup, completion, isToday, streak = 0, nowMins = nowMinutes()) {
  if (!isToday || completion.complete || !completion.coreCount || streak <= 0) return false;
  if (nowMins >= AT_RISK_HOUR * 60) return true;
  const incompleteCores = blocks.filter((b) => !b.soft && !doneLookup[b.id]);
  if (!incompleteCores.length) return false;
  const lastStart = Math.max(
    ...incompleteCores.map((b) => parseTimeToMinutes(b.time)).filter((n) => n != null)
  );
  return Number.isFinite(lastStart) && nowMins >= lastStart;
}

function editToggleBtn(todayMode) {
  if (todayMode === "edit") {
    return `<button type="button" class="btn shrink-0 !min-h-11 !px-3 !text-xs" data-action="today-mode" data-mode="track">Track</button>`;
  }
  return `<button type="button" class="icon-btn shrink-0" data-action="today-mode" data-mode="edit" aria-label="Edit schedule">${icon("edit", "h-5 w-5")}</button>`;
}

const STATUS_DUPLICATE_HINTS = new Set(["empty-wizard", "streak-risk"]);

function renderCoachStrip(state, focusBlock) {
  const playbook = mergePlaybookFor(state);
  const hints = coachHints(state, { playbook, focusBlock });
  const h = hints.find((hint) => !STATUS_DUPLICATE_HINTS.has(hint.id));
  if (!h) return "";
  const actionAttr =
    h.action === "set-tab"
      ? `data-action="set-tab" data-tab="${h.tab || "proof"}"`
      : h.action
        ? `data-action="${escapeHtml(h.action)}"`
        : "";
  return `
    <div class="coach-strip" data-region="coach-banners" role="status">
      <span class="coach-strip-text">${escapeHtml(h.message)}</span>
      ${
        h.action
          ? `<button type="button" class="coach-strip-link" ${actionAttr}>${escapeHtml(h.actionLabel || "Open")} →</button>`
          : ""
      }
    </div>`;
}

function challengeStatLabel(state) {
  const p = challengeProgress(state.challenge);
  if (!p.started && p.status === "upcoming") return `Starts in <strong>${p.daysUntilStart}d</strong>`;
  if (p.status === "completed") return `Done <strong>${p.lengthDays}/${p.lengthDays}</strong>`;
  return `Day <strong>${p.dayNumber}/${p.lengthDays}</strong>`;
}

export function renderStatsRail(state, selectedDate) {
  const streak = computeStreak(state);
  const completion = completionForDate(state, selectedDate || todayKey());
  return `
    <div class="stats-inline" data-region="stats-rail" role="group" aria-label="Day stats">
      <span>${challengeStatLabel(state)}</span>
      <span class="stats-inline-sep" aria-hidden="true">·</span>
      <span>Streak <strong class="stats-inline-streak">${streak}</strong></span>
      <span class="stats-inline-sep" aria-hidden="true">·</span>
      <span>Core <strong>${completion.doneCore}/${completion.coreCount}</strong></span>
    </div>`;
}

function renderBackupBanner(state) {
  const s = state.settings || {};
  if (s.backupNudgeDismissed) return "";
  if (!isBackupNagEligible(state)) return "";
  const since = daysSinceBackup(s.lastBackupAt);
  const age =
    since == null ? `${BACKUP_STALE_DAYS}+ days` : `${since} day${since === 1 ? "" : "s"}`;
  return `
    <aside class="panel-quiet" data-region="today-nudge" role="status" aria-label="Backup reminder">
      <p class="eyebrow mb-1" style="color:var(--maintain)">Backup</p>
      <p class="text-sm" style="color:var(--text-soft)">No fresh export (${escapeHtml(age)}). Export is your account on this phone.</p>
      <div class="mt-3 flex gap-2">
        <button type="button" class="btn btn-primary flex-1" data-action="export-backup">Export JSON</button>
        <button type="button" class="btn flex-1" data-action="dismiss-backup-nudge">Not now</button>
      </div>
    </aside>`;
}

function renderTodayNudge(state, opts = {}) {
  return (
    renderBackupBanner(state) ||
    renderInstallTip(state, {
      canInstall: Boolean(opts.canInstall),
      standalone: opts.standalone,
    })
  );
}

function renderStatusBanner(state, ui, ctx) {
  const {
    canEdit,
    isToday,
    isYesterday,
    isFuture,
    isPastLocked,
    completion,
    blocks,
    focus,
    mode,
    missed = [],
    softRemaining,
    override,
    selectedDate,
    pct,
    atRisk,
  } = ctx;
  const left = Math.max(0, completion.coreCount - completion.doneCore);

  if (isFuture) {
    return `
      <div class="status-banner" data-region="now-card" role="status">
        <div class="min-w-0 flex-1">
          <p class="status-banner-text">Preview · ${escapeHtml(formatDisplayDate(selectedDate))}</p>
          <p class="status-banner-sub">Preview only. Blocks unlock on ${escapeHtml(formatDisplayDate(selectedDate))}.</p>
        </div>
      </div>`;
  }

  if (ctx.isPreStart) {
    return `
      <div class="status-banner" data-region="now-card" role="status">
        <div class="min-w-0 flex-1">
          <p class="status-banner-text">Before your track</p>
          <p class="status-banner-sub">Your track starts ${escapeHtml(formatDisplayDate(state.challenge.startDate))}. This day cannot be checked or sealed.</p>
        </div>
      </div>`;
  }

  if (isPastLocked) {
    return `
      <div class="status-banner" data-region="now-card" role="status">
        <div class="min-w-0 flex-1">
          <p class="status-banner-text">Past day · ${completion.doneCore}/${completion.coreCount} core</p>
          <p class="status-banner-sub">View only. Editing stays open for today${state.settings.yesterdayCatchUp !== false ? " and yesterday" : ""}.</p>
        </div>
      </div>`;
  }

  if (completion.complete && isToday) {
    return `
      <div class="status-banner status-banner-sealed" data-region="now-card" role="status">
        <p class="status-banner-text min-w-0 flex-1">${icon("check", "h-4 w-4")} Day sealed. All core blocks done${softRemaining ? ` · ${softRemaining} soft left` : ""}</p>
        <button type="button" class="btn btn-primary status-banner-action !min-h-11 !px-4 !text-xs shrink-0" data-action="share-progress" data-scope="day">Share</button>
      </div>`;
  }

  if (!blocks.length) {
    return `
      <div class="status-banner" data-region="now-card">
        <div class="min-w-0 flex-1">
          <p class="status-banner-text">${copy.today.emptyTrack}</p>
        </div>
        <button type="button" class="btn btn-primary !min-h-11 !px-4 !text-xs shrink-0" data-action="today-mode" data-mode="edit">Edit</button>
      </div>`;
  }

  const riskClass = atRisk ? "status-banner-risk" : "";
  const headline = atRisk
    ? `Streak at risk. ${left} core block${left === 1 ? "" : "s"} left today`
    : left > 0
      ? `${left} core block${left === 1 ? "" : "s"} left`
      : "Core complete";
  const focusTime = focus?.time ? `, ${escapeHtml(formatTimeShort(focus.time))}` : "";
  const missedCount = isToday ? missed.length : 0;
  let nextLine = "";
  if (focus && !completion.complete) {
    if (mode === "now") nextLine = `Now: ${escapeHtml(focus.label)}${focusTime}`;
    else if (mode === "catchup") nextLine = `Catch-up (missed): ${escapeHtml(focus.label)}${focusTime}`;
    else if (mode === "next") nextLine = `Next: ${escapeHtml(focus.label)}${focusTime}`;
    else nextLine = `Open: ${escapeHtml(focus.label)}`;
    if (missedCount > 0 && mode !== "catchup") {
      nextLine += ` · ${missedCount} missed earlier`;
    }
  }
  const ctaLabel = mode === "catchup" ? "Catch up" : "Check";

  return `
    <div class="status-banner ${riskClass}" data-region="now-card">
      <div class="min-w-0 flex-1">
        <div class="mb-0.5 flex flex-wrap items-center gap-1">
          ${isYesterday ? '<span class="chip chip-data">catch-up</span>' : ""}
          ${override ? `<span class="chip chip-maintain">${override.type === "work" ? "shift" : "off"}</span>` : ""}
        </div>
        <p class="status-banner-text">${escapeHtml(headline)}</p>
        ${nextLine ? `<p class="status-banner-sub">${nextLine}</p>` : ""}
        <div class="day-rail mt-2"><div class="day-rail-fill" data-region="day-rail" style="width:${pct}%"></div></div>
      </div>
      ${
        focus && canEdit && !completion.complete
          ? `<button type="button" class="btn btn-primary !min-h-11 !px-4 !text-xs shrink-0" data-action="toggle-block" data-id="${escapeHtml(focus.id)}" data-date="${selectedDate}" data-source="header">${ctaLabel}</button>`
          : ""
      }
    </div>`;
}

function renderTomorrowFooter(state, selectedDate) {
  const tomorrow = dateKey(addDays(parseDateKey(selectedDate), 1));
  const dow = new Date(`${tomorrow}T12:00:00`).getDay();
  const type = dayType(dow, state);
  const blocks = resolveBlocksForDate(state, tomorrow);
  const first = sortBlocksChronological(blocks)[0];
  const typeLabel = type === "foundation" ? "Build day" : "Maintenance day";
  const firstLine = first?.time ? `first block ${formatTimeShort(first.time)}` : "no blocks yet";
  return `
    <p class="tomorrow-footer" data-region="tomorrow-footer">
      Tomorrow: <strong>${DAY_NAMES[dow]}</strong> · ${escapeHtml(typeLabel)} · ${escapeHtml(firstLine)}
    </p>`;
}

function coachHasEditHint(state) {
  const playbook = mergePlaybookFor(state);
  return coachHints(state, { playbook }).some((h) => h.action === "open-edit");
}

function renderHybridBlockList(state, blocks, selectedDate, canEdit, focusId, missedIds = []) {
  const sorted = sortBlocksChronological(blocks);
  const missedSet = new Set(missedIds);
  return sorted
    .map((b) => {
      const done = isDone(state, selectedDate, b.id);
      const isFocus = canEdit && focusId && b.id === focusId;
      const isMissed = !done && !b.soft && missedSet.has(b.id);
      const chips = `${isMissed ? `<span class="chip chip-missed">Missed</span>` : ""}${tagChips(b.tags, b.soft)}`;
      const tagPreview = tagsToFormValue(b.tags || []);
      return `
        <button type="button" class="hybrid-row ${done ? "is-done" : ""} ${isFocus ? "is-focus" : ""} ${isMissed ? "is-missed" : ""} ${canEdit ? "" : "is-locked"}" data-action="toggle-block" data-id="${escapeHtml(b.id)}" data-date="${selectedDate}" data-block-id="${escapeHtml(b.id)}" data-preview-label="${escapeHtml(b.label || "")}" data-preview-time="${escapeHtml(formatTimeShort(b.time))}" data-preview-tags="${escapeHtml(tagPreview)}" data-preview-soft="${b.soft ? "1" : "0"}" data-preview-details="${escapeHtml(b.details || "")}" ${canEdit ? "" : 'aria-disabled="true"'} aria-pressed="${done}">
          <span class="hybrid-rail" aria-hidden="true">
            <span class="hybrid-time">${escapeHtml(formatTimeShort(b.time))}</span>
            <span class="hybrid-dot"></span>
          </span>
          <span class="check shrink-0 ${done ? "is-done" : ""}" aria-hidden="true">${done ? icon("check", "h-4 w-4") : ""}</span>
          <span class="hybrid-body min-w-0 text-left">
            <span class="hybrid-label">${escapeHtml(b.label)}</span>
            ${chips ? `<span class="hybrid-chips">${chips}</span>` : ""}
          </span>
        </button>`;
    })
    .join("");
}

function renderDayPanel(state, ui, ctx) {
  const { selectedDate, selectedDay, canEdit, isToday, isYesterday, isFuture, isPastLocked, blocks, completion, type, override, focus, missedIds = [] } = ctx;
  const week = Array.from({ length: 7 }, (_, i) => dateKey(addDays(parseDateKey(todayKey()), i)));
  const realToday = todayKey();
  const pills = week
    .map((key) => {
      const dow = new Date(`${key}T12:00:00`).getDay();
      const c = completionForDate(state, key);
      const active = key === selectedDate;
      const sealed = c.complete;
      const isRealToday = key === realToday;
      return `
        <button type="button" class="pill-day ${dayType(dow, state)} ${active ? "is-active" : ""} ${sealed ? "is-done" : ""} ${isRealToday ? "is-today" : ""}" data-action="select-date" data-date="${key}" data-day="${dow}" aria-label="${DAY_NAMES[dow]} ${formatDisplayDate(key)}${sealed ? ", sealed" : ""}${isRealToday ? ", today" : ""}" aria-pressed="${active}">
          <span class="block text-xs font-semibold">${DAY_NAMES[dow]}</span>
          <span class="block text-xs">${formatDisplayDate(key).slice(0, 5)}</span>
          ${isRealToday ? '<span class="pill-today-dot" aria-hidden="true"></span>' : ""}
        </button>`;
    })
    .join("");

  const listHeading = isToday
    ? "Today's blocks"
    : isYesterday
      ? "Yesterday's blocks"
      : isFuture
        ? `Preview · ${DAY_NAMES_FULL[selectedDay]} blocks`
        : `${formatDisplayDate(selectedDate)} blocks`;

  const lockHelper = ctx.isPreStart
    ? `<p class="help-text mb-2">Before your track starts — view only.</p>`
    : isFuture
    ? `<p class="help-text mb-2">Preview only. Checks unlock on ${escapeHtml(formatDisplayDate(selectedDate))}.</p>`
    : isPastLocked
      ? `<p class="help-text mb-2">Past day — view only.</p>`
      : "";

  const hideEmptyEdit = coachHasEditHint(state);
  const listHtml = `<div class="hybrid-list" data-region="block-list">${
    blocks.length
      ? renderHybridBlockList(state, blocks, selectedDate, canEdit, focus?.id, isToday ? missedIds : [])
      : `<div class="py-4 text-center">
          <p class="text-sm" style="color:var(--mute)">No blocks for this day.</p>
          ${hideEmptyEdit ? "" : `<button type="button" class="btn btn-primary mt-3 w-full" data-action="today-mode" data-mode="edit">Open Edit</button>`}
        </div>`
  }</div>`;

  return `
    <section class="panel" data-region="day-panel">
      <div class="mb-3 flex items-start justify-between gap-2">
        <div class="min-w-0">
          <p class="text-sm font-semibold leading-snug">${DAY_NAMES_FULL[selectedDay]}</p>
          <p class="text-sm font-semibold leading-snug" style="color:var(--text-soft)">${override ? describeOverride(override) : type === "foundation" ? "Build day" : "Maintenance"}</p>
        </div>
        <div class="flex shrink-0 items-center gap-1">
          <span class="chip chip-build" data-region="core-chip">${completion.doneCore}/${completion.coreCount} core</span>
        </div>
      </div>
      <div class="mb-3">
        ${renderDateField({
          id: "today-date",
          name: "todayDate",
          value: selectedDate,
          action: "select-today-date",
          label: "Day",
        })}
      </div>
      <div class="mb-3 day-pill-grid" role="group" aria-label="This week">${pills}</div>
      <p class="eyebrow mb-1">${escapeHtml(listHeading)}</p>
      ${lockHelper}
      ${listHtml}
      ${ctx.isToday && completion.complete ? renderTomorrowFooter(state, selectedDate) : ""}
    </section>`;
}

function buildTrackContext(state, ui, opts = {}) {
  const realToday = todayKey();
  const selectedDate = ui.selectedDate || realToday;
  const selectedDay = new Date(`${selectedDate}T12:00:00`).getDay();
  const isToday = selectedDate === realToday;
  const isYesterday = selectedDate === yesterdayKey();
  const isFuture = selectedDate > realToday;
  const isPreStart = isPreStartDate(state, selectedDate);
  const canEdit = !isPreStart && (isToday || (isYesterday && state.settings.yesterdayCatchUp !== false));
  const isPastLocked = !isToday && !isFuture && !canEdit;
  const blocks = resolveBlocksForDate(state, selectedDate);
  const completion = completionForDate(state, selectedDate);
  const type = dayType(selectedDay, state);
  const doneLookup = state.completions?.[selectedDate] || {};
  const currentNowMins = opts.nowMins != null ? opts.nowMins : nowMinutes();
  const { focus, mode, missed = [], missedIds = [] } = findNextCoreBlock(
    blocks,
    doneLookup,
    isToday ? currentNowMins : null
  );
  const softRemaining = blocks.filter((b) => b.soft && !doneLookup[b.id]).length;
  const override = state.workOverrides?.[selectedDate];
  const pct = completion.coreCount ? Math.round((completion.doneCore / completion.coreCount) * 100) : 0;
  const streak = computeStreak(state);
  const atRisk = isAtRisk(blocks, doneLookup, completion, isToday, streak, currentNowMins);
  return {
    selectedDate,
    selectedDay,
    isToday,
    isYesterday,
    isFuture,
    isPastLocked,
    isPreStart,
    canEdit,
    blocks,
    completion,
    type,
    doneLookup,
    focus,
    mode,
    missed,
    missedIds,
    softRemaining,
    override,
    pct,
    atRisk,
  };
}

/**
 * Patch only the Today nudge region (backup/install tip) in place. Returns true if applied.
 */
export function patchTodayNudge(root, state, ui, opts = {}) {
  if (!root || ui.tab !== "today" || (ui.todayMode && ui.todayMode !== "track")) return false;
  if (ui.modal || ui.celebrate) return false;
  const screen = root.querySelector("[data-today-track]");
  if (!screen) return false;
  const nudge = screen.querySelector('[data-region="today-nudge"]');
  const nudgeHtml = renderTodayNudge(state, opts);
  if (nudge && nudgeHtml) nudge.outerHTML = nudgeHtml;
  else if (nudge && !nudgeHtml) nudge.remove();
  else if (!nudge && nudgeHtml) {
    const dayPanel = screen.querySelector('[data-region="day-panel"]');
    if (dayPanel) dayPanel.insertAdjacentHTML("afterend", nudgeHtml);
  }
  return true;
}

/**
 * Patch Today Track regions in place. Returns true if patch applied.
 */
export function patchTodayTrack(root, state, ui, opts = {}) {
  if (!root || ui.tab !== "today" || (ui.todayMode && ui.todayMode !== "track")) return false;
  if (ui.modal || ui.celebrate) return false;
  const screen = root.querySelector("[data-today-track]");
  if (!screen) return false;

  const ctx = buildTrackContext(state, ui, opts);
  const stats = screen.querySelector('[data-region="stats-rail"]');
  if (stats) stats.outerHTML = renderStatsRail(state, ctx.selectedDate);

  patchTodayNudge(root, state, ui, opts);

  const coach = screen.querySelector('[data-region="coach-banners"]');
  const coachHtml =
    ctx.isToday && !ctx.completion.complete ? renderCoachStrip(state, ctx.focus) : "";
  if (coach && coachHtml) coach.outerHTML = coachHtml;
  else if (coach && !coachHtml) coach.remove();
  else if (!coach && coachHtml) {
    const now = screen.querySelector('[data-region="now-card"]');
    if (now) now.insertAdjacentHTML("afterend", coachHtml);
  }

  const now = screen.querySelector('[data-region="now-card"]');
  if (now) {
    now.outerHTML = renderStatusBanner(state, ui, ctx);
  }

  const dayPanel = screen.querySelector('[data-region="day-panel"]');
  if (dayPanel) dayPanel.outerHTML = renderDayPanel(state, ui, ctx);

  const rail = screen.querySelector('[data-region="day-rail"]');
  if (rail) rail.style.width = `${ctx.pct}%`;

  return true;
}

export function renderToday(state, ui, opts = {}) {
  const todayMode = ui.todayMode || "track";
  const prog = challengeProgress(state.challenge);
  const dayNum = prog.dayNumber;
  const length = prog.lengthDays;

  if (todayMode === "edit") {
    const isSample = state.preset === "marco";
    return `
      <section class="screen">
        <header class="page-header">
          <div class="flex items-start justify-between gap-3">
            <div class="min-w-0">
              <p class="eyebrow">${isSample ? `${copy.today.editTitle} · Sample` : copy.today.editTitle}</p>
              <h1 class="display">Today</h1>
              <p class="mt-2 text-sm" style="color:var(--header-soft)">${copy.today.editSubtitle(dayNum, length)}</p>
            </div>
            ${editToggleBtn(todayMode)}
          </div>
        </header>
        ${renderFlash(ui.flash)}
        ${renderPlan(state, ui, { embedded: true })}
      </section>
    `;
  }

  const ctx = buildTrackContext(state, ui, opts);
  const displayName = String(state.settings?.displayName || "").trim();
  const isSample = state.preset === "marco";
  const showCoachStrip =
    ctx.isToday && !ctx.completion.complete && renderCoachStrip(state, ctx.focus);

  return `
    <section class="screen" data-today-track>
      <header class="page-header">
        <div class="flex items-start justify-between gap-3">
          <div class="min-w-0">
            <p class="eyebrow">${isSample ? "Today · Sample" : copy.today.eyebrow}</p>
            <h1 class="display">Today</h1>
            <p class="mt-1 text-sm" style="color:var(--header-soft)">${escapeHtml(copy.today.headline(displayName))}</p>
            ${isSample ? `<p class="mt-1 help-text">Sample day with example data. Create your own blank track in Profile.</p>` : ""}
          </div>
          <div class="flex shrink-0 items-center gap-1">
            ${
              (() => {
                const sealedBefore = Object.keys(state.completions || {}).some((key) => {
                  const c = completionForDate(state, key);
                  return c.complete;
                });
                const showTour = !state.settings?.tourCompleted && !sealedBefore;
                return showTour
                  ? `<button type="button" class="btn shrink-0 !min-h-11 !px-3 !text-xs" data-action="open-tips" data-track="today">${copy.today.quickTour}</button>`
                  : "";
              })()
            }
            ${editToggleBtn(todayMode)}
          </div>
        </div>
      </header>

      ${renderStatsRail(state, ctx.selectedDate)}
      ${renderFlash(ui.flash)}

      ${renderStatusBanner(state, ui, ctx)}
      ${showCoachStrip || ""}
      ${renderDayPanel(state, ui, ctx)}

      ${renderTodayNudge(state, opts)}
    </section>
  `;
}
