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
 * Direction B: Signal Panel
 * Deep ink-teal + electric chartreuse signal. Schibsted Grotesk + Azeret Mono.
 * Labelled panel modules, numbered blocks 01/02/03, tabular numerals,
 * left key-column nav (desktop) / bottom key row (mobile), Proof as readout panel.
 */

export function renderEntry() {
  return `
    <section class="dir-b-entry" data-region="stranger-entry">
      <div class="dir-b-plate">
        <span class="dir-b-mono">MOD 00 // LOCKED-IN</span>
        <span class="dir-b-mono">LOCAL-FIRST · NO ACCOUNT</span>
      </div>

      <div class="dir-b-entry-body">
        <div class="dir-b-entry-hero">
          <h1 class="dir-b-entry-title">One next block. Check it. Seal the day.</h1>
          <p class="dir-b-entry-copy">
            A calm instrument panel with numbered modules, explicit cue lines, and one loud signal key for Check and Seal.
          </p>
        </div>

        <div class="dir-b-spec-grid" aria-label="Core mechanisms">
          <article class="dir-b-spec-card">
            <p class="dir-b-mono">01 // CUE LINE</p>
            <h2>Trigger stays visible</h2>
            <p>Each block prints IF [anchor] → THEN [block] right on the key surface.</p>
          </article>
          <article class="dir-b-spec-card">
            <p class="dir-b-mono">02 // CARRY</p>
            <h2>No debt, no reset</h2>
            <p>Missed blocks stay flagged as carried. Sealed days accumulate permanently.</p>
          </article>
          <article class="dir-b-spec-card">
            <p class="dir-b-mono">03 // REST SEAL</p>
            <h2>Recovery is first-class</h2>
            <p>Planned rest days seal with the same status as heavy build days.</p>
          </article>
        </div>

        <div class="dir-b-entry-keys">
          <button type="button" class="btn btn-primary w-full dir-b-key-primary" data-action="welcome-demo">See a sample day</button>
          <button type="button" class="btn w-full dir-b-key" data-action="welcome-start-setup">Start my day</button>
          <button type="button" class="btn w-full dir-b-key" data-action="welcome-just-start">Just start me</button>
        </div>

        <p class="dir-b-entry-trust">Device-local storage only. Sample day is clearly labeled.</p>
        <div class="dir-b-entry-footer">
          <button type="button" class="dir-b-mono-link" data-action="open-privacy">PRIVACY &amp; DATA</button>
        </div>
        ${renderEntrySkeleton("b")}
      </div>
    </section>`;
}

export function renderNav(activeTab, state) {
  const tabs = visibleTabs(state);
  const isSample = state?.preset === "marco";
  const displayName = String(state?.settings?.displayName || "").trim();

  return `
    <nav class="nav-shell dir-b-nav" aria-label="Primary">
      <div class="dir-b-nav-header">
        <p class="dir-b-mono dir-b-nav-code">${isSample ? "UNIT // SAMPLE" : "UNIT // LOCAL"}</p>
        <p class="dir-b-nav-brand">Locked-In</p>
        <p class="dir-b-nav-track">${escapeHtml(isSample ? "Sample track" : displayName || "Local track")}</p>
      </div>
      <div class="dir-b-key-col">
        ${tabs
          .map((t, idx) => {
            const isActive = activeTab === t.id;
            const num = String(idx + 1).padStart(2, "0");
            return `
          <button type="button" class="dir-b-key-btn ${isActive ? "is-active" : ""}" data-action="set-tab" data-tab="${escapeHtml(t.id)}"${isActive ? ' aria-current="page"' : ""}>
            <span class="dir-b-key-num dir-tabular">${num}</span>
            <span class="dir-b-key-icon" aria-hidden="true">${icon(t.icon, "h-[16px] w-[16px]")}</span>
            <span class="dir-b-key-label">${escapeHtml(t.label)}</span>
          </button>`;
          })
          .join("")}
      </div>
    </nav>`;
}

export function renderToday(state, ui = {}, opts = {}) {
  if ((ui.todayMode || "track") === "edit") {
    return renderDirectionEditView(state, ui, "Signal Panel");
  }

  const ctx = buildDirectionTodayCtx(state, ui, opts);
  const modeCode = ctx.isRestDay ? "REST" : "BUILD";
  const statusCode =
    ctx.mode === "now"
      ? "ACTIVE"
      : ctx.mode === "catchup"
        ? "CARRY"
        : ctx.mode === "next"
          ? "NEXT"
          : "OPEN";

  const panel01 = ctx.isFuture
    ? `
      <section class="dir-b-module dir-b-module-primary" aria-label="Future day preview">
        <div class="dir-b-plate">
          <span class="dir-b-mono">01 // PREVIEW</span>
          <span class="dir-b-mono">${escapeHtml(ctx.selectedDateLabel)}</span>
        </div>
        <div class="dir-b-module-body">
          <h2 class="dir-b-focus-title">${escapeHtml(ctx.selectedDayFull)}</h2>
          <p class="dir-b-cue">Preview only. Controls unlock on ${escapeHtml(ctx.selectedDateLabel)}.</p>
        </div>
      </section>`
    : ctx.isPreStart
      ? `
      <section class="dir-b-module dir-b-module-primary" aria-label="Pre-start day">
        <div class="dir-b-plate">
          <span class="dir-b-mono">01 // STANDBY</span>
          <span class="dir-b-mono">PRE-START</span>
        </div>
        <div class="dir-b-module-body">
          <h2 class="dir-b-focus-title">Track not started</h2>
          <p class="dir-b-cue">${escapeHtml(ctx.lockNote)}</p>
        </div>
      </section>`
      : ctx.completion.complete && ctx.isToday
        ? `
      <section class="dir-b-module dir-b-module-sealed" aria-label="Day sealed">
        <div class="dir-b-plate">
          <span class="dir-b-mono">01 // DAY SEALED</span>
          <span class="dir-b-mono">${ctx.isRestDay ? "REST PROOF" : "CORE LOCKED"}</span>
        </div>
        <div class="dir-b-module-body">
          <h2 class="dir-b-focus-title">${ctx.completion.doneCore}/${ctx.completion.coreCount} blocks sealed</h2>
          <p class="dir-b-cue">${
            ctx.tomorrowSummary.firstCue
              ? `NEXT DAY (${escapeHtml(ctx.tomorrowSummary.dayShort)}): ${escapeHtml(ctx.tomorrowSummary.firstCue)}`
              : `NEXT DAY (${escapeHtml(ctx.tomorrowSummary.dayShort)}): ${escapeHtml(ctx.tomorrowSummary.modeLabel)}`
          }</p>
          <button type="button" class="btn btn-primary w-full dir-b-action-key" data-action="share-progress" data-scope="day">SHARE PROOF</button>
        </div>
      </section>`
        : ctx.focus && ctx.canEdit
          ? `
      <section class="dir-b-module dir-b-module-primary" aria-label="Next block">
        <div class="dir-b-plate">
          <span class="dir-b-mono">01 // BLOCK ${escapeHtml(ctx.focus.num)}</span>
          <span class="dir-b-mono dir-tabular">${escapeHtml(ctx.focus.timeShort || "OPEN")} · ${statusCode}</span>
        </div>
        <div class="dir-b-module-body">
          <h2 class="dir-b-focus-title">${escapeHtml(ctx.focus.label)}</h2>
          <p class="dir-b-cue">${escapeHtml(ctx.focus.cueLine)}</p>
          <button type="button" class="btn btn-primary w-full dir-b-action-key" data-action="toggle-block" data-id="${escapeHtml(ctx.focus.id)}" data-date="${escapeHtml(ctx.selectedDate)}" data-source="header">
            CHECK ${escapeHtml(ctx.focus.num)}
          </button>
        </div>
      </section>`
          : !ctx.blocks.length
            ? `
      <section class="dir-b-module dir-b-module-primary" aria-label="Empty sequence">
        <div class="dir-b-plate">
          <span class="dir-b-mono">01 // NO BLOCKS</span>
          <span class="dir-b-mono">EMPTY</span>
        </div>
        <div class="dir-b-module-body">
          <h2 class="dir-b-focus-title">Configure sequence</h2>
          <p class="dir-b-cue">No blocks assigned to this day. Open Edit to add core modules.</p>
          <button type="button" class="btn btn-primary w-full dir-b-action-key" data-action="today-mode" data-mode="edit">OPEN EDIT</button>
        </div>
      </section>`
            : `
      <section class="dir-b-module" aria-label="Past day readout">
        <div class="dir-b-plate">
          <span class="dir-b-mono">01 // READ ONLY</span>
          <span class="dir-b-mono">${escapeHtml(ctx.selectedDateLabel)}</span>
        </div>
        <div class="dir-b-module-body">
          <h2 class="dir-b-focus-title">${ctx.completion.doneCore}/${ctx.completion.coreCount} core logged</h2>
          <p class="dir-b-cue">Historical day. View only; sealed proof stays locked.</p>
        </div>
      </section>`;

  const carryNote =
    ctx.isToday && !ctx.completion.complete && ctx.missed.length > 0
      ? `<p class="dir-b-carry-bar dir-b-mono" role="status">${ctx.missed.length} BLOCK${ctx.missed.length === 1 ? "" : "S"} CARRIED · CHECK OR CARRY FORWARD · ZERO DEBT</p>`
      : "";

  const seqRows = ctx.blocks
    .map((b) => {
      const stateCls = b.done
        ? "is-done"
        : b.isFocus
          ? "is-focus"
          : b.isCarried
            ? "is-carried"
            : "";
      const tagText = b.done
        ? "DONE"
        : b.soft
          ? "SOFT"
          : b.isCarried
            ? "CARRY"
            : b.isFocus
              ? "NEXT"
              : "CORE";
      return `
        <li class="dir-b-seq-item ${stateCls}">
          <button type="button" class="dir-b-seq-btn ${stateCls}" data-action="toggle-block" data-id="${escapeHtml(b.id)}" data-date="${escapeHtml(ctx.selectedDate)}" aria-pressed="${b.done}"${ctx.canEdit ? "" : ' aria-disabled="true"'}>
            <span class="dir-b-seq-num dir-tabular">${escapeHtml(b.num)}</span>
            <span class="dir-b-check-box ${b.done ? "is-done" : ""}" aria-hidden="true">${b.done ? icon("check", "h-3.5 w-3.5") : ""}</span>
            <span class="min-w-0 flex-1 text-left">
              <span class="dir-b-seq-label">${escapeHtml(b.label)}</span>
              <span class="dir-b-seq-time dir-tabular">${escapeHtml(b.timeShort || "UNTIMED")}</span>
            </span>
            <span class="dir-b-seq-tag dir-b-mono">${tagText}</span>
          </button>
        </li>`;
    })
    .join("");

  const dayKeys = ctx.weekDays
    .map(
      (d) => `
        <button type="button" class="dir-b-day-key ${d.active ? "is-active" : ""} ${d.sealed ? "is-sealed" : ""}" data-action="select-date" data-date="${escapeHtml(d.key)}" data-day="${d.dow}" aria-pressed="${d.active}" aria-label="${escapeHtml(d.dayFull)} ${escapeHtml(d.dateNum)}${d.sealed ? ", sealed" : ""}${d.isToday ? ", today" : ""}">
          <span class="dir-b-day-short">${escapeHtml(d.dayShort.slice(0, 2).toUpperCase())}</span>
          <span class="dir-b-day-num dir-tabular">${escapeHtml(d.dayOfMonth)}</span>
        </button>`
    )
    .join("");

  return `
    <section class="screen dir-b-screen" data-dir-screen="b-today">
      <header class="dir-b-module dir-b-chassis-head">
        <div class="dir-b-plate">
          <span class="dir-b-mono">${ctx.isSample ? "UNIT // TODAY · SAMPLE" : "UNIT // TODAY"}</span>
          <span class="dir-b-mono">${escapeHtml(ctx.selectedDayShort.toUpperCase())} · ${escapeHtml(modeCode)}</span>
        </div>
        <div class="dir-b-head-row">
          <div class="min-w-0">
            <h1 class="dir-b-page-title">Today</h1>
            ${ctx.isSample ? `<p class="dir-b-sample-note">Sample day · Example data loaded. Create your blank track in Profile.</p>` : ""}
          </div>
          <div class="dir-b-head-actions">
            ${ctx.showTour ? `<button type="button" class="btn !min-h-11 !px-3 !text-xs" data-action="open-tips" data-track="today">Quick tour</button>` : ""}
            <button type="button" class="icon-btn shrink-0" data-action="today-mode" data-mode="edit" aria-label="Edit schedule">${icon("edit", "h-5 w-5")}</button>
          </div>
        </div>
        <div class="dir-b-readout-strip dir-tabular" role="group" aria-label="Day telemetry">
          <div class="dir-b-cell">
            <span class="dir-b-mono">RUN</span>
            <strong>${escapeHtml(ctx.runLabel)}</strong>
          </div>
          <div class="dir-b-cell">
            <span class="dir-b-mono">SEALED</span>
            <strong class="is-signal">${ctx.sealedTotal}</strong>
          </div>
          <div class="dir-b-cell">
            <span class="dir-b-mono">CORE</span>
            <strong>${ctx.completion.doneCore}/${ctx.completion.coreCount}</strong>
          </div>
          <div class="dir-b-cell">
            <span class="dir-b-mono">MODE</span>
            <strong>${escapeHtml(ctx.overrideText ? "SHIFT" : modeCode)}</strong>
          </div>
        </div>
      </header>

      ${renderFlash(ui.flash)}
      <p class="sr-only" data-direction-live aria-live="polite">${escapeHtml(ctx.liveAnnouncement)}</p>

      ${panel01}
      ${carryNote}
      ${ctx.coachHint ? renderCoachStrip(ctx.coachHint) : ""}

      <section class="dir-b-module" aria-label="Day selector and sequence">
        <div class="dir-b-plate">
          <span class="dir-b-mono">02 // SEQUENCE</span>
          <span class="dir-b-mono dir-tabular">${ctx.pct}% CORE</span>
        </div>
        <div class="dir-b-day-row-wrap">
          <div class="dir-b-day-grid" role="group" aria-label="This week">${dayKeys}</div>
          <div class="dir-b-date-jump">
            ${renderDateField({
              id: "today-date",
              name: "todayDate",
              value: ctx.selectedDate,
              action: "select-today-date",
              label: "Date",
            })}
          </div>
        </div>
        ${
          ctx.lockNote && !ctx.isFuture && !ctx.isPreStart
            ? `<p class="help-text dir-b-lock-note">${escapeHtml(ctx.lockNote)}</p>`
            : ""
        }
        ${
          ctx.blocks.length
            ? `<ol class="dir-b-seq-list">${seqRows}</ol>`
            : `<p class="dir-b-empty-seq">No modules scheduled for this date.</p>`
        }
      </section>

      ${ctx.nudgeHtml}
    </section>`;
}

export function renderProof(state, ui = {}) {
  const ctx = buildDirectionProofCtx(state, ui);
  const rows = ctx.recentDays
    .map(
      (d) => `
        <tr class="is-${d.statusKey}">
          <td class="dir-tabular">${escapeHtml(d.displayDate)}</td>
          <td>${escapeHtml(d.dayShort.toUpperCase())} · ${escapeHtml(d.modeLabel.toUpperCase())}</td>
          <td class="dir-tabular">${d.doneCore}/${d.coreCount}</td>
          <td class="dir-b-mono">${escapeHtml(d.statusTag.toUpperCase())}</td>
        </tr>`
    )
    .join("");

  return `
    <section class="screen dir-b-screen" data-dir-screen="b-proof">
      <header class="dir-b-module dir-b-chassis-head">
        <div class="dir-b-plate">
          <span class="dir-b-mono">${ctx.isSample ? "READOUT // PROOF · SAMPLE" : "READOUT // PROOF"}</span>
          <span class="dir-b-mono dir-tabular">${escapeHtml(ctx.runLabel)}</span>
        </div>
        <div class="dir-b-head-row">
          <div>
            <h1 class="dir-b-page-title">Proof</h1>
            <p class="dir-b-head-sub">Numeric record only. No decorative charts.</p>
          </div>
        </div>
      </header>

      <section class="dir-b-module" aria-label="Totals readout">
        <div class="dir-b-plate">
          <span class="dir-b-mono">01 // TOTALS</span>
          <span class="dir-b-mono">ACCUMULATED</span>
        </div>
        <div class="dir-b-readout-strip dir-tabular">
          <div class="dir-b-cell">
            <span class="dir-b-mono">SEALED</span>
            <strong class="is-signal">${ctx.sealedTotal}</strong>
          </div>
          <div class="dir-b-cell">
            <span class="dir-b-mono">STREAK</span>
            <strong>${ctx.streak}</strong>
          </div>
          <div class="dir-b-cell">
            <span class="dir-b-mono">WORKOUTS</span>
            <strong>${ctx.weekWorkouts}</strong>
          </div>
          <div class="dir-b-cell">
            <span class="dir-b-mono">VOL / WK</span>
            <strong>${escapeHtml(ctx.weekVol)}</strong>
          </div>
        </div>
      </section>

      <section class="dir-b-module" aria-label="Week split">
        <div class="dir-b-plate">
          <span class="dir-b-mono">02 // SPLIT</span>
          <span class="dir-b-mono">LONGEST ${ctx.longest}</span>
        </div>
        <div class="dir-b-split-body">
          <div class="dir-b-meter-row">
            <div class="dir-b-meter-head dir-tabular">
              <span class="dir-b-mono">BUILD</span>
              <strong>${escapeHtml(ctx.buildPctLabel)}</strong>
            </div>
            <div class="dir-b-meter-rail"><div class="dir-b-meter-fill is-build" style="width:${ctx.buildPctInt}%"></div></div>
          </div>
          <div class="dir-b-meter-row">
            <div class="dir-b-meter-head dir-tabular">
              <span class="dir-b-mono">REST / MAINTAIN</span>
              <strong>${escapeHtml(ctx.maintainPctLabel)}</strong>
            </div>
            <div class="dir-b-meter-rail"><div class="dir-b-meter-fill is-rest" style="width:${ctx.maintainPctInt}%"></div></div>
          </div>
        </div>
      </section>

      <section class="dir-b-module" aria-label="14 day readout log">
        <div class="dir-b-plate">
          <span class="dir-b-mono">03 // LOG 14D</span>
          <span class="dir-b-mono">STATUS MATRIX</span>
        </div>
        <div class="dir-b-table-wrap">
          <table class="dir-b-table">
            <thead>
              <tr>
                <th scope="col">Date</th>
                <th scope="col">Type</th>
                <th scope="col">Core</th>
                <th scope="col">Status</th>
              </tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
      </section>

      ${renderDay30ReviewModule(ctx)}

      <section class="dir-b-module" aria-label="Share proof">
        <div class="dir-b-plate">
          <span class="dir-b-mono">04 // EXPORT</span>
          <span class="dir-b-mono">PROOF CARD</span>
        </div>
        <div class="dir-b-module-body">
          <div class="segment mb-3" role="tablist" aria-label="Share range">
            <button type="button" class="segment-btn ${ctx.shareScope === "week" ? "is-active accent" : ""}" data-action="proof-share-scope" data-scope="week" role="tab" aria-selected="${ctx.shareScope === "week"}" tabindex="${ctx.shareScope === "week" ? "0" : "-1"}">This week</button>
            <button type="button" class="segment-btn ${ctx.shareScope === "month" ? "is-active accent" : ""}" data-action="proof-share-scope" data-scope="month" role="tab" aria-selected="${ctx.shareScope === "month"}" tabindex="${ctx.shareScope === "month" ? "0" : "-1"}">Last ${ctx.heatCount} days</button>
          </div>
          <button type="button" class="btn btn-primary w-full dir-b-action-key" data-action="share-progress" data-scope="${ctx.shareScope}">SHARE PROOF</button>
        </div>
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
    <div class="celebrate dir-b-celebrate" role="dialog" aria-modal="true" aria-label="Day sealed">
      <div class="dir-b-celebrate-card">
        <div class="dir-b-plate">
          <span class="dir-b-mono">STATUS // DAY SEALED</span>
          <span class="dir-b-mono">${escapeHtml(when)}</span>
        </div>
        <div class="dir-b-celebrate-body">
          <h2 class="dir-b-celebrate-title">Core locked.</h2>
          <div class="dir-b-readout-strip dir-tabular">
            <div class="dir-b-cell"><span class="dir-b-mono">CORE</span><strong class="is-signal">${payload?.doneCore || 0}/${payload?.coreCount || 0}</strong></div>
            <div class="dir-b-cell"><span class="dir-b-mono">DAY</span><strong>${dayNum}/${length}</strong></div>
            <div class="dir-b-cell"><span class="dir-b-mono">TOTAL</span><strong>${sealedTotal}</strong></div>
            <div class="dir-b-cell"><span class="dir-b-mono">RUN</span><strong>${streak}</strong></div>
          </div>
          ${
            tomorrow?.firstCue
              ? `<p class="dir-b-cue">NEXT (${escapeHtml(tomorrow.dayShort)}): ${escapeHtml(tomorrow.firstCue)}</p>`
              : ""
          }
          <div class="dir-b-celebrate-actions">
            <button type="button" class="btn btn-primary w-full gap-2 dir-b-action-key" data-action="share-progress" data-scope="sealed">${icon("proof", "h-5 w-5")} SHARE PROOF</button>
            <button type="button" class="btn w-full dir-b-key" data-action="dismiss-celebrate">KEEP MOVING</button>
          </div>
        </div>
      </div>
    </div>`;
}
