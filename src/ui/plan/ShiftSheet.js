import { DAY_NAMES } from "../../schedule.js";
import { formatDisplayDate } from "../../dates.js";
import { escapeHtml } from "../dom.js";

export function renderWeekGrid(week, state, selectedDate) {
  return `
    <div class="week-grid" role="group" aria-label="Week schedule">
      ${week
        .map((key) => {
          const dow = new Date(`${key}T12:00:00`).getDay();
          const ov = state.workOverrides?.[key];
          const status = ov?.type === "work" ? "Work" : ov?.type === "off" ? "Off" : "Template";
          const cls = ov?.type === "work" ? "is-work" : ov?.type === "off" ? "is-off" : "is-template";
          const active = key === selectedDate;
          return `
            <button type="button" class="week-grid-cell ${cls} ${active ? "is-active" : ""}" data-action="pick-shift-day" data-date="${key}" aria-pressed="${active}">
              <div class="text-[10px] font-semibold">${DAY_NAMES[dow]}</div>
              <div class="text-[10px] mt-1 opacity-80">${formatDisplayDate(key).slice(0, 5)}</div>
              <div class="text-[10px] mt-1 font-bold">${status}</div>
            </button>`;
        })
        .join("")}
    </div>
  `;
}

export function renderShiftSheet(ui, state) {
  const date = ui.shiftSheetDate || ui.overrideDate || "";
  const ov = state.workOverrides?.[date];
  const type = ui.shiftSheetType || ov?.type || "work";
  return `
    <div class="modal-backdrop">
      <div class="modal-sheet" role="dialog" aria-modal="true" aria-labelledby="modal-title-shift-sheet" data-stop>
        <div class="modal-head">
          <h2 id="modal-title-shift-sheet" class="display text-3xl">${formatDisplayDate(date)}</h2>
        </div>
        <form class="modal-form" data-action="override-form">
          <div class="modal-body modal-scroll-inner scroll-touch mt-3 space-y-3">
            <input type="hidden" name="date" value="${escapeHtml(date)}" />
            <div class="segment" role="group" aria-label="Shift type">
              <button type="button" class="segment-btn ${type === "work" ? "is-active accent" : ""}" data-action="shift-type-pick" data-type="work" aria-pressed="${type === "work"}">Work</button>
              <button type="button" class="segment-btn ${type === "off" ? "is-active accent" : ""}" data-action="shift-type-pick" data-type="off" aria-pressed="${type === "off"}">Off</button>
            </div>
            <input type="hidden" name="type" id="shift-type" value="${type}" />
            <div class="flex gap-2">
              <div class="flex-1">
                <label class="mb-1 block help-text" for="shift-start">Start</label>
                <input class="input" id="shift-start" name="start" placeholder="10:00 AM" value="${escapeHtml(ov?.start || "")}" />
              </div>
              <div class="flex-1">
                <label class="mb-1 block help-text" for="shift-end">End</label>
                <input class="input" id="shift-end" name="end" placeholder="6:30 PM" value="${escapeHtml(ov?.end || "")}" />
              </div>
            </div>
            <div>
              <label class="mb-1 block help-text" for="shift-note">Note (optional)</label>
              <input class="input" id="shift-note" name="note" placeholder="Anything to remember" value="${escapeHtml(ov?.note || "")}" />
            </div>
          </div>
          <div class="modal-footer">
            <div class="modal-footer-row">
              <button type="button" class="btn" data-action="close-modal">Cancel</button>
              <button type="submit" class="btn btn-primary">Save shift</button>
            </div>
            <button type="button" class="btn w-full" data-action="clear-override" data-date="${escapeHtml(date)}">Clear shift</button>
          </div>
        </form>
      </div>
    </div>
  `;
}
