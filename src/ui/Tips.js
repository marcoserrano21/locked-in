import { escapeHtml } from "./dom.js";

const TIPS = [
  {
    title: "One next block",
    body: "Core blocks seal the day. Optional blocks do not.",
  },
  {
    title: "Edit builds your week",
    body: "Shifts set work days. Templates set the week. Today is for checking.",
  },
  {
    title: "Add to home screen",
    body: "One-tap check-ins. Data stays on this device, no account.",
  },
];

const FITNESS_TIPS = [
  {
    title: "Your setup",
    body: "Level and gear shape the plan. Change anytime in Adjust gear.",
  },
  {
    title: "Pick muscles",
    body: "Tap the map or chips, then Build.",
  },
  {
    title: "Reorder and group",
    body: "Drag to reorder. Add joins a superset or circuit.",
  },
  {
    title: "Log sets, then seal",
    body: "Check each set. Sealed workouts stay in History.",
  },
];

export function tipsForTrack(track = "today") {
  return track === "fitness" ? FITNESS_TIPS : TIPS;
}

export function renderTipsModal(state, ui = {}) {
  const track = ui.tipsTrack === "fitness" ? "fitness" : "today";
  const tips = tipsForTrack(track);
  const stepKey = track === "fitness" ? "fitnessTourStep" : "tourStep";
  const step = Number(state?.settings?.[stepKey] || 0);
  const tip = tips[Math.min(step, tips.length - 1)] || tips[0];
  const last = step >= tips.length - 1;

  return `
    <div class="modal-backdrop modal-enter" data-stop>
      <div class="modal-sheet sheet-enter" role="dialog" aria-modal="true" aria-label="Tips" data-stop>
        <p class="eyebrow" style="color:var(--build)">Tip ${Math.min(step + 1, tips.length)} of ${tips.length}</p>
        <h2 class="display text-4xl mt-1">${escapeHtml(tip.title)}</h2>
        <p class="mt-3 text-sm" style="color:var(--mute)">${escapeHtml(tip.body)}</p>
        <div class="mt-6 flex gap-1" aria-hidden="true">
          ${tips.map((_, i) => `<span class="tip-dot ${i === step ? "is-active" : ""}"></span>`).join("")}
        </div>
        <button type="button" class="btn btn-primary w-full mt-5 !min-h-11" data-action="tour-next">
          ${last ? "Done" : "Next tip"}
        </button>
      </div>
    </div>
  `;
}

export { TIPS, FITNESS_TIPS };
