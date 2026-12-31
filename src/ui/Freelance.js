import playbookSeed from "../../content/freelance.playbook.json" with { type: "json" };
import { mergePlaybookFor } from "../hustle-playbook.js";
import { hustleModeConfig } from "../hustle-packs.js";
import { formatDisplayDate, todayKey } from "../dates.js";
import { escapeHtml, icon } from "./dom.js";
import { renderDateField } from "./DatePicker.js";
import { renderFitness } from "./Fitness.js";
import { surfaceModules } from "../modules.js";
import { paginate, renderPager } from "./Pagination.js";

const HUSTLE_TABS = [
  { id: "flow", label: "Steps", aria: "Weekly steps", help: "Do these steps each week. Check one off when it is done." },
  { id: "ramp", label: "Weeks", aria: "First 4 weeks", help: "Build up over 4 weeks, one focus per week." },
  { id: "scripts", label: "Scripts", aria: "Scripts to copy", help: "Copy a message, then send it your way." },
  { id: "log", label: "Log", aria: "Log", help: "Track each touch and what happened next." },
];

const VIEW_TABS = [
  { id: "fitness", label: "Fitness" },
  { id: "hustle", label: "Hustle" },
];

function weekKeys() {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() - d.getDay());
  return Array.from({ length: 7 }, (_, i) => {
    const x = new Date(d);
    x.setDate(d.getDate() + i);
    const y = x.getFullYear();
    const m = String(x.getMonth() + 1).padStart(2, "0");
    const day = String(x.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  });
}

function progressRail(done, total, label) {
  const pct = total ? Math.round((done / total) * 100) : 0;
  return `
    <div>
      <div class="mb-1 flex justify-between text-[11px]">
        <span style="color:var(--mute)">${escapeHtml(label)}</span>
        <span style="color:var(--text-soft)">${done}/${total}</span>
      </div>
      <div class="day-rail"><div class="day-rail-fill" style="width:${pct}%"></div></div>
    </div>
  `;
}

function renderHustlePanel(state, ui) {
  const playbook = mergePlaybookFor(state);
  const cfg = hustleModeConfig(state.settings?.hustleMode);
  const modeToggle = `
    <div class="segment mb-3" role="group" aria-label="Hustle mode">
      <button type="button" class="segment-btn ${cfg.id === "outreach" ? "is-active accent" : ""}" data-action="set-hustle-mode" data-mode="outreach" aria-pressed="${cfg.id === "outreach"}">Outreach</button>
      <button type="button" class="segment-btn ${cfg.id === "creator" ? "is-active accent" : ""}" data-action="set-hustle-mode" data-mode="creator" aria-pressed="${cfg.id === "creator"}">Creator</button>
    </div>`;

  // No niche yet means a blank playbook (guests start empty). Don't render
  // the stats and panels around nothing - point at the editor or optional starter.
  if (!playbook.niche?.trim()) {
    return `
    ${modeToggle}
    <section class="panel space-y-3">
      <p class="eyebrow">${escapeHtml(cfg.modeLabel)}</p>
      <p class="text-sm font-semibold">${escapeHtml(cfg.emptyTitle)}</p>
      <p class="text-sm" style="color:var(--mute)">${escapeHtml(cfg.emptyBody)}</p>
      <button type="button" class="btn btn-primary w-full" data-action="open-hustle-editor">${escapeHtml(cfg.emptyCta)}</button>
      <button type="button" class="btn w-full" data-action="load-hustle-starter" data-pack="${escapeHtml(cfg.starterPackId)}">${escapeHtml(cfg.starterLabel)}</button>
    </section>
  `;
  }
  const log = state.outreachLog || [];
  const checks = state.hustleChecks || {};
  const tab = ui.hustleTab || "flow";
  const settings = state.settings || {};
  const keysThisWeek = weekKeys();
  const thisWeek = log.filter((e) => keysThisWeek.includes(e.date));
  const sent = thisWeek.length;
  const replies = thisWeek.filter((e) => cfg.progressStatuses.includes(e.status)).length;
  const won = log.filter((e) => cfg.wonStatuses.includes(e.status)).length;
  const flowDone = playbook.weeklyFlow.filter((f) => checks[f.id]).length;
  const rampDone = playbook.ramp.filter((w) => checks[w.id]).length;
  const portfolio = settings.portfolioUrl || playbook.proofPrimary.links.portfolio;
  const linkedin = settings.linkedinUrl || playbook.proofPrimary.links.linkedin;

  const tabBar = `
    <div class="segment" role="group" aria-label="Hustle sections">
      ${HUSTLE_TABS.map(
        (t) =>
          `<button type="button" class="segment-btn ${tab === t.id ? "is-active accent" : ""}" data-action="hustle-tab" data-tab="${t.id}" aria-pressed="${tab === t.id}" aria-label="${t.aria}">${t.label}</button>`
      ).join("")}
    </div>
  `;

  let panel = "";

  if (tab === "flow") {
    const flow = playbook.weeklyFlow
      .map(
        (f) => `
        <button type="button" class="plan-row !min-h-[5.75rem] w-full text-left" data-action="toggle-hustle" data-id="${escapeHtml(f.id)}">
          <div class="flex items-start gap-3">
            <span class="check ${checks[f.id] ? "is-done" : ""}" aria-hidden="true">${checks[f.id] ? icon("check", "h-4 w-4") : ""}</span>
            <div class="min-w-0">
              <p class="task-title !min-h-0">${escapeHtml(f.label)}</p>
              <p class="task-meta">${escapeHtml(f.detail)}</p>
            </div>
          </div>
        </button>`
      )
      .join("");
    panel = `
      <section class="panel">
        <div class="mb-3 flex items-center justify-between gap-2">
          <p class="eyebrow mb-0">This week's steps</p>
          <span class="text-xs" style="color:var(--mute)">${flowDone}/${playbook.weeklyFlow.length}</span>
        </div>
        <p class="mb-3 text-xs" style="color:var(--mute)">${escapeHtml(playbook.moneyBlock)}</p>
        <div class="space-y-2">${flow}</div>
      </section>`;
  } else if (tab === "ramp") {
    const ramp = playbook.ramp
      .map(
        (w) => `
        <div class="rounded-2xl px-3 py-3" style="background:var(--bg-elev)">
          <div class="flex items-center justify-between gap-2 mb-2">
            <p class="text-sm font-semibold">${escapeHtml(w.label)}</p>
            <button type="button" class="btn !min-h-11 !text-xs ${checks[w.id] ? "btn-primary" : ""}" data-action="toggle-hustle" data-id="${escapeHtml(w.id)}">${checks[w.id] ? "Done" : "Mark done"}</button>
          </div>
          <ul class="space-y-1 text-sm" style="color:var(--text-soft)">
            ${w.items.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}
          </ul>
        </div>`
      )
      .join("");
    panel = `
      <section class="panel space-y-2">
        <div class="mb-1 flex items-center justify-between gap-2">
          <p class="eyebrow mb-0">First 4 weeks</p>
          <span class="text-xs" style="color:var(--mute)">${rampDone}/${playbook.ramp.length}</span>
        </div>
        ${ramp}
      </section>`;
  } else if (tab === "scripts") {
    panel = `
      <section class="panel space-y-3">
        <p class="eyebrow">Messages to copy</p>
        <p class="text-xs" style="color:var(--mute)">Tap copy, paste it where you send, make it yours.</p>
        ${cfg.scriptKeys.map(
          (s) => `
          <div class="rounded-2xl px-3 py-3" style="background:var(--bg-elev)">
            <div class="mb-2 flex items-center justify-between gap-2">
              <p class="text-xs font-semibold" style="color:var(--mute)">${escapeHtml(s.label)}</p>
              <button type="button" class="icon-btn" data-action="copy-script" data-script="${escapeHtml(s.key)}" aria-label="Copy ${escapeHtml(s.label)}">${icon("copy", "h-4 w-4")}</button>
            </div>
            <p class="text-sm" style="color:var(--text-soft)">${escapeHtml(playbook.scripts[s.key])}</p>
          </div>`
        ).join("")}
        <p class="text-xs" style="color:var(--mute)">${playbook.channels.map((c) => escapeHtml(c)).join(" · ")}</p>
      </section>`;
  } else {
    const { items: pageRows, page, totalPages } = paginate(log, ui.hustleLogPage || 0);
    const rows = pageRows
      .map(
        (e) => `
        <div class="plan-row !min-h-[5.75rem]">
          <div class="flex items-start justify-between gap-2">
            <div class="min-w-0">
              <p class="task-title">${escapeHtml(e.who)}</p>
              <div class="task-meta">
                <span>${formatDisplayDate(e.date)}</span>
                <span>${escapeHtml(e.channel || cfg.defaultChannel)}</span>
                <span>${escapeHtml(e.status)}</span>
              </div>
              ${e.note ? `<p class="mt-1 text-xs" style="color:var(--text-soft)">${escapeHtml(e.note)}</p>` : ""}
            </div>
            <div class="flex items-center gap-1">
              <button type="button" class="icon-btn" data-action="edit-outreach" data-id="${escapeHtml(e.id)}" aria-label="Edit">${icon("edit", "h-4 w-4")}</button>
              <button type="button" class="icon-btn" data-action="delete-outreach" data-id="${escapeHtml(e.id)}" aria-label="Delete">${icon("trash", "h-4 w-4")}</button>
            </div>
          </div>
          <div class="segment mt-2">
            ${cfg.statuses.map(
              (s) =>
                `<button type="button" class="segment-btn ${e.status === s ? "is-active accent" : ""}" data-action="set-outreach-status" data-id="${escapeHtml(e.id)}" data-status="${s}">${s}</button>`
            ).join("")}
          </div>
        </div>`
      )
      .join("");
    panel = `
      <section class="panel">
        <div class="mb-3 flex items-center justify-between gap-2">
          <p class="eyebrow mb-0">${escapeHtml(cfg.pipelineTitle)}</p>
          <button type="button" class="btn btn-primary gap-2 !min-h-11" data-action="add-outreach">
            ${icon("plus", "h-4 w-4")} ${escapeHtml(cfg.addLogLabel)}
          </button>
        </div>
        ${rows ? `<div class="plan-row-stack">${rows}</div>` : `<div class="py-4 text-center">
          <p class="text-sm" style="color:var(--mute)">${escapeHtml(cfg.emptyLogLine)}</p>
          <button type="button" class="btn btn-primary mt-3 w-full" data-action="add-outreach">${escapeHtml(cfg.emptyLogCta)}</button>
        </div>`}
        ${renderPager(page, totalPages, "hustle")}
      </section>`;
  }

  return `
    ${modeToggle}
    <div class="mb-3 flex justify-end">
      <button type="button" class="btn !min-h-11 !text-xs" data-action="open-hustle-editor">Edit playbook</button>
    </div>
    <section class="panel space-y-3">
      <div class="grid grid-cols-3 gap-3">
        <div>
          <p class="text-xs" style="color:var(--mute)">${escapeHtml(cfg.stats[0])}</p>
          <p class="display text-3xl" style="color:var(--build)">${sent}</p>
        </div>
        <div>
          <p class="text-xs" style="color:var(--mute)">${escapeHtml(cfg.stats[1])}</p>
          <p class="display text-3xl">${replies}</p>
        </div>
        <div>
          <p class="text-xs" style="color:var(--mute)">${escapeHtml(cfg.stats[2])}</p>
          <p class="display text-3xl">${won}</p>
        </div>
      </div>
      ${progressRail(flowDone, playbook.weeklyFlow.length, "This week's steps done")}
      ${progressRail(rampDone, playbook.ramp.length, "First 4 weeks done")}
    </section>

    <section class="panel-quiet">
      <p class="eyebrow mb-1">${escapeHtml(cfg.modeLabel)} · Brief</p>
      <p class="text-sm font-semibold">${escapeHtml(playbook.niche)}</p>
      <p class="mt-1 text-sm" style="color:var(--text-soft)">${escapeHtml(playbook.proofPrimary.line)}</p>
      ${
        portfolio || linkedin
          ? `<div class="mt-3 flex flex-wrap gap-2">
        ${portfolio ? `<a class="btn !min-h-11 !text-xs" href="${escapeHtml(portfolio)}" target="_blank" rel="noopener">Portfolio</a>` : ""}
        ${linkedin ? `<a class="btn !min-h-11 !text-xs" href="${escapeHtml(linkedin)}" target="_blank" rel="noopener">LinkedIn</a>` : ""}
      </div>`
          : ""
      }
    </section>

    ${tabBar}
    <p class="help-text" style="margin-top:0.5rem">${escapeHtml((HUSTLE_TABS.find((t) => t.id === tab) || HUSTLE_TABS[0]).help)}</p>
    ${panel}
  `;
}

export function renderFreelance(state, ui) {
  const surfaces = surfaceModules(state);
  const fallbackView = surfaces.fitness ? "fitness" : "hustle";
  const requested = ui.hustleView || fallbackView;
  const view =
    requested === "hustle" && !surfaces.hustle
      ? "fitness"
      : requested === "fitness" && !surfaces.fitness
        ? "hustle"
        : requested;
  const isSample = state.preset === "marco";
  const subtitle = isSample ? "Sample" : view === "fitness" ? "Workout plan" : "Money work";

  const viewToggle = !(surfaces.fitness && surfaces.hustle) ? "" : `
    <div class="segment mb-3" role="group" aria-label="Train views">
      ${VIEW_TABS.map(
        (t) =>
          `<button type="button" class="segment-btn ${view === t.id ? "is-active accent" : ""}" data-action="hustle-view" data-view="${t.id}" aria-pressed="${view === t.id}">${t.label}</button>`
      ).join("")}
    </div>
  `;

  const body = view === "fitness" ? renderFitness(state, ui) : renderHustlePanel(state, ui);

  return `
    <section class="screen">
      <header class="page-header">
        <p class="eyebrow">${escapeHtml(subtitle)}</p>
        <h1 class="display">${view === "fitness" ? "Fitness" : "Hustle"}</h1>
      </header>
      ${viewToggle}
      ${body}
    </section>
  `;
}

export { playbookSeed as hustlePlaybook };

export function renderOutreachEditorModal(ui, state = {}) {
  const cfg = hustleModeConfig(state?.settings?.hustleMode);
  const draft = ui.editingOutreach || {
    id: "",
    date: todayKey(),
    who: "",
    channel: cfg.defaultChannel,
    status: cfg.defaultStatus,
    note: "",
  };
  const isNew = !draft.id;
  const whoVal = String(draft.who || "");
  const noteVal = String(draft.note || "");
  const canSave = whoVal.trim().length > 0;
  const statuses = cfg.statuses.includes(draft.status) ? cfg.statuses : [...cfg.statuses, draft.status].filter(Boolean);
  return `
    <div class="modal-backdrop">
      <div class="modal-sheet" role="dialog" aria-modal="true" aria-labelledby="modal-title-outreach-editor" data-stop>
        <div class="modal-head">
          <h2 id="modal-title-outreach-editor" class="display text-3xl">${isNew ? cfg.addLogLabel : cfg.id === "creator" ? "Edit piece" : "Edit log"}</h2>
        </div>
        <form class="modal-form" data-action="save-outreach">
          <div class="modal-body modal-scroll-inner scroll-touch mt-3 space-y-3">
            <input type="hidden" name="id" value="${escapeHtml(draft.id || "")}" />
            <div>
              <div class="mb-1 flex items-center justify-between gap-2">
                <label class="block help-text" for="out-who">${escapeHtml(cfg.whoLabel)} <span class="field-req" aria-hidden="true">*</span></label>
                <span class="field-counter" data-counter-for="out-who">${whoVal.length}/80</span>
              </div>
              <input class="input" id="out-who" name="who" required maxlength="80" placeholder="${escapeHtml(cfg.whoPlaceholder)}" value="${escapeHtml(whoVal)}" />
            </div>
            ${renderDateField({
              id: "out-date",
              name: "date",
              value: draft.date || todayKey(),
              required: true,
              label: "Date *",
            })}
            <div class="flex gap-2">
              <div class="flex-1">
                <label class="mb-1 block help-text" for="out-channel">${escapeHtml(cfg.channelLabel)}</label>
                <input class="input" id="out-channel" name="channel" maxlength="40" placeholder="${escapeHtml(cfg.channelPlaceholder)}" value="${escapeHtml(draft.channel || "")}" />
              </div>
              <div class="flex-1">
                <label class="mb-1 block help-text" for="out-status">${escapeHtml(cfg.statusLabel)}</label>
                <select class="input" id="out-status" name="status" aria-label="${escapeHtml(cfg.statusLabel)}">
                  ${statuses.map((s) => `<option value="${s}" ${draft.status === s ? "selected" : ""}>${s}</option>`).join("")}
                </select>
              </div>
            </div>
            <div>
              <div class="mb-1 flex items-center justify-between gap-2">
                <label class="block help-text" for="out-note">Note (optional)</label>
                <span class="field-counter" data-counter-for="out-note">${noteVal.length}/240</span>
              </div>
              <input class="input" id="out-note" name="note" maxlength="240" placeholder="Next step or context" value="${escapeHtml(noteVal)}" />
            </div>
          </div>
          <div class="modal-footer">
            <p class="form-missing-hint modal-hint-slot" data-missing-hint ${canSave ? "hidden" : ""}>${escapeHtml(cfg.whoMissing)}</p>
            <div class="modal-footer-row">
              <button type="button" class="btn" data-action="close-modal">Cancel</button>
              <button type="submit" class="btn btn-primary" ${canSave ? "" : "disabled"}>Save</button>
            </div>
            ${!isNew ? `<button type="button" class="btn btn-danger w-full" data-action="delete-outreach" data-id="${escapeHtml(draft.id)}">Delete</button>` : ""}
          </div>
        </form>
      </div>
    </div>
  `;
}
