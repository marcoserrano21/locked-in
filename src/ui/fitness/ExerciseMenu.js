import { escapeHtml } from "../dom.js";

export function renderExerciseMenu(menu, settings = {}) {
  if (!menu) return "";
  const { sessionId, exerciseId, setId, name, pairId, pairType } = menu;
  const inPair = Boolean(pairId);
  const pairWord = pairType === "circuit" ? "circuit" : "superset";
  const focusName = String(settings?.focusExercise?.name || "").trim().toLowerCase();
  const isFocus = Boolean(name && focusName && String(name).trim().toLowerCase() === focusName);
  return `
    <div class="modal-backdrop exercise-menu-backdrop" data-action="close-exercise-menu">
      <div class="exercise-menu-sheet" role="menu" aria-labelledby="modal-title-exercise-menu" data-stop>
        <div class="modal-head">
          <p id="modal-title-exercise-menu" class="text-xs font-semibold" style="color:var(--mute)">${escapeHtml(name || "Exercise")}</p>
        </div>
        <div class="modal-body modal-scroll-inner scroll-touch space-y-2 mt-3">
          <button type="button" class="btn w-full text-left justify-start" role="menuitem"
            data-action="exercise-menu-replace"
            data-session="${escapeHtml(sessionId)}"
            data-exercise="${escapeHtml(exerciseId)}">Replace</button>
          ${
            isFocus
              ? `<button type="button" class="btn w-full text-left justify-start" role="menuitem"
            data-action="exercise-menu-clear-focus"
            data-name="${escapeHtml(name || "")}">Clear Focus</button>`
              : `<button type="button" class="btn w-full text-left justify-start" role="menuitem"
            data-action="exercise-menu-make-focus"
            data-name="${escapeHtml(name || "")}">Make Focus</button>`
          }
          ${
            inPair
              ? `<button type="button" class="btn w-full text-left justify-start" role="menuitem"
            data-action="exercise-menu-leave-pair"
            data-session="${escapeHtml(sessionId)}"
            data-exercise="${escapeHtml(exerciseId)}">Remove from ${escapeHtml(pairWord)}</button>`
              : ""
          }
          <button type="button" class="btn w-full text-left justify-start" role="menuitem"
            data-action="exercise-menu-block"
            data-session="${escapeHtml(sessionId)}"
            data-exercise="${escapeHtml(exerciseId)}"
            data-name="${escapeHtml(name || "")}">Don't recommend again</button>
          <button type="button" class="btn btn-danger w-full text-left justify-start" role="menuitem"
            data-action="exercise-menu-delete"
            data-session="${escapeHtml(sessionId)}"
            data-exercise="${escapeHtml(exerciseId)}"
            data-set="${escapeHtml(setId || "")}">Delete</button>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn w-full" data-action="close-exercise-menu">Cancel</button>
        </div>
      </div>
    </div>
  `;
}
