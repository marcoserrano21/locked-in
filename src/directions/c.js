import { escapeHtml, icon } from "../ui/dom.js";
import { visibleTabs } from "../ui/Nav.js";
import { renderFlash } from "../ui/Install.js";
import { renderDateField } from "../ui/DatePicker.js";
import { formatDisplayDate } from "../dates.js";
import { computeStreak, countSealedDays } from "../streaks.js";
import { challengeDayNumber } from "../challenge.js";
import {
  buildDirectionTodayCtx,
  buildDirectionProofCtx,
  buildTomorrowSummary,
  renderCoachStrip,
  renderDay30ReviewModule,
  renderDirectionEditView,
  renderEntrySkeleton,
} from "./shared.js";

/**
 * Direction C: Daylight Camp
 * Warm bone daylight-first + deep forest + signal red-orange sparingly.
 * Bricolage Grotesque poster display + Source Sans 3.
 * Top camp banner + bottom nav (mobile), horizontal day strip Today,
 * Proof as poster wall of sealed days. Includes forest night dark variant.
 */

export function renderEntry() {
  return `
    <section class="dir-c-entry" data-region="stranger-entry">
      <div class="dir-c-entry-banner">
        <span class="dir-c-banner-word">Locked-In</span>
        <span class="dir-c-banner-tag">Training camp · Daylight board</span>
      </div>

      <div class="dir-c-entry-grid">
        <div class="dir-c-entry-lead">
          <p class="dir-c-eyebrow">One next block · Proof on the wall</p>
          <h1 class="dir-c-entry-title">One next block. Check it. Seal the day.</h1>
          <p class="dir-c-entry-copy">
            Built for open daylight. One big card tells you what comes next, prints the cue line, and gives you a single honest Check button.
          </p>

          <div class="dir-c-entry-actions">
            <button type="button" class="btn btn-primary w-full dir-c-cta-main" data-action="welcome-demo">See a sample day</button>
            <button type="button" class="btn w-full dir-c-cta-alt" data-action="welcome-start-setup">Start my day</button>
            <button type="button" class="btn w-full dir-c-cta-alt" data-action="welcome-just-start">Just start me</button>
          </div>
          <p class="dir-c-entry-trust">No account. Local-first on this device. Sample day is clearly labeled.</p>
          <div class="dir-c-entry-meta">
            <button type="button" class="dir-c-text-link" data-action="open-privacy">Privacy &amp; data</button>
          </div>
        </div>

        <aside class="dir-c-entry-poster" aria-label="How the camp board works">
          <div class="dir-c-poster-card">
            <span class="dir-c-signal-label"><span class="dir-c-signal-dot" aria-hidden="true"></span>CUE LINE</span>
            <h2>IF after coffee → THEN Deep work</h2>
            <p>Every block carries its trigger so you know when to start without thinking.</p>
          </div>
          <div class="dir-c-poster-row">
            <div class="dir-c-poster-mini">
              <span class="dir-c-eyebrow">Carry</span>
              <h2>Missed never resets</h2>
              <p>Carry open blocks forward with zero shame and zero debt.</p>
            </div>
            <div class="dir-c-poster-mini">
              <span class="dir-c-eyebrow">Rest seal</span>
              <h2>Rest days seal</h2>
              <p>Recovery counts as first-class proof on your wall.</p>
            </div>
          </div>
          ${renderEntrySkeleton("c")}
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
          <span class="dir-c-brand-meta">${escapeHtml(isSample ? "Sample track" : displayName || "Training camp")}</span>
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
  const badgeText = ctx.isRestDay
    ? ctx.overrideText || "Rest day · seals today"
    : ctx.overrideText || "Build day";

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
        <p class="dir-c-eyebrow">Preview · ${escapeHtml(ctx.selectedDateLabel)}</p>
        <h2 class="dir-c-stage-title">${escapeHtml(ctx.selectedDayFull)}</h2>
        <p class="dir-c-stage-cue">Lookahead only. Checks unlock on ${escapeHtml(ctx.selectedDateLabel)}.</p>
      </section>`
    : ctx.isPreStart
      ? `
      <section class="dir-c-stage dir-c-stage-muted" aria-label="Before track">
        <p class="dir-c-eyebrow">Before your track</p>
        <h2 class="dir-c-stage-title">Camp starts soon</h2>
        <p class="dir-c-stage-cue">${escapeHtml(ctx.lockNote)}</p>
      </section>`
      : ctx.completion.complete && ctx.isToday
        ? `
      <section class="dir-c-stage dir-c-stage-sealed" aria-label="Day sealed">
        <div class="dir-c-stage-top">
          <span class="dir-c-stamp">SEALED</span>
          <span class="dir-c-eyebrow">${ctx.isRestDay ? "Rest day proof" : "Core complete"}</span>
        </div>
        <h2 class="dir-c-stage-title">${ctx.completion.doneCore}/${ctx.completion.coreCount} blocks on the wall</h2>
        <p class="dir-c-stage-cue">${
          ctx.tomorrowSummary.firstCue
            ? `Tomorrow (${escapeHtml(ctx.tomorrowSummary.dayShort)}): ${escapeHtml(ctx.tomorrowSummary.firstCue)}`
            : `Tomorrow (${escapeHtml(ctx.tomorrowSummary.dayShort)}): ${escapeHtml(ctx.tomorrowSummary.modeLabel)}`
        }</p>
        <button type="button" class="btn btn-primary w-full dir-c-check-btn" data-action="share-progress" data-scope="day">Share proof</button>
      </section>`
        : ctx.focus && ctx.canEdit
          ? `
      <section class="dir-c-stage" aria-label="Next block">
        <div class="dir-c-stage-top">
          <span class="dir-c-signal-label"><span class="dir-c-signal-dot" aria-hidden="true"></span>${ctx.mode === "catchup" ? "CARRIED BLOCK" : "NEXT BLOCK"}</span>
          <span class="dir-c-eyebrow dir-tabular">${escapeHtml(ctx.focus.timeShort || "Open")}</span>
        </div>
        <h2 class="dir-c-stage-title">${escapeHtml(ctx.focus.label)}</h2>
        <p class="dir-c-stage-cue">${escapeHtml(ctx.focus.cueLine)}</p>
        <button type="button" class="btn btn-primary w-full dir-c-check-btn" data-action="toggle-block" data-id="${escapeHtml(ctx.focus.id)}" data-date="${escapeHtml(ctx.selectedDate)}" data-source="header">
          ${ctx.mode === "catchup" ? "Check carried block" : "Check"}
        </button>
      </section>`
          : !ctx.blocks.length
            ? `
      <section class="dir-c-stage dir-c-stage-muted" aria-label="Empty day">
        <p class="dir-c-eyebrow">Open camp day</p>
        <h2 class="dir-c-stage-title">No blocks yet</h2>
        <p class="dir-c-stage-cue">Open Edit to add your core blocks for today.</p>
        <button type="button" class="btn btn-primary w-full dir-c-check-btn" data-action="today-mode" data-mode="edit">Open Edit</button>
      </section>`
            : `
      <section class="dir-c-stage dir-c-stage-muted" aria-label="Past day">
        <p class="dir-c-eyebrow">Past day · View only</p>
        <h2 class="dir-c-stage-title">${ctx.completion.doneCore}/${ctx.completion.coreCount} core logged</h2>
        <p class="dir-c-stage-cue">Sealed proof stays on the wall.</p>
      </section>`;

  const carryNote =
    ctx.isToday && !ctx.completion.complete && ctx.missed.length > 0
      ? `<p class="dir-c-carry-note" role="status">${ctx.missed.length} block${ctx.missed.length === 1 ? "" : "s"} carried from earlier. Check when ready or carry forward. No debt.</p>`
      : "";

  const listHtml = ctx.blocks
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
          ? '<span class="dir-c-row-tag is-carry">Carry</span>'
          : "";
      return `
        <li class="dir-c-block-item">
          <button type="button" class="dir-c-block-btn ${stateCls}" data-action="toggle-block" data-id="${escapeHtml(b.id)}" data-date="${escapeHtml(ctx.selectedDate)}" aria-pressed="${b.done}"${ctx.canEdit ? "" : ' aria-disabled="true"'}>
            <span class="dir-c-check-circle ${b.done ? "is-done" : ""}" aria-hidden="true">${b.done ? icon("check", "h-4 w-4") : ""}</span>
            <span class="min-w-0 flex-1 text-left">
              <span class="dir-c-block-label">${escapeHtml(b.label)}</span>
              <span class="dir-c-block-time dir-tabular">${escapeHtml(b.timeShort || "Flexible time")}</span>
            </span>
            ${tag}
          </button>
        </li>`;
    })
    .join("");

  return `
    <section class="screen dir-c-screen" data-dir-screen="c-today">
      <header class="dir-c-masthead">
        <div class="min-w-0 flex-1">
          <p class="dir-c-eyebrow">${ctx.isSample ? "Training camp · Sample" : "Training camp"}</p>
          <h1 class="dir-c-page-title">Today</h1>
          <p class="dir-c-sub">${escapeHtml(ctx.selectedDayFull)} · ${escapeHtml(badgeText)} · <span class="dir-tabular">${escapeHtml(ctx.runLabel)} · ${ctx.sealedTotal} sealed</span></p>
          ${ctx.isSample ? `<p class="dir-c-sample-note">Sample day with example data. Create your own blank track in Profile.</p>` : ""}
        </div>
        <div class="dir-c-head-actions">
          ${ctx.showTour ? `<button type="button" class="btn !min-h-11 !px-3 !text-xs" data-action="open-tips" data-track="today">Quick tour</button>` : ""}
          <button type="button" class="icon-btn shrink-0" data-action="today-mode" data-mode="edit" aria-label="Edit schedule">${icon("edit", "h-5 w-5")}</button>
        </div>
      </header>

      ${renderFlash(ui.flash)}
      <p class="sr-only" data-direction-live aria-live="polite">${escapeHtml(ctx.liveAnnouncement)}</p>

      <section class="dir-c-strip-wrap" aria-label="Day strip">
        <div class="dir-c-strip" role="group" aria-label="This week">${dayStrip}</div>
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

      ${stageHtml}
      ${carryNote}
      ${ctx.coachHint ? renderCoachStrip(ctx.coachHint) : ""}

      ${
        ctx.lockNote && !ctx.isFuture && !ctx.isPreStart
          ? `<p class="help-text dir-c-lock-note">${escapeHtml(ctx.lockNote)}</p>`
          : ""
      }

      ${
        ctx.blocks.length
          ? `<section class="dir-c-list-section" aria-label="${escapeHtml(ctx.selectedDayFull)} blocks">
              <div class="dir-c-list-head">
                <p class="dir-c-eyebrow mb-0">${ctx.isToday ? "Today's blocks" : `${escapeHtml(ctx.selectedDateLabel)} blocks`}</p>
                <span class="dir-c-eyebrow dir-tabular mb-0">${ctx.completion.doneCore}/${ctx.completion.coreCount} core</span>
              </div>
              <ul class="dir-c-block-list">${listHtml}</ul>
            </section>`
          : ""
      }

      ${ctx.nudgeHtml}
    </section>`;
}

export function renderProof(state, ui = {}) {
  const ctx = buildDirectionProofCtx(state, ui);
  const wallTiles = ctx.recentDaysChrono
    .map(
      (d) => `
        <article class="dir-c-wall-tile is-${d.statusKey}">
          <div class="dir-c-wall-top">
            <span class="dir-c-wall-weekday">${escapeHtml(d.dayShort)}</span>
            <span class="dir-c-wall-stamp">${d.statusKey === "sealed" ? "SEALED" : d.statusKey === "rest-sealed" ? "REST" : d.statusKey === "carried" ? "CARRY" : d.statusKey === "prestart" ? "WAIT" : "OPEN"}</span>
          </div>
          <p class="dir-c-wall-num dir-tabular">${escapeHtml(d.dayNumLabel)}</p>
          <p class="dir-c-wall-core dir-tabular">${d.doneCore}/${d.coreCount} core</p>
        </article>`
    )
    .join("");

  return `
    <section class="screen dir-c-screen" data-dir-screen="c-proof">
      <header class="dir-c-masthead">
        <div class="min-w-0">
          <p class="dir-c-eyebrow">${ctx.isSample ? "Camp record · Sample" : "Camp record"}</p>
          <h1 class="dir-c-page-title">Proof</h1>
          <p class="dir-c-sub">Every sealed day stays on the wall. Rest days seal as proof.</p>
        </div>
      </header>

      <section class="dir-c-hero-count" aria-label="Camp totals">
        <div class="dir-c-hero-main">
          <p class="dir-c-eyebrow">Sealed days</p>
          <p class="dir-c-big-num dir-tabular">${ctx.sealedTotal}</p>
        </div>
        <div class="dir-c-hero-stats dir-tabular">
          <div>
            <p class="dir-c-eyebrow">Run</p>
            <p class="dir-c-stat-val">${ctx.streak}</p>
          </div>
          <div>
            <p class="dir-c-eyebrow">Workouts</p>
            <p class="dir-c-stat-val">${ctx.weekWorkouts}</p>
          </div>
          <div>
            <p class="dir-c-eyebrow">Build / Rest</p>
            <p class="dir-c-stat-val dir-c-stat-sm">${escapeHtml(ctx.buildPctLabel)} / ${escapeHtml(ctx.maintainPctLabel)}</p>
          </div>
        </div>
      </section>

      <section class="dir-c-wall-section" aria-label="Poster wall of last 14 days">
        <div class="dir-c-list-head">
          <p class="dir-c-eyebrow mb-0">Last 14 days · Poster wall</p>
          <span class="dir-c-eyebrow dir-tabular mb-0">${escapeHtml(ctx.runLabel)} · Longest ${ctx.longest}</span>
        </div>
        <div class="dir-c-wall">${wallTiles}</div>
      </section>

      ${renderDay30ReviewModule(ctx)}

      <section class="dir-c-share-card">
        <p class="dir-c-eyebrow mb-2">Share proof card</p>
        <div class="segment mb-3" role="tablist" aria-label="Share range">
          <button type="button" class="segment-btn ${ctx.shareScope === "week" ? "is-active accent" : ""}" data-action="proof-share-scope" data-scope="week" role="tab" aria-selected="${ctx.shareScope === "week"}" tabindex="${ctx.shareScope === "week" ? "0" : "-1"}">This week</button>
          <button type="button" class="segment-btn ${ctx.shareScope === "month" ? "is-active accent" : ""}" data-action="proof-share-scope" data-scope="month" role="tab" aria-selected="${ctx.shareScope === "month"}" tabindex="${ctx.shareScope === "month" ? "0" : "-1"}">Last ${ctx.heatCount} days</button>
        </div>
        <button type="button" class="btn btn-primary w-full dir-c-check-btn" data-action="share-progress" data-scope="${ctx.shareScope}">Share proof</button>
      </section>
    </section>`;
}

export function renderCelebrate(payload, state) {
  const whenKey = payload?.date || "";
  const when = whenKey ? formatDisplayDate(whenKey) : "today";
  const streak = state ? computeStreak(state) : 0;
  const sealedTotal = state ? countSealedDays(state) : 0;
  const dayNum = state?.challenge ? challengeDayNumber(state.challenge) : 0;
  const length = state?.challenge?.lengthDays || 30;
  const tomorrow = whenKey && state ? buildTomorrowSummary(state, whenKey) : null;

  return `
    <div class="celebrate dir-c-celebrate" role="dialog" aria-modal="true" aria-label="Day sealed">
      <div class="dir-c-celebrate-card">
        <span class="dir-c-stamp">SEALED</span>
        <h2 class="dir-c-celebrate-title">Day locked.</h2>
        <p class="dir-c-celebrate-meta dir-tabular">
          ${payload?.doneCore || 0}/${payload?.coreCount || 0} core · Day ${dayNum}/${length}<br/>
          ${sealedTotal} sealed total · Run ${streak} · ${escapeHtml(when)}
        </p>
        ${
          tomorrow?.firstCue
            ? `<p class="dir-c-celebrate-cue">Tomorrow (${escapeHtml(tomorrow.dayShort)}): ${escapeHtml(tomorrow.firstCue)}</p>`
            : `<p class="dir-c-celebrate-cue">Pinned to the wall. See you at camp tomorrow.</p>`
        }
        <div class="dir-c-celebrate-actions">
          <button type="button" class="btn btn-primary w-full gap-2 dir-c-check-btn" data-action="share-progress" data-scope="sealed">${icon("proof", "h-5 w-5")} Share proof</button>
          <button type="button" class="btn w-full" data-action="dismiss-celebrate">Keep moving</button>
        </div>
      </div>
    </div>`;
}
