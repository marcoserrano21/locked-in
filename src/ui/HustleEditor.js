import { escapeHtml } from "./dom.js";
import { mergePlaybookFor } from "../hustle-playbook.js";
import { uid } from "../schedule.js";

const SCRIPT_KEYS = [
  { key: "warmDm", label: "Warm DM" },
  { key: "contraHeadline", label: "Contra headline" },
  { key: "socialPost", label: "Social post" },
  { key: "discoveryOpener", label: "Discovery opener" },
];

export function renderHustleEditorModal(state, ui) {
  const playbook = mergePlaybookFor(state);
  const tab = ui.hustleEditorTab || "brief";
  const tabs = [
    { id: "brief", label: "Brief" },
    { id: "flow", label: "Flow" },
    { id: "ramp", label: "Ramp" },
    { id: "scripts", label: "Scripts" },
  ];

  let body = "";
  if (tab === "brief") {
    const nicheVal = String(playbook.niche || "");
    const posVal = String(playbook.positioning || "");
    const moneyVal = String(playbook.moneyBlock || "");
    body = `
      <form class="space-y-3" data-action="save-hustle-brief">
        <div>
          <div class="mb-1 flex items-center justify-between gap-2">
            <label class="block help-text" for="h-niche">Niche</label>
            <span class="field-counter" data-counter-for="h-niche">${nicheVal.length}/120</span>
          </div>
          <input class="input" id="h-niche" name="niche" maxlength="120" placeholder="e.g. Web design for local cafes" value="${escapeHtml(nicheVal)}" />
        </div>
        <div>
          <div class="mb-1 flex items-center justify-between gap-2">
            <label class="block help-text" for="h-pos">Positioning</label>
            <span class="field-counter" data-counter-for="h-pos">${posVal.length}/240</span>
          </div>
          <textarea class="input min-h-[88px] py-3" id="h-pos" name="positioning" maxlength="240" placeholder="One clear promise of what you solve">${escapeHtml(posVal)}</textarea>
        </div>
        <div>
          <div class="mb-1 flex items-center justify-between gap-2">
            <label class="block help-text" for="h-money">Money block note</label>
            <span class="field-counter" data-counter-for="h-money">${moneyVal.length}/120</span>
          </div>
          <input class="input" id="h-money" name="moneyBlock" maxlength="120" placeholder="e.g. Monday 9-11am outreach block" value="${escapeHtml(moneyVal)}" />
        </div>
        <div>
          <label class="mb-1 block help-text" for="h-port">Portfolio URL</label>
          <input class="input" id="h-port" name="portfolioUrl" type="url" placeholder="https://..." value="${escapeHtml(state.settings?.portfolioUrl || "")}" />
        </div>
        <div>
          <label class="mb-1 block help-text" for="h-li">LinkedIn URL</label>
          <input class="input" id="h-li" name="linkedinUrl" type="url" placeholder="https://..." value="${escapeHtml(state.settings?.linkedinUrl || "")}" />
        </div>
        <button type="submit" class="btn btn-primary w-full">Save brief</button>
      </form>`;
  } else if (tab === "flow") {
    const rows = (playbook.weeklyFlow || [])
      .map(
        (f, i) => `
        <div class="plan-row !min-h-[5rem]">
          <p class="task-title !min-h-0">${escapeHtml(f.label)}</p>
          <p class="task-meta">${escapeHtml(f.detail || "")}</p>
          <div class="plan-actions mt-2">
            <button type="button" class="btn flex-1 !text-xs" data-action="hustle-flow-move" data-index="${i}" data-dir="-1" ${i === 0 ? "disabled" : ""}>Up</button>
            <button type="button" class="btn flex-1 !text-xs" data-action="hustle-flow-move" data-index="${i}" data-dir="1" ${i === playbook.weeklyFlow.length - 1 ? "disabled" : ""}>Down</button>
            <button type="button" class="btn btn-danger !text-xs" data-action="hustle-flow-delete" data-index="${i}">Delete</button>
          </div>
        </div>`
      )
      .join("");
    body = `
      <div class="space-y-2">${rows || `<p class="text-sm" style="color:var(--mute)">No flow items.</p>`}</div>
      <form class="mt-4 space-y-2" data-action="hustle-flow-add">
        <div>
          <div class="mb-1 flex items-center justify-between gap-2">
            <label class="block help-text" for="h-flow-label">Flow label <span class="field-req" aria-hidden="true">*</span></label>
            <span class="field-counter" data-counter-for="h-flow-label">0/100</span>
          </div>
          <input class="input" id="h-flow-label" name="label" maxlength="100" placeholder="e.g. Send 5 warm DMs" required />
        </div>
        <div>
          <div class="mb-1 flex items-center justify-between gap-2">
            <label class="block help-text" for="h-flow-detail">Detail (optional)</label>
            <span class="field-counter" data-counter-for="h-flow-detail">0/200</span>
          </div>
          <input class="input" id="h-flow-detail" name="detail" maxlength="200" placeholder="What done looks like" />
        </div>
        <button type="submit" class="btn btn-primary w-full">Add flow item</button>
      </form>`;
  } else if (tab === "ramp") {
    const rows = (playbook.ramp || [])
      .map(
        (w, i) => `
        <div class="rounded-2xl px-3 py-3" style="background:var(--bg-elev)">
          <div class="flex items-center justify-between gap-2 mb-2">
            <p class="text-sm font-semibold">${escapeHtml(w.label)}</p>
            <button type="button" class="btn btn-danger !text-xs !min-h-11" data-action="hustle-ramp-delete" data-index="${i}">Delete</button>
          </div>
          <ul class="space-y-1 text-sm" style="color:var(--text-soft)">
            ${(w.items || []).map((item) => `<li>${escapeHtml(item)}</li>`).join("")}
          </ul>
        </div>`
      )
      .join("");
    body = `
      <div class="space-y-2">${rows || `<p class="text-sm" style="color:var(--mute)">No ramp weeks.</p>`}</div>
      <form class="mt-4 space-y-2" data-action="hustle-ramp-add">
        <div>
          <label class="mb-1 block help-text" for="h-ramp-label">Week label <span class="field-req" aria-hidden="true">*</span></label>
          <input class="input" id="h-ramp-label" name="label" maxlength="80" placeholder="e.g. Week 1 · Setup" required />
        </div>
        <div>
          <label class="mb-1 block help-text" for="h-ramp-items">Checklist items <span class="field-req" aria-hidden="true">*</span></label>
          <textarea class="input min-h-[72px] py-3" id="h-ramp-items" name="items" maxlength="600" placeholder="One item per line" required></textarea>
        </div>
        <button type="submit" class="btn btn-primary w-full">Add ramp week</button>
      </form>`;
  } else {
    body = `
      <form class="space-y-3" data-action="save-hustle-scripts">
        ${SCRIPT_KEYS.map((s) => {
          const val = String(playbook.scripts?.[s.key] || "");
          return `
          <div>
            <div class="mb-1 flex items-center justify-between gap-2">
              <label class="block help-text" for="script-${s.key}">${escapeHtml(s.label)}</label>
              <span class="field-counter" data-counter-for="script-${s.key}">${val.length}/600</span>
            </div>
            <textarea class="input min-h-[96px] py-3" id="script-${s.key}" name="${s.key}" maxlength="600" placeholder="Write your reusable ${escapeHtml(s.label.toLowerCase())}">${escapeHtml(val)}</textarea>
          </div>`;
        }).join("")}
        <button type="submit" class="btn btn-primary w-full">Save scripts</button>
      </form>`;
  }

  return `
    <div class="modal-backdrop">
      <div class="modal-sheet modal-scroll-body hustle-editor-modal" role="dialog" aria-modal="true" aria-label="Edit command center" data-stop>
        <div class="flex items-center justify-between gap-2 shrink-0">
          <h2 class="display text-3xl">Edit command center</h2>
          <button type="button" class="btn !min-h-11 !px-3" data-action="close-modal">Close</button>
        </div>
        <div class="segment mt-4 shrink-0" role="tablist">
          ${tabs
            .map(
              (t) =>
                `<button type="button" class="segment-btn ${tab === t.id ? "is-active accent" : ""}" data-action="hustle-editor-tab" data-tab="${t.id}">${t.label}</button>`
            )
            .join("")}
        </div>
        <div class="modal-scroll-inner scroll-touch mt-4 space-y-3">${body}</div>
        <button type="button" class="btn w-full mt-3 shrink-0" data-action="close-modal">Done</button>
      </div>
    </div>
  `;
}

export function makeFlowItem(label, detail = "") {
  return {
    id: uid("flow"),
    label: String(label || "").trim(),
    detail: String(detail || "").trim(),
  };
}

export function makeRampWeek(label, items = []) {
  return {
    id: uid("ramp"),
    label: String(label || "").trim(),
    items: (items || []).map((x) => String(x).trim()).filter(Boolean),
  };
}
