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
  renderDirectionCompareCards,
  renderDirectionEditView,
  renderEntrySkeleton,
} from "./shared.js";

/**
 * Direction A: Dawn Board
 * Locomotive-inspired editorial dawn edition + Bureau Borsche ruled Proof index.
 * Oswald reserved for mastheads/large numerals; Plus Jakarta Sans for all body/UI/CTAs.
 * Zero accent borders — separation via spacing, surface tone, and neutral hairlines.
 */

export function renderEntry(_ui, _state, locationLike) {
  return `
    <section class="dir-a-entry" data-region="stranger-entry">
      <div class="dir-a-masthead-rule">
        <p class="dir-a-eyebrow">Locked-In</p>
        <p class="dir-a-eyebrow dir-tabular">Dawn Board · Edition 01</p>
      </div>

      <div class="dir-a-hero-folio" aria-hidden="true">
        <div class="dir-a-folio-lockup dir-tabular">
          <span class="dir-a-folio-num">01</span><span class="dir-a-folio-denom">/30</span>
        </div>
        <p class="dir-a-folio-meta">Daily block ledger · Build &amp; rest days</p>
      </div>

      <div class="dir-a-entry-grid">
        <div class="dir-a-entry-lead">
          <h1 class="dir-a-entry-title">One next block. Check it. Seal the day.</h1>
          <p class="dir-a-entry-copy">Your next block, its cue, one Check button. Nothing else to decide.</p>
          <div class="dir-a-entry-actions">
            <button type="button" class="btn btn-primary w-full dir-a-cta-main" data-action="welcome-demo">See a sample day</button>
            <button type="button" class="btn w-full dir-a-cta-alt" data-action="welcome-start-setup">Set up my track</button>
            <button type="button" class="btn w-full dir-a-cta-alt" data-action="welcome-just-start">Start with starter blocks</button>
          </div>
          <p class="dir-a-entry-trust">No account. Stays on this device. Sample day is clearly labeled.</p>
          <div class="dir-a-entry-meta">
            <button type="button" class="dir-a-text-link" data-action="open-privacy">Privacy &amp; data</button>
          </div>
        </div>

        <aside class="dir-a-entry-index" aria-label="How the dawn board works">
          <p class="dir-a-eyebrow">How a day seals · Example</p>
          <ol class="dir-a-preview-list">
            <li class="dir-a-preview-item is-done">
              <span class="dir-a-preview-idx dir-tabular">01</span>
              <span class="dir-a-preview-time dir-tabular">7:00a</span>
              <div class="dir-a-preview-copy">
                <h2>Cue line</h2>
                <p>IF after coffee → THEN Deep work.</p>
              </div>
            </li>
            <li class="dir-a-preview-item is-next">
              <span class="dir-a-preview-idx dir-tabular">02</span>
              <span class="dir-a-preview-time dir-tabular">9:00a</span>
              <div class="dir-a-preview-copy">
                <h2>Carried, not lost</h2>
                <p>Past-due blocks carry forward. No reset, no debt.</p>
              </div>
            </li>
            <li class="dir-a-preview-item">
              <span class="dir-a-preview-idx dir-tabular">03</span>
              <span class="dir-a-preview-time">Eve</span>
              <div class="dir-a-preview-copy">
                <h2>Seal the day</h2>
                <p>Finish core blocks, rest days included. Sealed days stay in Proof.</p>
              </div>
            </li>
          </ol>
          ${renderEntrySkeleton("a")}
        </aside>
      </div>

      ${renderDirectionCompareCards("a", locationLike)}
    </section>`;
}

export function renderNav(activeTab, state) {
  const tabs = visibleTabs(state);
  const isSample = state?.preset === "marco";
  const displayName = String(state?.settings?.displayName || "").trim();
  const trackLine = isSample ? "Dawn Board" : displayName || "My track";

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
  const dayBadge = ctx.overrideText
    ? ctx.overrideText
    : ctx.completion.complete
      ? `${ctx.isRestDay ? "Rest day" : "Build day"} · Sealed`
      : ctx.canEdit && ctx.left > 0
        ? `${ctx.isRestDay ? "Rest day" : "Build day"} · ${ctx.left} to seal`
        : ctx.isRestDay
          ? "Rest day"
          : "Build day";
  const editionNum = ctx.progress.dayNumber
    ? String(ctx.progress.dayNumber).padStart(2, "0")
    : ctx.selectedDate.slice(8, 10);
  const editionDenom = ctx.progress.dayNumber ? `/${ctx.progress.lengthDays}` : "";

  const focusModeTag =
    ctx.mode === "now"
      ? "NOW"
      : ctx.mode === "catchup"
        ? "CARRIED"
        : ctx.mode === "next"
          ? "NEXT"
          : "ANYTIME";

  const featureHtml = ctx.isFuture
    ? `
      <div class="dir-a-edition-feature dir-a-feature-muted">
        <div class="dir-a-feature-copy">
          <p class="dir-a-eyebrow">Preview</p>
          <h2 class="dir-a-focus-title">${escapeHtml(ctx.selectedDayFull)} ${escapeHtml(ctx.selectedDateLabel)}</h2>
          <p class="dir-a-focus-cue">Checks unlock that day.</p>
        </div>
      </div>`
    : ctx.isPreStart
      ? `
      <div class="dir-a-edition-feature dir-a-feature-muted">
        <div class="dir-a-feature-copy">
          <p class="dir-a-eyebrow">Not started</p>
          <h2 class="dir-a-focus-title">Starts ${escapeHtml(formatDisplayDate(state.challenge?.startDate || ctx.selectedDate))}</h2>
          <p class="dir-a-focus-cue">View only until then.</p>
        </div>
      </div>`
      : ctx.completion.complete && (ctx.isToday || ctx.canEdit)
        ? `
      <div class="dir-a-edition-feature dir-a-feature-sealed">
        <div class="dir-a-feature-copy">
          <div class="dir-a-focus-head">
            <span class="dir-a-seal-dot" aria-hidden="true"></span>
            <span class="dir-a-eyebrow">Day sealed · ${escapeHtml(ctx.isRestDay ? "Rest" : "Build")}</span>
          </div>
          <h2 class="dir-a-focus-title">${ctx.completion.doneCore}/${ctx.completion.coreCount} core</h2>
          <p class="dir-a-focus-cue">${
            ctx.tomorrowSummary.firstCue
              ? `Tomorrow: ${escapeHtml(ctx.tomorrowSummary.firstCue)}`
              : `Tomorrow: ${escapeHtml(ctx.tomorrowSummary.modeLabel)}`
          }</p>
          <p class="dir-check-helper">Uncheck a core block to reopen.</p>
        </div>
        <div class="dir-a-feature-action">
          <button type="button" class="btn btn-primary w-full dir-a-check-btn" data-action="share-progress" data-scope="day">Share today's proof</button>
        </div>
      </div>`
        : ctx.focus && ctx.canEdit
          ? `
      <div class="dir-a-edition-feature">
        <div class="dir-a-feature-copy">
          <div class="dir-a-focus-head">
            <span class="dir-a-feature-num dir-tabular">${escapeHtml(ctx.focus.num)}</span>
            <span class="dir-a-status-dot ${ctx.mode === "catchup" ? "is-carry" : ""}" aria-hidden="true"></span>
            <span class="dir-a-eyebrow">${focusModeTag}</span>
          </div>
          <h2 class="dir-a-focus-title">${escapeHtml(ctx.focus.label)}</h2>
          <p class="dir-a-focus-cue">${escapeHtml(ctx.focus.cueLine)}</p>
        </div>
        <div class="dir-a-feature-action">
          <button type="button" class="btn btn-primary w-full dir-a-check-btn" data-action="toggle-block" data-id="${escapeHtml(ctx.focus.id)}" data-date="${escapeHtml(ctx.selectedDate)}" data-source="header" data-morph-check data-will-seal="${ctx.isLastCore}">
            ${escapeHtml(ctx.primaryCheckLabel)}
          </button>
          ${ctx.primaryCheckHelper ? `<p class="dir-check-helper">${escapeHtml(ctx.primaryCheckHelper)}</p>` : ""}
        </div>
      </div>`
          : !ctx.blocks.length
            ? `
      <div class="dir-a-edition-feature dir-a-feature-muted">
        <div class="dir-a-feature-copy">
          <h2 class="dir-a-focus-title">No blocks today</h2>
          <p class="dir-a-focus-cue">Add core blocks in Edit. They appear here in time order.</p>
        </div>
        <div class="dir-a-feature-action">
          <button type="button" class="btn btn-primary w-full dir-a-check-btn" data-action="today-mode" data-mode="edit">Open Edit</button>
        </div>
      </div>`
            : `
      <div class="dir-a-edition-feature dir-a-feature-muted">
        <div class="dir-a-feature-copy">
          <p class="dir-a-eyebrow">Past day · View only</p>
          <h2 class="dir-a-focus-title">${ctx.completion.doneCore}/${ctx.completion.coreCount} core</h2>
          <p class="dir-a-focus-cue">Sealed days stay in Proof.</p>
        </div>
      </div>`;

  const carryNote =
    ctx.isToday && !ctx.completion.complete && ctx.missed.length > 0
      ? `<p class="dir-a-carry-note" role="status">${ctx.missed.length} carried from earlier. Check when done, or leave carried. No debt.</p>`
      : "";

  const indexRows = ctx.blocks
    .map((b) => {
      const stateCls = b.done
        ? "is-done"
        : b.isFocus
          ? "is-focus"
          : b.isCarried
            ? "is-carried"
            : "";
      const tag = b.soft
        ? '<span class="dir-a-row-tag">Optional</span>'
        : b.isCarried
          ? '<span class="dir-a-row-tag is-carry">Carried</span>'
          : b.isFocus
            ? '<span class="dir-a-row-tag is-next">Next</span>'
            : "";
      return `
        <li class="dir-a-index-item ${stateCls}">
          <button type="button" class="dir-a-index-btn ${stateCls}" data-action="toggle-block" data-id="${escapeHtml(b.id)}" data-date="${escapeHtml(ctx.selectedDate)}" aria-pressed="${b.done}"${ctx.canEdit ? "" : ' aria-disabled="true"'}>
            <span class="dir-a-index-num dir-tabular">${escapeHtml(b.num)}</span>
            <span class="dir-a-index-time dir-tabular">${escapeHtml(b.timeShort || "Anytime")}</span>
            <span class="dir-a-check-mark ${b.done ? "is-done" : ""}" aria-hidden="true">${b.done ? icon("check", "h-4 w-4") : ""}</span>
            <span class="dir-a-row-title min-w-0 flex-1 text-left">${escapeHtml(b.label)}</span>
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
      <header class="dir-a-masthead">
        <div class="dir-a-masthead-top">
          <p class="dir-a-eyebrow dir-tabular">${escapeHtml(ctx.selectedDayFull)} · ${escapeHtml(ctx.selectedDateLabel)}</p>
          <div class="dir-a-masthead-right">
            <span class="dir-a-eyebrow dir-tabular">${ctx.sealedTotal} sealed</span>
            ${ctx.showTour ? `<button type="button" class="btn !min-h-11 !px-3 !text-xs" data-action="open-tips" data-track="today">Quick tour</button>` : ""}
            <button type="button" class="icon-btn shrink-0" data-action="today-mode" data-mode="edit" aria-label="Edit schedule">${icon("edit", "h-5 w-5")}</button>
          </div>
        </div>
        <div class="dir-a-masthead-hero">
          <div class="dir-a-edition-lockup dir-tabular" aria-label="${escapeHtml(ctx.runLabel)}">
            <span class="dir-a-edition-num">${escapeHtml(editionNum)}</span>${editionDenom ? `<span class="dir-a-edition-denom">${escapeHtml(editionDenom)}</span>` : ""}
          </div>
          <div class="dir-a-masthead-copy min-w-0 flex-1">
            <h1 class="dir-a-page-title">Today</h1>
            <p class="dir-a-sub">${escapeHtml(dayBadge)}${!ctx.progress.dayNumber ? ` · ${escapeHtml(ctx.runLabel)}` : ""}</p>
            ${ctx.isSample ? `<p class="dir-a-sample-note">Sample data. Start your own track in Profile.</p>` : ""}
          </div>
        </div>
      </header>

      ${renderFlash(ui.flash)}

      <p class="sr-only" data-direction-live aria-live="polite">${escapeHtml(ctx.liveAnnouncement)}</p>

      <div class="dir-a-edition-stage">
        ${featureHtml}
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
          ? `<section class="dir-a-work-index" aria-label="${escapeHtml(ctx.selectedDayFull)} timeline">
              <div class="dir-a-index-header">
                <p class="dir-a-eyebrow mb-0">${ctx.isToday ? "All blocks" : escapeHtml(ctx.selectedDateLabel)}</p>
              </div>
              <div class="dir-a-progress-rail" aria-hidden="true"><div class="dir-a-progress-fill" style="width:${ctx.pct}%"></div></div>
              <ol class="dir-a-index-list">${indexRows}</ol>
            </section>`
          : ""
      }

      <div class="dir-a-date-row">
        <div class="dir-a-week-strip" role="group" aria-label="This week">${dayStrip}</div>
        <div class="dir-a-date-jump">
          ${renderDateField({
            id: "today-date",
            name: "todayDate",
            value: ctx.selectedDate,
            action: "select-today-date",
            label: "Date",
          })}
        </div>
      </div>

      ${ctx.nudgeHtml}
    </section>`;
}

export function renderProof(state, ui = {}) {
  const ctx = buildDirectionProofCtx(state, ui);
  const ledgerRows = ctx.recentDays
    .map(
      (d, idx) => `
        <li class="dir-a-ledger-row is-${d.statusKey}">
          <span class="dir-a-ledger-idx dir-tabular">${String(idx + 1).padStart(2, "0")}</span>
          <span class="dir-a-ledger-date dir-tabular">${escapeHtml(d.displayDate)}</span>
          <span class="dir-a-ledger-day">${escapeHtml(d.dayShort)} · ${escapeHtml(d.modeLabel)}</span>
          <span class="dir-a-ledger-core dir-tabular">${d.doneCore}/${d.coreCount}</span>
          <span class="dir-a-ledger-status">${escapeHtml(d.statusTag)}</span>
        </li>`
    )
    .join("");

  const shareCtaLabel =
    ctx.shareScope === "month"
      ? `Share last ${ctx.heatCount} days' proof`
      : "Share this week's proof";

  return `
    <section class="screen dir-a-screen" data-dir-screen="a-proof">
      <header class="dir-a-header">
        <div class="min-w-0">
          <p class="dir-a-eyebrow">Dawn ledger</p>
          <h1 class="dir-a-page-title">Proof</h1>
          <p class="dir-a-sub">Sealed days stay. Open days carry, never erase.</p>
          ${ctx.isSample ? `<p class="dir-a-sample-note">Sample data. Start your own track in Profile.</p>` : ""}
        </div>
      </header>

      <section class="dir-a-ledger-section" aria-label="Sealed day ledger">
        <div class="dir-a-ledger-head">
          <p class="dir-a-eyebrow mb-0">Last 14 days</p>
          <p class="dir-a-eyebrow dir-tabular mb-0">Sealed ${ctx.sealedTotal} · Streak ${ctx.streak}</p>
        </div>
        <ol class="dir-a-ledger">${ledgerRows}</ol>
        <p class="dir-a-ledger-note">Rest days seal like build days. Carried days keep their checks.</p>
      </section>

      <section class="dir-a-summary-index-wrap" aria-label="Proof totals">
        <dl class="dir-a-summary-index dir-tabular">
          <div class="dir-a-summary-row"><dt>Sealed days</dt><dd class="is-accent">${ctx.sealedTotal}</dd></div>
          <div class="dir-a-summary-row"><dt>Streak</dt><dd>${ctx.streak} · longest ${ctx.longest}</dd></div>
          <div class="dir-a-summary-row"><dt>Workouts this week</dt><dd>${ctx.weekWorkouts}</dd></div>
          <div class="dir-a-summary-row"><dt>Build / Rest sealed</dt><dd>${escapeHtml(ctx.buildPctLabel)} / ${escapeHtml(ctx.maintainPctLabel)}</dd></div>
        </dl>
      </section>

      ${renderDay30ReviewModule(ctx)}

      <section class="dir-a-share-panel">
        <p class="dir-a-eyebrow mb-2">Share proof</p>
        <div class="segment mb-3" role="tablist" aria-label="Share range">
          <button type="button" class="segment-btn ${ctx.shareScope === "week" ? "is-active accent" : ""}" data-action="proof-share-scope" data-scope="week" role="tab" aria-selected="${ctx.shareScope === "week"}" tabindex="${ctx.shareScope === "week" ? "0" : "-1"}">This week</button>
          <button type="button" class="segment-btn ${ctx.shareScope === "month" ? "is-active accent" : ""}" data-action="proof-share-scope" data-scope="month" role="tab" aria-selected="${ctx.shareScope === "month"}" tabindex="${ctx.shareScope === "month" ? "0" : "-1"}">Last ${ctx.heatCount} days</button>
        </div>
        <button type="button" class="btn btn-primary w-full" data-action="share-progress" data-scope="${ctx.shareScope}">${escapeHtml(shareCtaLabel)}</button>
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
    <div class="celebrate dir-a-celebrate" role="dialog" aria-modal="true" aria-labelledby="modal-title-celebrate-a">
      <div class="dir-a-celebrate-card">
        <div class="modal-head">
          <h2 id="modal-title-celebrate-a" class="dir-a-seal-badge">DAY SEALED</h2>
        </div>
        <div class="modal-body modal-scroll-inner scroll-touch mt-3">
          <p class="dir-a-celebrate-meta dir-tabular">
            ${payload?.doneCore || 0}/${payload?.coreCount || 0} core · Day ${dayNum}/${length}<br/>
            ${sealedTotal} sealed · Streak ${streak}
          </p>
          <p class="dir-a-celebrate-cue">${
            tomorrow?.firstCue
              ? `Tomorrow: ${escapeHtml(tomorrow.firstCue)}`
              : "Proof saved in Proof."
          }</p>
          <p class="dir-check-helper">Uncheck a core block to reopen today.</p>
        </div>
        <div class="modal-footer dir-a-celebrate-actions">
          <button type="button" class="btn btn-primary w-full gap-2" data-action="share-progress" data-scope="sealed">${icon("proof", "h-5 w-5")} Share today's proof</button>
          <button type="button" class="btn w-full" data-action="dismiss-celebrate">Done</button>
        </div>
      </div>
    </div>`;
}
