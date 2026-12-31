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
 * Direction B: Signal Panel
 * Teenage Engineering-inspired seamed instrument panels with plain printed labels
 * and numbered keys + Bureau Borsche ruled index Proof.
 * Zero jargon or cosplay words; zero accent borders.
 */

export function renderEntry(_ui, _state, locationLike) {
  return `
    <section class="dir-b-entry" data-region="stranger-entry">
      <div class="dir-b-plate">
        <span class="dir-b-mono">LOCKED-IN</span>
        <span class="dir-b-mono">NO ACCOUNT · ON THIS DEVICE</span>
      </div>

      <div class="dir-b-hero-strip dir-tabular" aria-hidden="true">
        <div class="dir-b-hero-cell"><span class="dir-b-mono">01</span><strong>WAKE</strong></div>
        <div class="dir-b-hero-cell is-signal"><span class="dir-b-mono">02</span><strong>FOCUS</strong></div>
        <div class="dir-b-hero-cell"><span class="dir-b-mono">03</span><strong>TRAIN</strong></div>
        <div class="dir-b-hero-cell"><span class="dir-b-mono">04</span><strong>SEAL</strong></div>
      </div>

      <div class="dir-b-entry-body">
        <div class="dir-b-entry-hero">
          <h1 class="dir-b-entry-title">One next block. Check it. Seal the day.</h1>
          <p class="dir-b-entry-copy">Numbered blocks, a cue on each, one Check key. The last check seals the day.</p>
        </div>

        <div class="dir-b-spec-grid" aria-label="How it works">
          <article class="dir-b-spec-card">
            <p class="dir-b-mono">01 · CUE LINE</p>
            <h2>Trigger on the block</h2>
            <p>IF after coffee → THEN Deep work, printed on the block.</p>
          </article>
          <article class="dir-b-spec-card">
            <p class="dir-b-mono">02 · CARRY</p>
            <h2>No debt, no reset</h2>
            <p>Past-due blocks carry forward. Sealed days stay sealed.</p>
          </article>
          <article class="dir-b-spec-card">
            <p class="dir-b-mono">03 · REST SEAL</p>
            <h2>Rest seals too</h2>
            <p>A finished rest day seals like a build day.</p>
          </article>
        </div>

        <div class="dir-b-entry-keys">
          <button type="button" class="btn btn-primary w-full dir-b-key-primary" data-action="welcome-demo">See a sample day</button>
          <button type="button" class="btn w-full dir-b-key" data-action="welcome-start-setup">Set up my track</button>
          <button type="button" class="btn w-full dir-b-key" data-action="welcome-just-start">Start with starter blocks</button>
        </div>

        <p class="dir-b-entry-trust">No account. Stays on this device. Sample day is clearly labeled.</p>
        <div class="dir-b-entry-footer">
          <button type="button" class="dir-b-mono-link" data-action="open-privacy">PRIVACY &amp; DATA</button>
        </div>
        ${renderEntrySkeleton("b")}
      </div>

      <div class="dir-b-compare-wrap">
        ${renderDirectionCompareCards("b", locationLike)}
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
        <p class="dir-b-nav-brand">Locked-In</p>
        <p class="dir-b-nav-track">${escapeHtml(isSample ? "Signal Panel" : displayName || "My track")}</p>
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
  const modeCode = ctx.override
    ? ctx.override.type === "work"
      ? "WORK"
      : "OFF"
    : ctx.isRestDay
      ? "REST"
      : "BUILD";
  const dayStatus = ctx.overrideText
    ? ctx.overrideText
    : ctx.completion.complete
      ? `${ctx.isRestDay ? "Rest day" : "Build day"} · Sealed`
      : ctx.canEdit && ctx.left > 0
        ? `${ctx.isRestDay ? "Rest day" : "Build day"} · ${ctx.left} to seal`
        : ctx.isRestDay
          ? "Rest day"
          : "Build day";

  const dayKeys = ctx.weekDays
    .map(
      (d) => `
        <button type="button" class="dir-b-day-key ${d.active ? "is-active" : ""} ${d.sealed ? "is-sealed" : ""}" data-action="select-date" data-date="${escapeHtml(d.key)}" data-day="${d.dow}" aria-pressed="${d.active}" aria-label="${escapeHtml(d.dayFull)} ${escapeHtml(d.dateNum)}${d.sealed ? ", sealed" : ""}${d.isToday ? ", today" : ""}">
          <span class="dir-b-day-short">${escapeHtml(d.dayShort.slice(0, 2).toUpperCase())}</span>
          <span class="dir-b-day-num dir-tabular">${escapeHtml(d.dayOfMonth)}</span>
        </button>`
    )
    .join("");

  const statusBay = ctx.isFuture
    ? `
      <div class="dir-b-status-bay" aria-label="Future day preview">
        <p class="dir-b-mono">PREVIEW · ${escapeHtml(ctx.selectedDateLabel)}</p>
        <h2 class="dir-b-focus-title">${escapeHtml(ctx.selectedDayFull)} ${escapeHtml(ctx.selectedDateLabel)}</h2>
        <p class="dir-b-cue">Checks unlock that day.</p>
      </div>`
    : ctx.isPreStart
      ? `
      <div class="dir-b-status-bay" aria-label="Pre-start day">
        <p class="dir-b-mono">NOT STARTED</p>
        <h2 class="dir-b-focus-title">Starts ${escapeHtml(formatDisplayDate(state.challenge?.startDate || ctx.selectedDate))}</h2>
        <p class="dir-b-cue">View only until then.</p>
      </div>`
      : ctx.completion.complete && (ctx.isToday || ctx.canEdit)
        ? `
      <div class="dir-b-status-bay is-sealed" aria-label="Day sealed">
        <div class="dir-b-active-top">
          <span class="dir-b-led is-active" aria-hidden="true"></span>
          <span class="dir-b-mono">DAY SEALED · ${ctx.isRestDay ? "REST" : "BUILD"}</span>
        </div>
        <h2 class="dir-b-focus-title">${ctx.completion.doneCore}/${ctx.completion.coreCount} core</h2>
        <p class="dir-b-cue">${
          ctx.tomorrowSummary.firstCue
            ? `TOMORROW: ${escapeHtml(ctx.tomorrowSummary.firstCue)}`
            : `TOMORROW: ${escapeHtml(ctx.tomorrowSummary.modeLabel)}`
        }</p>
        <p class="dir-check-helper">Uncheck a core block to reopen.</p>
        <button type="button" class="btn btn-primary w-full dir-b-action-key" data-action="share-progress" data-scope="day">SHARE TODAY'S PROOF</button>
      </div>`
        : !ctx.blocks.length
          ? `
      <div class="dir-b-status-bay" aria-label="No blocks">
        <p class="dir-b-mono">NO BLOCKS</p>
        <h2 class="dir-b-focus-title">No blocks today</h2>
        <p class="dir-b-cue">Add core blocks in Edit.</p>
        <button type="button" class="btn btn-primary w-full dir-b-action-key" data-action="today-mode" data-mode="edit">OPEN EDIT</button>
      </div>`
          : ctx.isPastLocked
            ? `
      <div class="dir-b-status-bay" aria-label="Past day">
        <p class="dir-b-mono">PAST DAY · ${escapeHtml(ctx.selectedDateLabel)}</p>
        <h2 class="dir-b-focus-title">${ctx.completion.doneCore}/${ctx.completion.coreCount} core</h2>
        <p class="dir-b-cue">View only. Sealed days stay in Proof.</p>
      </div>`
            : "";

  const carryNote =
    ctx.isToday && !ctx.completion.complete && ctx.missed.length > 0
      ? `<p class="dir-b-carry-bar dir-b-mono" role="status">${ctx.missed.length} CARRIED · CHECK WHEN DONE, OR LEAVE CARRIED · NO DEBT</p>`
      : "";

  const keypadItems = [];
  let halfRun = 0;
  for (const b of ctx.blocks) {
    const isActiveBay = b.isFocus && ctx.canEdit && !ctx.completion.complete;
    if (isActiveBay) {
      if (halfRun % 2 === 1) {
        keypadItems.push(`<li class="dir-b-keycap-blank" aria-hidden="true"></li>`);
      }
      halfRun = 0;
      keypadItems.push(`
        <li class="dir-b-seq-item dir-b-keycap-active">
          <div class="dir-b-active-top">
            <span class="dir-b-keycap-num dir-tabular">${escapeHtml(b.num)}</span>
            <span class="dir-b-led is-active" aria-hidden="true"></span>
            <span class="dir-b-mono">${ctx.mode === "catchup" ? "CARRIED" : "NEXT"}</span>
          </div>
          <h2 class="dir-b-focus-title">${escapeHtml(b.label)}</h2>
          <p class="dir-b-cue">${escapeHtml(b.cueLine)}</p>
          <button type="button" class="btn btn-primary w-full dir-b-action-key" data-action="toggle-block" data-id="${escapeHtml(b.id)}" data-date="${escapeHtml(ctx.selectedDate)}" data-source="header" data-morph-check data-will-seal="${ctx.isLastCore}">
            ${escapeHtml(ctx.primaryCheckLabelUpper)}
          </button>
          ${ctx.primaryCheckHelper ? `<p class="dir-check-helper">${escapeHtml(ctx.primaryCheckHelper)}</p>` : ""}
        </li>`);
      continue;
    }

    halfRun += 1;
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
        ? "OPTIONAL"
        : b.isCarried
          ? "CARRIED"
          : b.isFocus
            ? "NEXT"
            : "";
    keypadItems.push(`
        <li class="dir-b-seq-item dir-b-keycap ${stateCls}">
          <button type="button" class="dir-b-seq-btn dir-b-keycap-btn ${stateCls}" data-action="toggle-block" data-id="${escapeHtml(b.id)}" data-date="${escapeHtml(ctx.selectedDate)}" aria-pressed="${b.done}"${ctx.canEdit ? "" : ' aria-disabled="true"'}>
            <span class="dir-b-keycap-head">
              <span class="dir-b-seq-num dir-tabular">${escapeHtml(b.num)}</span>
              <span class="dir-b-keycap-meta">
                ${tagText ? `<span class="dir-b-seq-tag dir-b-mono">${tagText}</span>` : ""}
                <span class="dir-b-check-box ${b.done ? "is-done" : ""}" aria-hidden="true">${b.done ? icon("check", "h-3.5 w-3.5") : ""}</span>
              </span>
            </span>
            <span class="dir-b-seq-label">${escapeHtml(b.label)}</span>
            <span class="dir-b-seq-time dir-tabular">${escapeHtml(b.timeShort || "ANYTIME")}</span>
          </button>
        </li>`);
  }
  if (halfRun % 2 === 1) {
    keypadItems.push(`<li class="dir-b-keycap-blank" aria-hidden="true"></li>`);
  }
  const seqRows = keypadItems.join("");

  return `
    <section class="screen dir-b-screen" data-dir-screen="b-today">
      <div class="dir-b-chassis">
        <header class="dir-b-chassis-head">
          <div class="dir-b-plate">
            <span class="dir-b-mono dir-tabular">${escapeHtml(ctx.selectedDateLabel)}</span>
            <span class="dir-b-mono">${escapeHtml(ctx.selectedDayShort.toUpperCase())} · ${escapeHtml(modeCode)}</span>
          </div>
          <div class="dir-b-head-row">
            <div class="min-w-0">
              <h1 class="dir-b-page-title">Today</h1>
              <p class="dir-b-head-sub">${escapeHtml(dayStatus)}</p>
            </div>
            <div class="dir-b-head-actions">
              ${ctx.showTour ? `<button type="button" class="btn !min-h-11 !px-3 !text-xs" data-action="open-tips" data-track="today">Quick tour</button>` : ""}
              <button type="button" class="icon-btn shrink-0" data-action="today-mode" data-mode="edit" aria-label="Edit schedule">${icon("edit", "h-5 w-5")}</button>
            </div>
          </div>
          <div class="dir-b-readout-strip is-compact dir-tabular" role="group" aria-label="Day totals">
            <div class="dir-b-cell">
              <span class="dir-b-mono">DAY</span>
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
          </div>
          ${ctx.isSample ? `<div class="dir-b-sample-strip"><p class="dir-b-sample-note">Sample data. Start your own track in Profile.</p></div>` : ""}
        </header>

        ${renderFlash(ui.flash)}
        <p class="sr-only" data-direction-live aria-live="polite">${escapeHtml(ctx.liveAnnouncement)}</p>

        <section class="dir-b-deck" aria-label="Block keypad">
          ${statusBay}
          ${carryNote}
          ${
            ctx.lockNote && !ctx.isFuture && !ctx.isPreStart
              ? `<p class="help-text dir-b-lock-note">${escapeHtml(ctx.lockNote)}</p>`
              : ""
          }
          ${
            ctx.blocks.length
              ? `<ol class="dir-b-seq-list dir-b-keypad">${seqRows}</ol>`
              : ""
          }
        </section>

        <div class="dir-b-day-row-wrap" aria-label="Week and date">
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
      </div>

      ${ctx.coachHint ? renderCoachStrip(ctx.coachHint) : ""}
      ${ctx.nudgeHtml}
    </section>`;
}

export function renderProof(state, ui = {}) {
  const ctx = buildDirectionProofCtx(state, ui);
  const rows = ctx.recentDays
    .map(
      (d, idx) => `
        <tr class="is-${d.statusKey}">
          <td class="dir-tabular dir-b-mono dir-b-col-idx">${String(idx + 1).padStart(2, "0")}</td>
          <td class="dir-tabular">${escapeHtml(d.displayDate)}</td>
          <td>${escapeHtml(d.dayShort.toUpperCase())} · ${escapeHtml(d.modeLabel.toUpperCase())}</td>
          <td class="dir-tabular">${d.doneCore}/${d.coreCount}</td>
          <td class="dir-b-mono dir-b-col-status">${escapeHtml(d.statusTag.toUpperCase())}</td>
        </tr>`
    )
    .join("");

  const shareCtaLabel =
    ctx.shareScope === "month"
      ? `SHARE ${ctx.heatCount}-DAY PROOF`
      : "SHARE WEEK PROOF";

  return `
    <section class="screen dir-b-screen" data-dir-screen="b-proof">
      <header class="dir-b-module dir-b-chassis-head">
        <div class="dir-b-plate">
          <span class="dir-b-mono">RECORD</span>
          <span class="dir-b-mono dir-tabular">${escapeHtml(ctx.runLabel.toUpperCase())}</span>
        </div>
        <div class="dir-b-head-row">
          <div>
            <h1 class="dir-b-page-title">Proof</h1>
            <p class="dir-b-head-sub">Sealed days, streak, and the last 14 days.</p>
            ${ctx.isSample ? `<p class="dir-b-sample-note">Sample data. Start your own track in Profile.</p>` : ""}
          </div>
        </div>
      </header>

      <section class="dir-b-module" aria-label="Last 14 days">
        <div class="dir-b-plate">
          <span class="dir-b-mono">01 · LAST 14 DAYS</span>
          <span class="dir-b-mono dir-tabular">SEALED ${ctx.sealedTotal} · STREAK ${ctx.streak}</span>
        </div>
        <div class="dir-b-table-wrap">
          <table class="dir-b-table">
            <thead>
              <tr>
                <th scope="col" class="dir-b-col-idx">#</th>
                <th scope="col">Date</th>
                <th scope="col">Type</th>
                <th scope="col">Core</th>
                <th scope="col" class="dir-b-col-status">Status</th>
              </tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
        <dl class="dir-b-summary-index dir-tabular" aria-label="Proof totals">
          <div class="dir-b-summary-row"><dt class="dir-b-mono">SEALED DAYS</dt><dd class="is-signal">${ctx.sealedTotal}</dd></div>
          <div class="dir-b-summary-row"><dt class="dir-b-mono">STREAK</dt><dd>${ctx.streak} · LONGEST ${ctx.longest}</dd></div>
          <div class="dir-b-summary-row"><dt class="dir-b-mono">WORKOUTS / WK</dt><dd>${ctx.weekWorkouts} · ${escapeHtml(ctx.weekVol)}</dd></div>
          <div class="dir-b-summary-row"><dt class="dir-b-mono">BUILD / REST SEALED</dt><dd>${escapeHtml(ctx.buildPctLabel)} / ${escapeHtml(ctx.maintainPctLabel)}</dd></div>
        </dl>
      </section>

      ${renderDay30ReviewModule(ctx)}

      <section class="dir-b-module" aria-label="Share proof">
        <div class="dir-b-plate">
          <span class="dir-b-mono">02 · SHARE</span>
          <span class="dir-b-mono">PROOF CARD</span>
        </div>
        <div class="dir-b-module-body">
          <div class="segment mb-3" role="tablist" aria-label="Share range">
            <button type="button" class="segment-btn ${ctx.shareScope === "week" ? "is-active accent" : ""}" data-action="proof-share-scope" data-scope="week" role="tab" aria-selected="${ctx.shareScope === "week"}" tabindex="${ctx.shareScope === "week" ? "0" : "-1"}">This week</button>
            <button type="button" class="segment-btn ${ctx.shareScope === "month" ? "is-active accent" : ""}" data-action="proof-share-scope" data-scope="month" role="tab" aria-selected="${ctx.shareScope === "month"}" tabindex="${ctx.shareScope === "month" ? "0" : "-1"}">Last ${ctx.heatCount} days</button>
          </div>
          <button type="button" class="btn btn-primary w-full dir-b-action-key" data-action="share-progress" data-scope="${ctx.shareScope}">${escapeHtml(shareCtaLabel)}</button>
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
    <div class="celebrate dir-b-celebrate" role="dialog" aria-modal="true" aria-labelledby="modal-title-celebrate-b">
      <div class="dir-b-celebrate-card">
        <div class="modal-head dir-b-plate">
          <h2 id="modal-title-celebrate-b" class="dir-b-mono">DAY SEALED</h2>
          <span class="dir-b-mono">${escapeHtml(when)}</span>
        </div>
        <div class="modal-body modal-scroll-inner scroll-touch dir-b-celebrate-body">
          <div class="dir-b-readout-strip dir-tabular">
            <div class="dir-b-cell"><span class="dir-b-mono">CORE</span><strong class="is-signal">${payload?.doneCore || 0}/${payload?.coreCount || 0}</strong></div>
            <div class="dir-b-cell"><span class="dir-b-mono">DAY</span><strong>${dayNum}/${length}</strong></div>
            <div class="dir-b-cell"><span class="dir-b-mono">SEALED</span><strong>${sealedTotal}</strong></div>
            <div class="dir-b-cell"><span class="dir-b-mono">STREAK</span><strong>${streak}</strong></div>
          </div>
          <p class="dir-b-cue">${
            tomorrow?.firstCue
              ? `TOMORROW: ${escapeHtml(tomorrow.firstCue)}`
              : "PROOF SAVED"
          }</p>
          <p class="dir-check-helper">Uncheck a core block to reopen today.</p>
        </div>
        <div class="modal-footer dir-b-celebrate-actions">
          <button type="button" class="btn btn-primary w-full gap-2 dir-b-action-key" data-action="share-progress" data-scope="sealed">${icon("proof", "h-5 w-5")} SHARE TODAY'S PROOF</button>
          <button type="button" class="btn w-full dir-b-key" data-action="dismiss-celebrate">DONE</button>
        </div>
      </div>
    </div>`;
}
