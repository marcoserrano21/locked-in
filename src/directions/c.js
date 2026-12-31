import { escapeHtml, icon } from "../ui/dom.js";
import { DAYLIGHT_CAMP_HERO_SRC } from "./daylight-camp-hero-data.js";
import { visibleTabs } from "../ui/Nav.js";
import { renderFlash } from "../ui/Install.js";
import { renderDateField } from "../ui/DatePicker.js";
import { addDays, dateKey, formatDisplayDate, parseDateKey, todayKey } from "../dates.js";
import { completionForDate, computeStreak, countSealedDays } from "../streaks.js";
import { challengeDayNumber, challengeProgress } from "../challenge.js";
import { DAY_NAMES, dayType, defaultBuildDays } from "../schedule.js";
import { resolveBlocksForDate, sortBlocksChronological } from "../work.js";
import { formatBackupDate } from "../backup.js";
import { formatTimeShort } from "../ui/plan/ScheduleTimeline.js";
import {
  buildDirectionTodayCtx,
  buildDirectionProofCtx,
  buildTomorrowSummary,
  formatRunLabel,
  renderCoachStrip,
  renderDay30ReviewModule,
  renderDirectionEditView,
} from "./shared.js";

/**
 * Direction C: Daylight Camp
 * DIA Studio kinetic numerals/stamp + Kinfolk magazine issue & contents/archive
 * + Bureau Borsche deadpan index. Daylight-first warm bone + forest ink + sparing red-orange seal.
 */

export function renderEntry(_ui, _state, _locationLike) {
  return `
    <section class="dir-c-entry" data-region="stranger-entry">
      <div class="dir-c-entry-banner">
        <span class="dir-c-banner-word">Locked-In</span>
        <span class="dir-c-banner-tag">Training camp</span>
      </div>

      <figure class="dir-c-hero-plate">
        <img class="dir-c-hero-img" src="${DAYLIGHT_CAMP_HERO_SRC}" alt="Morning light over a forest training camp: a bench with a notebook and towel beside a gravel path, a runner stretching by the track." width="1600" height="1067" fetchpriority="high" />
        <span class="dir-c-hero-num dir-tabular" aria-hidden="true">01</span>
        <span class="dir-c-stamp dir-c-hero-stamp" aria-hidden="true">SEALED</span>
        <figcaption class="dir-c-hero-caption dir-tabular">Issue 01 · Build &amp; rest archive · Daylight camp</figcaption>
      </figure>

      <div class="dir-c-entry-grid">
        <div class="dir-c-entry-lead">
          <h1 class="dir-c-entry-title">One next block. Check it. Seal the day.</h1>
          <p class="dir-c-entry-copy">One card: what is next, its cue, one Check button.</p>

          <div class="dir-c-entry-actions">
            <button type="button" class="btn btn-primary w-full dir-c-cta-main" data-action="welcome-demo">See a sample day</button>
            <button type="button" class="btn w-full dir-c-cta-alt" data-action="welcome-start-setup">Set up my track</button>
            <button type="button" class="btn w-full dir-c-cta-alt" data-action="welcome-just-start">Start with starter blocks</button>
          </div>
          <p class="dir-c-entry-trust">No account. Stays on this device. Nothing leaves your browser.</p>
          <div class="dir-c-entry-meta">
            <button type="button" class="dir-c-text-link" data-action="open-privacy">Privacy &amp; data</button>
          </div>
        </div>

        <aside class="dir-c-entry-contents" aria-label="How the camp board works">
          <p class="dir-c-eyebrow dir-c-contents-label">Contents · Example</p>
          <ol class="dir-c-entry-index">
            <li class="dir-c-entry-index-row">
              <span class="dir-c-eyebrow dir-tabular">01</span>
              <div>
                <p class="dir-c-signal-label"><span class="dir-c-signal-dot" aria-hidden="true"></span>CUE LINE</p>
                <h2>IF after coffee → THEN Deep work</h2>
                <p>The trigger is printed on the block.</p>
              </div>
            </li>
            <li class="dir-c-entry-index-row">
              <span class="dir-c-eyebrow dir-tabular">02</span>
              <div>
                <p class="dir-c-eyebrow">Carry</p>
                <h2>Carried, not lost</h2>
                <p>Open blocks carry forward. No reset, no debt.</p>
              </div>
            </li>
            <li class="dir-c-entry-index-row">
              <span class="dir-c-eyebrow dir-tabular">03</span>
              <div>
                <p class="dir-c-eyebrow">Rest seal</p>
                <h2>Rest counts</h2>
                <p>A finished rest day seals as proof.</p>
              </div>
            </li>
          </ol>
        </aside>
      </div>
    </section>`;
}

export function renderNav(activeTab, state) {
  const tabs = visibleTabs(state);
  const isSample = state?.preset === "marco";
  const displayName = String(state?.settings?.displayName || "").trim();

  return `
    <header class="dir-c-banner">
      <div class="dir-c-banner-inner">
        <div class="dir-c-banner-left">
          <span class="dir-c-brand-word">Locked-In</span>
          <span class="dir-c-brand-meta">${escapeHtml(isSample ? "Training camp" : displayName || "Training camp")}</span>
        </div>
        <nav class="nav-shell dir-c-nav" aria-label="Primary">
          <div class="dir-c-nav-list">
            ${tabs
              .map((t) => {
                const isActive = activeTab === t.id;
                return `
              <button type="button" class="dir-c-nav-item ${isActive ? "is-active" : ""}" data-action="set-tab" data-tab="${escapeHtml(t.id)}"${isActive ? ' aria-current="page"' : ""}>
                <span class="dir-c-nav-icon" aria-hidden="true">${icon(t.icon, "h-[18px] w-[18px]")}</span>
                <span class="dir-c-nav-label">${escapeHtml(t.label)}</span>
              </button>`;
              })
              .join("")}
          </div>
        </nav>
      </div>
    </header>`;
}

export function renderToday(state, ui = {}, opts = {}) {
  if ((ui.todayMode || "track") === "edit") {
    return renderDirectionEditView(state, ui, "Daylight Camp");
  }

  const ctx = buildDirectionTodayCtx(state, ui, opts);
  const dayStatus = ctx.overrideText
    ? ctx.overrideText
    : ctx.completion.complete
      ? `${ctx.isRestDay ? "Rest day" : "Build day"} · Sealed`
      : ctx.canEdit && ctx.left > 0
        ? `${ctx.isRestDay ? "Rest day" : "Build day"} · ${ctx.left} to seal`
        : ctx.isRestDay
          ? "Rest day"
          : "Build day";
  const issueNum = ctx.progress.dayNumber
    ? String(ctx.progress.dayNumber).padStart(2, "0")
    : ctx.selectedDate.slice(8, 10);

  const dayStrip = ctx.weekDays
    .map(
      (d) => `
        <button type="button" class="dir-c-strip-day ${d.active ? "is-active" : ""} ${d.sealed ? "is-sealed" : ""}" data-action="select-date" data-date="${escapeHtml(d.key)}" data-day="${d.dow}" aria-pressed="${d.active}" aria-label="${escapeHtml(d.dayFull)} ${escapeHtml(d.dateNum)}${d.sealed ? ", sealed" : ""}${d.isToday ? ", today" : ""}">
          <span class="dir-c-strip-weekday">${escapeHtml(d.dayShort)}</span>
          <span class="dir-c-strip-num dir-tabular">${escapeHtml(d.dayOfMonth)}</span>
          <span class="dir-c-strip-state">${d.sealed ? "Sealed" : d.isToday ? "Today" : d.isRest ? "Rest" : "Build"}</span>
        </button>`
    )
    .join("");

  const stageHtml = ctx.isFuture
    ? `
      <section class="dir-c-stage dir-c-stage-muted" aria-label="Preview day">
        <p class="dir-c-eyebrow">Preview</p>
        <h2 class="dir-c-stage-title">${escapeHtml(ctx.selectedDayFull)} ${escapeHtml(ctx.selectedDateLabel)}</h2>
        <p class="dir-c-stage-cue">Checks unlock that day.</p>
      </section>`
    : ctx.isPreStart
      ? `
      <section class="dir-c-stage dir-c-stage-muted" aria-label="Before track">
        <p class="dir-c-eyebrow">Not started</p>
        <h2 class="dir-c-stage-title">Starts ${escapeHtml(formatDisplayDate(state.challenge?.startDate || ctx.selectedDate))}</h2>
        <p class="dir-c-stage-cue">View only until then.</p>
      </section>`
      : ctx.completion.complete && (ctx.isToday || ctx.canEdit)
        ? `
      <section class="dir-c-stage dir-c-stage-sealed" aria-label="Day sealed">
        <div class="dir-c-stage-top">
          <span class="dir-c-stamp">SEALED</span>
          <span class="dir-c-eyebrow">${ctx.isRestDay ? "Rest" : "Build"}</span>
        </div>
        <h2 class="dir-c-stage-title">${ctx.completion.doneCore}/${ctx.completion.coreCount} core</h2>
        <p class="dir-c-stage-cue">${
          ctx.tomorrowSummary.firstCue
            ? `Tomorrow: ${escapeHtml(ctx.tomorrowSummary.firstCue)}`
            : `Tomorrow: ${escapeHtml(ctx.tomorrowSummary.modeLabel)}`
        }</p>
        <p class="dir-check-helper">Uncheck a core block to reopen.</p>
        <button type="button" class="btn btn-primary w-full dir-c-check-btn" data-action="share-progress" data-scope="day">Share today's proof</button>
      </section>`
        : ctx.focus && ctx.canEdit
          ? `
      <section class="dir-c-stage" aria-label="Next block">
        <div class="dir-c-stage-top">
          <span class="dir-c-signal-label"><span class="dir-c-signal-dot" aria-hidden="true"></span>${ctx.mode === "catchup" ? "CARRIED" : "NEXT"}</span>
          <span class="dir-c-eyebrow dir-tabular">${escapeHtml(ctx.focus.num)}</span>
        </div>
        <h2 class="dir-c-stage-title">${escapeHtml(ctx.focus.label)}</h2>
        <p class="dir-c-stage-cue">${escapeHtml(ctx.focus.cueLine)}</p>
        <button type="button" class="btn btn-primary w-full dir-c-check-btn" data-action="toggle-block" data-id="${escapeHtml(ctx.focus.id)}" data-date="${escapeHtml(ctx.selectedDate)}" data-source="header" data-morph-check data-will-seal="${ctx.isLastCore}">
          ${escapeHtml(ctx.primaryCheckLabel)}
        </button>
        <p class="dir-check-helper dir-toast-slot" data-toast-slot data-default="${escapeHtml(ctx.primaryCheckHelper || "")}" role="status" aria-live="polite">${escapeHtml(ui.toast && !ui.toast.action ? ui.toast.message : ctx.primaryCheckHelper || "")}</p>
      </section>`
          : !ctx.blocks.length
            ? `
      <section class="dir-c-stage dir-c-stage-muted" aria-label="Empty day">
        <h2 class="dir-c-stage-title">No blocks today</h2>
        <p class="dir-c-stage-cue">Add core blocks in Edit.</p>
        <button type="button" class="btn btn-primary w-full dir-c-check-btn" data-action="today-mode" data-mode="edit">Open Edit</button>
      </section>`
            : `
      <section class="dir-c-stage dir-c-stage-muted" aria-label="Past day">
        <p class="dir-c-eyebrow">Past day · View only</p>
        <h2 class="dir-c-stage-title">${ctx.completion.doneCore}/${ctx.completion.coreCount} core</h2>
        <p class="dir-c-stage-cue">Sealed days stay in Proof.</p>
      </section>`;

  const carryNote =
    ctx.isToday && !ctx.completion.complete && ctx.missed.length > 0
      ? `<p class="dir-c-carry-note" role="status">${ctx.missed.length} carried from earlier. Check when done, or leave carried. No debt.</p>`
      : "";

  const contentsRows = ctx.blocks
    .map((b) => {
      const stateCls = b.done
        ? "is-done"
        : b.isFocus
          ? "is-focus"
          : b.isCarried
            ? "is-carried"
            : "";
      const tag = b.soft
        ? '<span class="dir-c-row-tag">Optional</span>'
        : b.isCarried
          ? '<span class="dir-c-row-tag is-carry">Carried</span>'
          : "";
      return `
        <li class="dir-c-contents-item">
          <button type="button" class="dir-c-contents-btn ${stateCls}" data-action="toggle-block" data-id="${escapeHtml(b.id)}" data-date="${escapeHtml(ctx.selectedDate)}" aria-pressed="${b.done}"${ctx.canEdit ? "" : ' aria-disabled="true"'}>
            <span class="dir-c-contents-num dir-tabular">${escapeHtml(b.num)}</span>
            <span class="dir-c-contents-body">
              <span class="dir-c-block-label">${escapeHtml(b.label)}</span>
              <span class="dir-c-contents-meta">
                <span class="dir-c-contents-time dir-tabular">${escapeHtml(b.timeShort || "Anytime")}</span>
                ${tag}
              </span>
            </span>
            <span class="dir-c-check-circle ${b.done ? "is-done" : ""}" aria-hidden="true">${b.done ? icon("check", "h-4 w-4") : ""}</span>
          </button>
        </li>`;
    })
    .join("");

  return `
    <section class="screen dir-c-screen" data-dir-screen="c-today">
      <header class="dir-c-issue-head">
        <div class="dir-c-colophon dir-tabular">
          <span>${escapeHtml(ctx.selectedDayFull)} · ${escapeHtml(ctx.selectedDateLabel)}</span>
          <span>${escapeHtml(dayStatus)}</span>
        </div>
        <div class="dir-c-issue-row">
          <div class="dir-c-issue-title-group" aria-label="${escapeHtml(ctx.progress.dayNumber ? `Day ${ctx.progress.dayNumber} of ${ctx.progress.lengthDays}` : ctx.runLabel)}">
            <span class="dir-c-issue-num dir-tabular" aria-hidden="true">${escapeHtml(issueNum)}</span>
            <div class="dir-c-issue-meta min-w-0">
              <p class="dir-c-eyebrow dir-tabular">${escapeHtml(ctx.progress.dayNumber ? `Of ${ctx.progress.lengthDays} days` : ctx.runLabel)}</p>
              <h1 class="dir-c-page-title">Today</h1>
              ${ctx.isSample ? `<p class="dir-c-sample-note">Sample data. Start your own track in Profile.</p>` : ""}
            </div>
          </div>
          <div class="dir-c-head-actions">
            ${ctx.showTour ? `<button type="button" class="btn !min-h-11 !px-3 !text-xs" data-action="open-tips" data-track="today">Quick tour</button>` : ""}
            <button type="button" class="icon-btn shrink-0" data-action="today-mode" data-mode="edit" aria-label="Edit schedule">${icon("edit", "h-5 w-5")}</button>
          </div>
        </div>
      </header>

      ${renderFlash(ui.flash)}
      <p class="sr-only" data-direction-live aria-live="polite">${escapeHtml(ctx.liveAnnouncement)}</p>

      <div class="dir-c-spread">
        <div class="dir-c-spread-main">
          ${stageHtml}
          ${carryNote}
          ${ctx.coachHint ? renderCoachStrip(ctx.coachHint) : ""}

          <section class="dir-c-strip-wrap" aria-label="This week">
            <div class="dir-c-strip" role="group" aria-label="Week days">${dayStrip}</div>
            <div class="dir-c-date-jump">
              ${renderDateField({
                id: "today-date",
                name: "todayDate",
                value: ctx.selectedDate,
                action: "select-today-date",
                label: "Date",
              })}
            </div>
          </section>
        </div>

        <aside class="dir-c-contents" aria-label="${escapeHtml(ctx.selectedDayFull)} blocks">
          <div class="dir-c-list-head">
            <p class="dir-c-eyebrow mb-0">${ctx.isToday ? "All blocks" : escapeHtml(ctx.selectedDateLabel)}</p>
          </div>
          ${
            ctx.lockNote && !ctx.isFuture && !ctx.isPreStart
              ? `<p class="help-text dir-c-lock-note">${escapeHtml(ctx.lockNote)}</p>`
              : ""
          }
          ${
            ctx.blocks.length
              ? `<ol class="dir-c-contents-list">${contentsRows}</ol>`
              : `<p class="dir-c-contents-empty">No blocks on this date.</p>`
          }
        </aside>
      </div>

      ${ctx.nudgeHtml}
    </section>`;
}

export function renderProof(state, ui = {}) {
  const ctx = buildDirectionProofCtx(state, ui);
  const archiveRows = ctx.recentDays
    .map(
      (d, idx) => `
        <li class="dir-c-archive-row is-${d.statusKey}">
          <span class="dir-c-archive-idx dir-tabular">${String(idx + 1).padStart(2, "0")}</span>
          <span class="dir-c-archive-main">
            <span class="dir-c-archive-date dir-tabular">${escapeHtml(d.displayDate)}</span>
            <span class="dir-c-archive-cat">${escapeHtml(d.dayShort)} · ${escapeHtml(d.modeLabel)}</span>
          </span>
          <span class="dir-c-archive-dek dir-tabular">${d.doneCore}/${d.coreCount} core</span>
          <span class="dir-c-archive-stamp">${escapeHtml(d.statusTag.toUpperCase())}</span>
        </li>`
    )
    .join("");

  const dotGrid = [...ctx.recentDays].reverse().map((d) => `<span class="dir-c-proof-dot is-${d.statusKey}" title="${escapeHtml(d.displayDate)}: ${escapeHtml(d.statusTag)}" aria-hidden="true"></span>`).join("");
  const shareCtaLabel =
    ctx.shareScope === "month"
      ? `Share last ${ctx.heatCount} days' proof`
      : "Share this week's proof";

  return `
    <section class="screen dir-c-screen" data-dir-screen="c-proof">
      <header class="dir-c-issue-head">
        <div class="dir-c-colophon">
          <span>Camp record</span>
          <span class="dir-tabular">${escapeHtml(ctx.runLabel)}</span>
        </div>
        <div class="dir-c-issue-row">
          <div class="min-w-0">
            <h1 class="dir-c-page-title">Proof</h1>
            <p class="dir-c-sub">Sealed days stay. Rest days seal too.</p>
            ${ctx.isSample ? `<p class="dir-c-sample-note">Sample data. Start your own track in Profile.</p>` : ""}
          </div>
        </div>
      </header>

      ${ctx.sealedTotal === 0 ? `
      <section class="dir-c-proof-empty" aria-label="No sealed days yet">
        <p class="dir-c-proof-empty-title">No sealed days yet.</p>
        <p class="dir-c-proof-empty-copy">Check today's first block and this page starts filling in.</p>
        <button type="button" class="btn btn-primary dir-c-check-btn" data-action="set-tab" data-tab="today">Go to today's first block</button>
      </section>` : ""}

      <section class="dir-c-archive-section" aria-label="Archive of last 14 days">
        <div class="dir-c-list-head">
          <p class="dir-c-eyebrow mb-0">Last 14 days</p>
          <span class="dir-c-eyebrow dir-tabular mb-0">Sealed ${ctx.sealedTotal} · Streak ${ctx.streak}</span>
        </div>
        <div class="dir-c-proof-dots" role="img" aria-label="Last 14 days: ${ctx.sealedTotal} sealed days total. Dots run oldest to newest; see list below for each day.">${dotGrid}</div>
        <p class="dir-c-proof-legend"><span><i class="dir-c-proof-dot is-sealed"></i>Sealed</span><span><i class="dir-c-proof-dot is-rest-sealed"></i>Rest sealed</span><span><i class="dir-c-proof-dot is-carried"></i>Carried</span><span><i class="dir-c-proof-dot is-open"></i>Open</span></p>
        <ol class="dir-c-archive-list">${archiveRows}</ol>
      </section>

      <section class="dir-c-summary-index-wrap" aria-label="Camp totals">
        <dl class="dir-c-summary-index dir-tabular">
          <div class="dir-c-summary-row"><dt>Sealed days</dt><dd class="is-accent">${ctx.sealedTotal}</dd></div>
          <div class="dir-c-summary-row"><dt>Streak</dt><dd>${ctx.streak} · longest ${ctx.longest}</dd></div>
          <div class="dir-c-summary-row"><dt>Workouts this week</dt><dd>${ctx.weekWorkouts}</dd></div>
          <div class="dir-c-summary-row"><dt>Build core checked, last 7 days</dt><dd>${escapeHtml(ctx.buildPctLabel)} <span class="dir-c-summary-note">(${ctx.split.buildDone}/${ctx.split.buildTotal} core blocks)</span></dd></div>
          <div class="dir-c-summary-row"><dt>Rest core checked, last 7 days</dt><dd>${escapeHtml(ctx.maintainPctLabel)} <span class="dir-c-summary-note">(${ctx.split.maintainDone}/${ctx.split.maintainTotal} core blocks)</span></dd></div>
        </dl>
      </section>

      ${renderDay30ReviewModule(ctx)}

      <section class="dir-c-share-card">
        <p class="dir-c-eyebrow mb-2">Share proof card</p>
        <div class="segment mb-3" role="tablist" aria-label="Share range">
          <button type="button" class="segment-btn ${ctx.shareScope === "week" ? "is-active accent" : ""}" data-action="proof-share-scope" data-scope="week" role="tab" aria-selected="${ctx.shareScope === "week"}" tabindex="${ctx.shareScope === "week" ? "0" : "-1"}">This week</button>
          <button type="button" class="segment-btn ${ctx.shareScope === "month" ? "is-active accent" : ""}" data-action="proof-share-scope" data-scope="month" role="tab" aria-selected="${ctx.shareScope === "month"}" tabindex="${ctx.shareScope === "month" ? "0" : "-1"}">Last ${ctx.heatCount} days</button>
        </div>
        <button type="button" class="btn ${ctx.sealedTotal === 0 ? "" : "btn-primary "}w-full dir-c-check-btn" data-action="share-progress" data-scope="${ctx.shareScope}">${escapeHtml(shareCtaLabel)}</button>
      </section>
    </section>`;
}

export function renderCelebrate(payload, state) {
  const whenKey = payload?.date || "";
  const streak = state ? computeStreak(state) : 0;
  const sealedTotal = state ? countSealedDays(state) : 0;
  const dayNum = state?.challenge ? challengeDayNumber(state.challenge) : 0;
  const length = state?.challenge?.lengthDays || 30;
  const tomorrow = whenKey && state ? buildTomorrowSummary(state, whenKey) : null;

  return `
    <div class="celebrate dir-c-celebrate" role="dialog" aria-modal="true" aria-labelledby="modal-title-celebrate-c">
      <div class="dir-c-celebrate-card">
        <div class="modal-head">
          <h2 id="modal-title-celebrate-c" class="dir-c-stamp">SEALED</h2>
        </div>
        <div class="modal-body modal-scroll-inner scroll-touch mt-3">
          <p class="dir-c-celebrate-meta dir-tabular">
            ${payload?.doneCore || 0}/${payload?.coreCount || 0} core · Day ${dayNum}/${length}<br/>
            ${sealedTotal} sealed · Streak ${streak}
          </p>
          <p class="dir-c-celebrate-cue">${
            tomorrow?.firstCue
              ? `Tomorrow: ${escapeHtml(tomorrow.firstCue)}`
              : "Saved to Proof. See you tomorrow."
          }</p>
          <p class="dir-check-helper">Uncheck a core block to reopen today.</p>
        </div>
        <div class="modal-footer dir-c-celebrate-actions">
          <button type="button" class="btn btn-primary w-full gap-2 dir-c-check-btn" data-action="share-progress" data-scope="sealed">${icon("proof", "h-5 w-5")} Share today's proof</button>
          <button type="button" class="btn w-full" data-action="dismiss-celebrate">Done</button>
        </div>
      </div>
    </div>`;
}

export function renderDaylightRail(state, ui = {}) {
  if (!state) return "";
  const realToday = todayKey();
  const dateLabel = formatDisplayDate(realToday);
  const progress = challengeProgress(state.challenge);
  const runLabel = formatRunLabel(progress);
  const streak = computeStreak(state);
  const completion = completionForDate(state, realToday);
  const buildDays = Array.isArray(state.settings?.buildDays)
    ? state.settings.buildDays
    : defaultBuildDays();
  const buildLabels = DAY_NAMES.filter((_, idx) => buildDays.includes(idx));
  const restLabels = DAY_NAMES.filter((_, idx) => !buildDays.includes(idx));
  const tomorrow = dateKey(addDays(parseDateKey(realToday), 1));
  const tomDow = parseDateKey(tomorrow).getDay();
  const tomMode = dayType(tomDow, state) === "foundation" ? "Build" : "Rest";
  const tomFirst = sortBlocksChronological(resolveBlocksForDate(state, tomorrow))[0] || null;
  const tomFirstLabel = tomFirst?.time ? formatTimeShort(tomFirst.time) : "no blocks";
  const lastBackup = formatBackupDate(state.settings?.lastBackupAt);

  return `
    <div class="dir-c-rail-contents">
      <header class="dir-c-rail-head">
        <p class="dir-c-eyebrow">Contents · Track</p>
        ${ui.tab === "today" ? "" : `<p class="dir-c-rail-issue dir-tabular">${escapeHtml(runLabel)}</p>
        <p class="dir-c-rail-date dir-tabular">${escapeHtml(dateLabel)}</p>`}
      </header>
      <dl class="dir-c-rail-index dir-tabular">
        <div class="dir-c-rail-row">
          <dt>Streak</dt>
          <dd>${streak}</dd>
        </div>
        <div class="dir-c-rail-row">
          <dt>Core today</dt>
          <dd>${completion.complete ? "Sealed" : `${completion.doneCore}/${completion.coreCount}`}</dd>
        </div>
        <div class="dir-c-rail-row">
          <dt>Build</dt>
          <dd>${escapeHtml(buildLabels.length ? buildLabels.join(", ") : "None")}</dd>
        </div>
        <div class="dir-c-rail-row">
          <dt>Rest</dt>
          <dd>${escapeHtml(restLabels.length ? restLabels.join(", ") : "None")}</dd>
        </div>
        <div class="dir-c-rail-row">
          <dt>Tomorrow</dt>
          <dd>${escapeHtml(DAY_NAMES[tomDow])} · ${escapeHtml(tomMode)} · ${escapeHtml(tomFirstLabel)}</dd>
        </div>
      </dl>
      <footer class="dir-c-rail-foot">
        <p class="dir-c-eyebrow">On this device</p>
        <p class="dir-c-rail-note">No account. Data stays here.</p>
        <p class="dir-c-rail-note dir-tabular">Last backup: ${escapeHtml(lastBackup)}</p>
        <p class="dir-c-rail-note">Backups live in Profile → Privacy & data.</p>
      </footer>
    </div>`;
}
