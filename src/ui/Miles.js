import { CHALLENGE_META } from "../schedule.js";
import { ratePerMile, totalEarnings, totalMiles } from "../uber.js";
import { formatDisplayDate, todayKey } from "../dates.js";
import { escapeHtml, icon } from "./dom.js";
import { paginate, renderPager } from "./Pagination.js";
import { renderDateField } from "./DatePicker.js";
import { tabLabelFor } from "./Nav.js";

function isHoursMode(state) {
  if (state?.preset === "marco") return false;
  return state?.settings?.moneyMode !== "miles";
}

export function renderMiles(state, ui = {}) {
  const miles = totalMiles(state);
  const earn = totalEarnings(state);
  const cap = state.settings.uberCap || CHALLENGE_META.uberCap;
  const soft = state.settings.uberSoftStop || CHALLENGE_META.uberSoftStop;
  const remaining = Math.max(0, cap - miles);
  const rate = ratePerMile(state).toFixed(2);
  const fill = Math.min(100, (100 * miles) / cap);
  const softPct = Math.min(100, (100 * soft) / cap);
  const overSoft = miles >= soft;
  const overCap = miles > cap;
  const fillClass = overCap ? "danger" : overSoft ? "warn" : "";
  const hoursMode = isHoursMode(state);
  const unitShort = hoursMode ? "hr" : "mi";
  const unitLabel = hoursMode ? "hours" : "miles used";
  const rateLabel = hoursMode ? `~$${rate}/hr` : `~$${rate}/mi`;
  const remainLabel = hoursMode
    ? `${remaining} hours remaining · target limit ${soft}`
    : `${remaining} miles remaining · target limit ${soft}`;
  const overLabel = hoursMode
    ? `${soft} hours reached. Stop and review your numbers.`
    : `${soft} miles reached. Stop and review your numbers.`;

  const all = (state.uberLog || []).slice().reverse();
  const { items: pageRows, page, totalPages } = paginate(all, ui.milesPage || 0);

  const rows = pageRows
    .map(
      (e) => `
      <div class="task-row !grid-cols-[1fr_auto]">
        <div>
          <p class="task-title !min-h-0">${formatDisplayDate(e.date)}</p>
          <div class="task-meta"><span>${escapeHtml(e.miles)} ${unitShort}</span><span>$${escapeHtml(e.earnings)}</span></div>
        </div>
        <div class="flex items-center gap-1">
          <button type="button" class="btn !min-h-11 !min-w-11 !px-0" data-action="edit-uber" data-id="${escapeHtml(e.id)}" aria-label="Edit session">${icon("edit", "h-4 w-4")}</button>
          <button type="button" class="btn !min-h-11 !min-w-11 !px-0" data-action="delete-uber" data-id="${escapeHtml(e.id)}" aria-label="Delete session">${icon("trash", "h-4 w-4")}</button>
        </div>
      </div>`
    )
    .join("");

  const isSample = state.preset === "marco";
  const title = tabLabelFor("miles", state);
  const eyebrow = isSample ? "Side income · Sample" : "Side income";
  const subtitle = isSample
    ? "Track sessions against a target limit and hard cap."
    : `${state.settings?.moneyLabel || "Side income"}. Track sessions against a target limit and hard cap.`;

  return `
    <section class="screen">
      <header class="page-header">
        <p class="eyebrow">${escapeHtml(eyebrow)}</p>
        <h1 class="display">${escapeHtml(title)}</h1>
        <p class="mt-2 text-sm" style="color:var(--header-soft)">
          ${escapeHtml(subtitle)}
        </p>
      </header>

      <section class="panel grid grid-cols-2 gap-4">
        <div>
          <p class="help-text">${escapeHtml(unitLabel)}</p>
          <p class="display text-4xl" style="color:${overCap ? "var(--danger)" : overSoft ? "var(--maintain)" : "var(--text)"}">${miles}</p>
          <p class="help-text">of ${cap} cap</p>
        </div>
        <div>
          <p class="help-text">earnings</p>
          <p class="display text-4xl">$${earn}</p>
          <p class="help-text">${escapeHtml(rateLabel)}</p>
        </div>
      </section>

      <section class="panel">
        <div class="relative">
          <div class="day-rail h-2"><div class="day-rail-fill ${fillClass}" style="width:${fill}%"></div></div>
          <div class="pointer-events-none absolute top-0 h-2 w-0.5" style="left:${softPct}%;background:var(--maintain)"></div>
        </div>
        <p class="mt-2 text-sm" style="color:var(--mute)">${escapeHtml(remainLabel)}</p>
        ${overSoft ? `<p class="mt-2 text-sm" style="color:var(--maintain)">${escapeHtml(overLabel)}</p>` : ""}
      </section>

      <section class="panel">
        <div class="mb-3 flex items-center justify-between gap-2">
          <p class="eyebrow mb-0">Sessions</p>
          <button type="button" class="btn btn-primary gap-2 !min-h-11" data-action="add-uber">
            ${icon("plus", "h-4 w-4")} Add session
          </button>
        </div>
        ${rows || `<p class="py-5 text-sm" style="color:var(--mute)">No sessions logged yet.</p>`}
        ${renderPager(page, totalPages, "miles")}
      </section>
    </section>
  `;
}

export function renderUberEditorModal(ui, state) {
  const draft = ui.editingUber || {
    id: "",
    date: todayKey(),
    miles: "",
    earnings: "",
  };
  const isNew = !draft.id;
  const hoursMode = isHoursMode(state);
  const qtyLabel = hoursMode ? "Hours" : "Miles";
  const qtyPlaceholder = hoursMode ? "e.g. 3.5" : "e.g. 28";
  const moneyLabel = hoursMode ? "Earnings ($)" : "Earnings ($)";
  const canSave = Number(draft.miles) > 0;
  const missingHint = `Enter ${hoursMode ? "hours" : "miles"} greater than 0 to save.`;
  return `
    <div class="modal-backdrop">
      <div class="modal-sheet" role="dialog" aria-modal="true" aria-labelledby="modal-title-uber-editor" data-stop>
        <div class="modal-head">
          <h2 id="modal-title-uber-editor" class="display text-3xl">${isNew ? "Add session" : "Edit session"}</h2>
        </div>
        <form class="modal-form" data-action="save-uber">
          <div class="modal-body modal-scroll-inner scroll-touch mt-3 space-y-3">
            <input type="hidden" name="id" value="${escapeHtml(draft.id || "")}" />
            ${renderDateField({
              id: "uber-date",
              name: "date",
              value: draft.date || todayKey(),
              required: true,
              label: "Date *",
            })}
            <div class="flex gap-2">
              <div class="flex-1">
                <label class="mb-1 block help-text" for="uber-miles">${escapeHtml(qtyLabel)} <span class="field-req" aria-hidden="true">*</span></label>
                <input class="input" id="uber-miles" name="miles" type="number" inputmode="decimal" min="0.1" step="0.1" required placeholder="${qtyPlaceholder}" value="${escapeHtml(draft.miles ?? "")}" />
              </div>
              <div class="flex-1">
                <label class="mb-1 block help-text" for="uber-earn">${escapeHtml(moneyLabel)}</label>
                <input class="input" id="uber-earn" name="earnings" type="number" inputmode="decimal" min="0" step="0.01" placeholder="e.g. 65.00" value="${escapeHtml(draft.earnings ?? "")}" />
              </div>
            </div>
          </div>
          <div class="modal-footer">
            <p class="form-missing-hint modal-hint-slot" data-missing-hint ${canSave ? "hidden" : ""}>${escapeHtml(missingHint)}</p>
            <div class="modal-footer-row">
              <button type="button" class="btn" data-action="close-modal">Cancel</button>
              <button type="submit" class="btn btn-primary" ${canSave ? "" : "disabled"}>Save</button>
            </div>
            ${!isNew ? `<button type="button" class="btn btn-danger w-full" data-action="delete-uber" data-id="${escapeHtml(draft.id)}">Delete</button>` : ""}
          </div>
        </form>
      </div>
    </div>
  `;
}
