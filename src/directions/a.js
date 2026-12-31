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
 * Direction A: Dawn Board
 * Forest ink + dawn amber signal. Oswald condensed display + Plus Jakarta Sans.
 * Vertical timeline spine Today, bottom tab bar (mobile) / editorial rail (desktop),
 * Proof as sealed-day ledger list. Light = pale dawn paper.
 */

export function renderEntry() {
  return `
    <section class="dir-a-entry" data-region="stranger-entry">
      <div class="dir-a-entry-grid">
        <div class="dir-a-entry-lead">
          <p class="dir-a-eyebrow">Locked-In · Dawn Board</p>
          <h1 class="dir-a-entry-title">One next block. Check it. Seal the day.</h1>
          <p class="dir-a-entry-copy">
            Open the board half-awake and read one vertical spine: your next block, its cue line, and one Check button.
            Missed blocks carry forward without debt. Rest days seal as proof.
          </p>
          <div class="dir-a-entry-actions">
            <button type="button" class="btn btn-primary w-full dir-a-cta-main" data-action="welcome-demo">See a sample day</button>
            <button type="button" class="btn w-full dir-a-cta-alt" data-action="welcome-start-setup">Start my day</button>
            <button type="button" class="btn w-full dir-a-cta-alt" data-action="welcome-just-start">Just start me</button>
          </div>
          <p class="dir-a-entry-trust">No account. Stays on this device. Sample day is clearly labeled.</p>
          <div class="dir-a-entry-meta">
            <button type="button" class="dir-a-text-link" data-action="open-privacy">Privacy &amp; data</button>
          </div>
        </div>

        <aside class="dir-a-entry-spine" aria-label="How the dawn board works">
          <p class="dir-a-eyebrow">How a day seals · Example</p>
          <ol class="dir-a-preview-list">
            <li class="dir-a-preview-item is-done">
              <span class="dir-a-preview-time">7:00a</span>
              <span class="dir-a-preview-node" aria-hidden="true"></span>
              <div class="dir-a-preview-copy">
                <h2>Cue line anchors the block</h2>
                <p>IF after coffee → THEN Deep work. One explicit trigger per block.</p>
              </div>
            </li>
            <li class="dir-a-preview-item is-next">
              <span class="dir-a-preview-time">9:00a</span>
              <span class="dir-a-preview-node" aria-hidden="true"></span>
              <div class="dir-a-preview-copy">
                <h2>One next block, shame-free carry</h2>
                <p>Missed earlier? It carries forward cleanly. No reset to zero, no debt.</p>
              </div>
            </li>
            <li class="dir-a-preview-item">
              <span class="dir-a-preview-time">Eve</span>
              <span class="dir-a-preview-node" aria-hidden="true"></span>
              <div class="dir-a-preview-copy">
                <h2>Seal the day, rest included</h2>
                <p>Finish core blocks or seal a planned rest day. Sealed proof stays on your ledger.</p>
              </div>
            </li>
          </ol>
          ${renderEntrySkeleton("a")}
        </aside>
      </div>
    </section>`;
}

export function renderNav(activeTab, state) {
  const tabs = visibleTabs(state);
  const isSample = state?.preset === "marco";
  const displayName = String(state?.settings?.displayName || "").trim();
  const trackLine = isSample ? "Sample track" : displayName || "Local track";

  return `
    <nav class="nav-shell dir-a-nav" aria-label="Primary">
      <div class="dir-a-nav-brand">
        <p class="dir-a-brand-word">Locked-In</p>
        <p class="dir-a-brand-sub">${escapeHtml(trackLine)}</p>
      </div>
      <div class="dir-a-nav-list">
        ${tabs
          .map((t) => {
            const isActive = activeTab === t.id;
            return `
          <button type="button" class="dir-a-nav-item ${isActive ? "is-active" : ""}" data-action="set-tab" data-tab="${escapeHtml(t.id)}"${isActive ? ' aria-current="page"' : ""}>
            <span class="dir-a-nav-icon" aria-hidden="true">${icon(t.icon, "h-[18px] w-[18px]")}</span>
            <span class="dir-a-nav-label">${escapeHtml(t.label)}</span>
          </button>`;
          })
          .join("")}
      </div>
    </nav>`;
}

export function renderToday(state, ui = {}, opts = {}) {
  if ((ui.todayMode || "track") === "edit") {
    return renderDirectionEditView(state, ui, "Dawn Board");
  }

  const ctx = buildDirectionTodayCtx(state, ui, opts);
  const dayBadge = ctx.isRestDay
    ? ctx.overrideText || "Rest day · seals as proof"
    : ctx.overrideText || "Build day";
  const focusModeTag =
    ctx.mode === "now"
      ? "NOW"
      : ctx.mode === "catchup"
        ? "CARRIED"
        : ctx.mode === "next"
          ? "NEXT"
          : "OPEN";

  const dominantHtml = ctx.isFuture
    ? `
      <div class="dir-a-focus dir-a-focus-muted">
        <p class="dir-a-eyebrow">Preview · ${escapeHtml(ctx.selectedDateLabel)}</p>
        <h2 class="dir-a-focus-title">${escapeHtml(ctx.selectedDayFull)}</h2>
        <p class="dir-a-focus-cue">Read-only lookahead. Checks unlock on ${escapeHtml(ctx.selectedDateLabel)}.</p>
      </div>`
    : ctx.isPreStart
      ? `
      <div class="dir-a-focus dir-a-focus-muted">
        <p class="dir-a-eyebrow">Before your track</p>
        <h2 class="dir-a-focus-title">Track opens soon</h2>
        <p class="dir-a-focus-cue">${escapeHtml(ctx.lockNote)}</p>
      </div>`
      : ctx.completion.complete && ctx.isToday
        ? `
      <div class="dir-a-focus dir-a-focus-sealed">
        <div class="dir-a-focus-head">
          <span class="dir-a-seal-dot" aria-hidden="true"></span>
          <span class="dir-a-eyebrow">Day sealed · ${escapeHtml(ctx.isRestDay ? "Rest proof" : "Core complete")}</span>
        </div>
        <h2 class="dir-a-focus-title">${ctx.completion.doneCore}/${ctx.completion.coreCount} core locked</h2>
        <p class="dir-a-focus-cue">${
          ctx.tomorrowSummary.firstCue
            ? `Tomorrow (${escapeHtml(ctx.tomorrowSummary.dayShort)}): ${escapeHtml(ctx.tomorrowSummary.firstCue)}`
            : `Tomorrow (${escapeHtml(ctx.tomorrowSummary.dayShort)}): ${escapeHtml(ctx.tomorrowSummary.modeLabel)}`
        }</p>
        <div class="dir-a-focus-actions">
          <button type="button" class="btn btn-primary w-full dir-a-check-btn" data-action="share-progress" data-scope="day">Share proof</button>
        </div>
      </div>`
        : ctx.focus && ctx.canEdit
          ? `
      <div class="dir-a-focus">
        <div class="dir-a-focus-head">
          <span class="dir-a-status-dot ${ctx.mode === "catchup" ? "is-carry" : ""}" aria-hidden="true"></span>
          <span class="dir-a-eyebrow">${focusModeTag}${ctx.focus.timeShort ? ` · ${escapeHtml(ctx.focus.timeShort)}` : ""}</span>
          <span class="dir-a-focus-counter dir-tabular">${ctx.completion.doneCore}/${ctx.completion.coreCount}</span>
        </div>
        <h2 class="dir-a-focus-title">${escapeHtml(ctx.focus.label)}</h2>
        <p class="dir-a-focus-cue">${escapeHtml(ctx.focus.cueLine)}</p>
        <div class="dir-a-focus-actions">
          <button type="button" class="btn btn-primary w-full dir-a-check-btn" data-action="toggle-block" data-id="${escapeHtml(ctx.focus.id)}" data-date="${escapeHtml(ctx.selectedDate)}" data-source="header">
            ${ctx.mode === "catchup" ? "Check carried block" : "Check"}
          </button>
        </div>
      </div>`
          : !ctx.blocks.length
            ? `
      <div class="dir-a-focus dir-a-focus-muted">
        <p class="dir-a-eyebrow">Empty spine</p>
        <h2 class="dir-a-focus-title">No blocks yet</h2>
        <p class="dir-a-focus-cue">Add your first core blocks in Edit to build today's spine.</p>
        <div class="dir-a-focus-actions">
          <button type="button" class="btn btn-primary w-full dir-a-check-btn" data-action="today-mode" data-mode="edit">Open Edit</button>
        </div>
      </div>`
            : `
      <div class="dir-a-focus dir-a-focus-muted">
        <p class="dir-a-eyebrow">Past day · View only</p>
        <h2 class="dir-a-focus-title">${ctx.completion.doneCore}/${ctx.completion.coreCount} core logged</h2>
        <p class="dir-a-focus-cue">Sealed days remain on your ledger. Missed blocks never erase past proof.</p>
      </div>`;

  const carryNote =
    ctx.isToday && !ctx.completion.complete && ctx.missed.length > 0
      ? `<p class="dir-a-carry-note" role="status">${ctx.missed.length} carried from earlier. Check when done or carry forward. Zero debt, no reset.</p>`
      : "";

  const spineRows = ctx.blocks
    .map((b) => {
      const stateCls = b.done
        ? "is-done"
        : b.isFocus
          ? "is-focus"
          : b.isCarried
            ? "is-carried"
            : "";
      const tag = b.soft
        ? '<span class="dir-a-row-tag">Soft</span>'
        : b.isCarried
          ? '<span class="dir-a-row-tag is-carry">Carried</span>'
          : b.isFocus
            ? '<span class="dir-a-row-tag is-next">Next</span>'
            : "";
      return `
        <li class="dir-a-spine-item ${stateCls}">
          <span class="dir-a-spine-time dir-tabular">${escapeHtml(b.timeShort || "Open")}</span>
          <span class="dir-a-spine-node" aria-hidden="true"></span>
          <button type="button" class="dir-a-spine-btn ${stateCls}" data-action="toggle-block" data-id="${escapeHtml(b.id)}" data-date="${escapeHtml(ctx.selectedDate)}" aria-pressed="${b.done}"${ctx.canEdit ? "" : ' aria-disabled="true"'}>
            <span class="dir-a-check-mark ${b.done ? "is-done" : ""}" aria-hidden="true">${b.done ? icon("check", "h-4 w-4") : ""}</span>
            <span class="min-w-0 flex-1 text-left">
              <span class="dir-a-row-title">${escapeHtml(b.label)}</span>
              ${b.isFocus ? `<span class="dir-a-row-cue">${escapeHtml(b.cueLine)}</span>` : ""}
            </span>
            ${tag}
          </button>
        </li>`;
    })
    .join("");

  const dayStrip = ctx.weekDays
    .map(
      (d) => `
        <button type="button" class="dir-a-day-btn ${d.active ? "is-active" : ""} ${d.sealed ? "is-sealed" : ""}" data-action="select-date" data-date="${escapeHtml(d.key)}" data-day="${d.dow}" aria-pressed="${d.active}" aria-label="${escapeHtml(d.dayFull)} ${escapeHtml(d.dateNum)}${d.sealed ? ", sealed" : ""}${d.isToday ? ", today" : ""}">
          <span class="dir-a-day-short">${escapeHtml(d.dayShort)}</span>
          <span class="dir-a-day-num dir-tabular">${escapeHtml(d.dayOfMonth)}</span>
          <span class="dir-a-day-dot ${d.sealed ? "is-sealed" : d.isToday ? "is-today" : ""}" aria-hidden="true"></span>
        </button>`
    )
    .join("");

  return `
    <section class="screen dir-a-screen" data-dir-screen="a-today">
      <header class="dir-a-header">
        <div class="min-w-0 flex-1">
          <p class="dir-a-eyebrow">${ctx.isSample ? "Dawn Board · Sample" : "Dawn Board"}</p>
          <h1 class="dir-a-page-title">Today</h1>
          <p class="dir-a-sub">${escapeHtml(ctx.selectedDayFull)} · ${escapeHtml(dayBadge)}</p>
          ${ctx.isSample ? `<p class="dir-a-sample-note">Sample day with example data. Create your own blank track in Profile.</p>` : ""}
        </div>
        <div class="dir-a-header-actions">
          ${ctx.showTour ? `<button type="button" class="btn !min-h-11 !px-3 !text-xs" data-action="open-tips" data-track="today">Quick tour</button>` : ""}
          <button type="button" class="icon-btn shrink-0" data-action="today-mode" data-mode="edit" aria-label="Edit schedule">${icon("edit", "h-5 w-5")}</button>
        </div>
      </header>

      <div class="dir-a-meta-bar dir-tabular">
        <span><strong>${escapeHtml(ctx.runLabel)}</strong></span>
        <span aria-hidden="true">·</span>
        <span>Sealed <strong>${ctx.sealedTotal}</strong></span>
        <span aria-hidden="true">·</span>
        <span>Core <strong>${ctx.completion.doneCore}/${ctx.completion.coreCount}</strong></span>
      </div>

      ${renderFlash(ui.flash)}

      <p class="sr-only" data-direction-live aria-live="polite">${escapeHtml(ctx.liveAnnouncement)}</p>

      <div class="dir-a-date-row">
        <div class="dir-a-week-strip" role="group" aria-label="This week">${dayStrip}</div>
        <div class="dir-a-date-jump">
          ${renderDateField({
            id: "today-date",
            name: "todayDate",
            value: ctx.selectedDate,
            action: "select-today-date",
            label: "Jump to date",
          })}
        </div>
      </div>

      <div class="dir-a-spine-stage">
        ${dominantHtml}
        ${carryNote}
        ${ctx.coachHint ? renderCoachStrip(ctx.coachHint) : ""}
      </div>

      ${
        ctx.lockNote && !ctx.isFuture && !ctx.isPreStart
          ? `<p class="help-text dir-a-lock-note">${escapeHtml(ctx.lockNote)}</p>`
          : ""
      }

      ${
        ctx.blocks.length
          ? `<section class="dir-a-spine-section" aria-label="${escapeHtml(ctx.selectedDayFull)} timeline">
              <div class="dir-a-spine-header">
                <p class="dir-a-eyebrow mb-0">${ctx.isToday ? "Today's spine" : `${escapeHtml(ctx.selectedDateLabel)} spine`}</p>
                <span class="dir-a-eyebrow dir-tabular mb-0">${ctx.pct}% core</span>
              </div>
              <div class="dir-a-progress-rail" aria-hidden="true"><div class="dir-a-progress-fill" style="width:${ctx.pct}%"></div></div>
              <ol class="dir-a-spine-list">${spineRows}</ol>
            </section>`
          : ""
      }

      ${ctx.nudgeHtml}
    </section>`;
}

export function renderProof(state, ui = {}) {
  const ctx = buildDirectionProofCtx(state, ui);
  const ledgerRows = ctx.recentDays
    .map(
      (d) => `
        <li class="dir-a-ledger-row is-${d.statusKey}">
          <span class="dir-a-ledger-date dir-tabular">${escapeHtml(d.displayDate)}</span>
          <span class="dir-a-ledger-day">${escapeHtml(d.dayShort)} · ${escapeHtml(d.modeLabel)}</span>
          <span class="dir-a-ledger-core dir-tabular">${d.doneCore}/${d.coreCount}</span>
          <span class="dir-a-ledger-status">${escapeHtml(d.statusTag)}</span>
        </li>`
    )
    .join("");

  return `
    <section class="screen dir-a-screen" data-dir-screen="a-proof">
      <header class="dir-a-header">
        <div class="min-w-0">
          <p class="dir-a-eyebrow">${ctx.isSample ? "Dawn ledger · Sample" : "Dawn ledger"}</p>
          <h1 class="dir-a-page-title">Proof</h1>
          <p class="dir-a-sub">Sealed days accumulate. Missed days carry, never erase.</p>
        </div>
      </header>

      <section class="dir-a-metric-strip dir-tabular" aria-label="Proof totals">
        <div class="dir-a-metric">
          <p class="dir-a-eyebrow">Sealed days</p>
          <p class="dir-a-metric-val is-accent">${ctx.sealedTotal}</p>
        </div>
        <div class="dir-a-metric">
          <p class="dir-a-eyebrow">Current run</p>
          <p class="dir-a-metric-val">${ctx.streak}</p>
        </div>
        <div class="dir-a-metric">
          <p class="dir-a-eyebrow">Workouts / wk</p>
          <p class="dir-a-metric-val">${ctx.weekWorkouts}</p>
        </div>
        <div class="dir-a-metric">
          <p class="dir-a-eyebrow">Build / Rest</p>
          <p class="dir-a-metric-val dir-a-metric-sm">${escapeHtml(ctx.buildPctLabel)} / ${escapeHtml(ctx.maintainPctLabel)}</p>
        </div>
      </section>

      <section class="dir-a-ledger-section" aria-label="Sealed day ledger">
        <div class="dir-a-ledger-head">
          <p class="dir-a-eyebrow mb-0">Last 14 days</p>
          <p class="dir-a-eyebrow dir-tabular mb-0">${escapeHtml(ctx.runLabel)} · Longest ${ctx.longest}</p>
        </div>
        <ol class="dir-a-ledger">${ledgerRows}</ol>
        <p class="dir-a-ledger-note">Rest days count when sealed. Carried days hold partial checks with zero penalty.</p>
      </section>

      ${renderDay30ReviewModule(ctx)}

      <section class="dir-a-share-panel">
        <p class="dir-a-eyebrow mb-2">Share ledger proof</p>
        <div class="segment mb-3" role="tablist" aria-label="Share range">
          <button type="button" class="segment-btn ${ctx.shareScope === "week" ? "is-active accent" : ""}" data-action="proof-share-scope" data-scope="week" role="tab" aria-selected="${ctx.shareScope === "week"}" tabindex="${ctx.shareScope === "week" ? "0" : "-1"}">This week</button>
          <button type="button" class="segment-btn ${ctx.shareScope === "month" ? "is-active accent" : ""}" data-action="proof-share-scope" data-scope="month" role="tab" aria-selected="${ctx.shareScope === "month"}" tabindex="${ctx.shareScope === "month" ? "0" : "-1"}">Last ${ctx.heatCount} days</button>
        </div>
        <button type="button" class="btn btn-primary w-full" data-action="share-progress" data-scope="${ctx.shareScope}">Share proof</button>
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
    <div class="celebrate dir-a-celebrate" role="dialog" aria-modal="true" aria-label="Day sealed">
      <div class="dir-a-celebrate-card">
        <span class="dir-a-seal-badge">DAY SEALED</span>
        <h2 class="dir-a-celebrate-title">Board locked.</h2>
        <p class="dir-a-celebrate-meta dir-tabular">
          ${payload?.doneCore || 0}/${payload?.coreCount || 0} core · Day ${dayNum}/${length}<br/>
          ${sealedTotal} sealed total · Run ${streak} · ${escapeHtml(when)}
        </p>
        ${
          tomorrow?.firstCue
            ? `<p class="dir-a-celebrate-cue">Tomorrow (${escapeHtml(tomorrow.dayShort)}): ${escapeHtml(tomorrow.firstCue)}</p>`
            : `<p class="dir-a-celebrate-cue">Proof recorded. Rest and return at dawn.</p>`
        }
        <div class="dir-a-celebrate-actions">
          <button type="button" class="btn btn-primary w-full gap-2" data-action="share-progress" data-scope="sealed">${icon("proof", "h-5 w-5")} Share proof</button>
          <button type="button" class="btn w-full" data-action="dismiss-celebrate">Keep moving</button>
        </div>
      </div>
    </div>`;
}
