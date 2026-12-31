import {
  MAIN_MUSCLE_GROUPS,
  ACCESSORY_MUSCLE_GROUPS,
  EQUIPMENT_OPTIONS,
  MUSCLE_PRESETS,
  defaultFitnessSettings,
  isMusclePresetActive,
  muscleLabel,
  musclesHitRecently,
  normalizeExperienceLevel,
  normalizeMuscleGroup,
} from "../../fitness.js";
import { levelVolumeHint } from "../../fitness-plan.js";
import { escapeHtml } from "../dom.js";
import {
  FRONT_GROUP_IDS,
  BACK_GROUP_IDS,
  FRONT_MAP_GROUPS,
  BACK_MAP_GROUPS,
  renderInteractiveBodyMap,
  renderMuscleGridIcon,
} from "../MuscleMap.js";

export const PRESET_BUTTONS = [
  { id: "push", label: "Push" },
  { id: "pull", label: "Pull" },
  { id: "legs", label: "Legs" },
  { id: "upper", label: "Upper" },
  { id: "full", label: "Full" },
];

const PRESET_LABEL_MAP = Object.fromEntries(PRESET_BUTTONS.map((p) => [p.id, p.label]));

const FRONT_ID_SET = new Set(FRONT_GROUP_IDS);
const BACK_ID_SET = new Set(BACK_GROUP_IDS);

export const MUSCLE_SYNONYMS = {
  chest: ["pecs", "pec", "pectorals", "pectoral", "bench"],
  back: ["lats", "lat", "latissimus", "upper back", "rhomboids", "mid back"],
  shoulders: ["delts", "delt", "deltoids", "deltoid", "front delt", "rear delt", "side delt"],
  abs: ["core", "abdominals", "abdominal", "obliques", "oblique", "six pack", "midsection", "stomach"],
  biceps: ["bis", "bi", "curls", "arms", "upper arms"],
  triceps: ["tris", "tri", "pushdown", "arms"],
  quads: ["quadriceps", "quad", "thighs", "front thighs", "legs"],
  hamstrings: ["hams", "ham", "posterior thigh", "back thighs", "legs"],
  glutes: ["glute", "gluteus", "butt", "hips", "hip", "booty"],
  lower_back: ["erectors", "erector", "lumbar", "low back", "spine"],
  calves: ["calf", "gastrocnemius", "soleus", "shins", "lower legs"],
  traps: ["trapezius", "trap", "shrugs", "upper traps"],
  abductors: ["outer thighs", "outer hips", "hip abductors", "side glutes"],
  adductors: ["inner thighs", "groin", "hip adductors"],
  forearms: ["forearm", "grip", "wrists", "wrist"],
  neck: ["cervical", "upper neck"],
};

export function matchesMuscleQuery(group, rawQuery = "") {
  const normQuery = String(rawQuery || "").trim().toLowerCase().replace(/_/g, " ");
  if (!normQuery) return true;
  const id = normalizeMuscleGroup(group.id);
  const label = String(group.label || "").toLowerCase();
  const idText = String(group.id || "").toLowerCase().replace(/_/g, " ");
  if (label.includes(normQuery) || idText.includes(normQuery)) return true;
  const synonyms = MUSCLE_SYNONYMS[id] || [];
  return synonyms.some((syn) => syn.includes(normQuery) || normQuery.includes(syn));
}

export function findExactMusclePreset(selected = []) {
  for (const p of PRESET_BUTTONS) {
    if (isMusclePresetActive(selected, p.id)) return p.id;
  }
  return null;
}

export function describeMusclePresetState(selected = [], presetBase = null) {
  const exact = findExactMusclePreset(selected);
  if (exact) {
    return { activePreset: exact, modified: false, label: PRESET_LABEL_MAP[exact] };
  }
  if (selected.length > 0 && presetBase && MUSCLE_PRESETS[presetBase]) {
    return {
      activePreset: null,
      modified: true,
      label: `${PRESET_LABEL_MAP[presetBase]} · modified`,
    };
  }
  if (selected.length > 0) {
    return { activePreset: null, modified: false, label: "Custom" };
  }
  return { activePreset: null, modified: false, label: "" };
}

export function countMusclesBySide(selected = []) {
  const unique = [...new Set((Array.isArray(selected) ? selected : []).map(normalizeMuscleGroup).filter(Boolean))];
  return {
    front: unique.filter((id) => FRONT_ID_SET.has(id)).length,
    back: unique.filter((id) => BACK_ID_SET.has(id)).length,
  };
}

function renderSelectedChips(selected = []) {
  return selected
    .map(
      (id) =>
        `<button type="button" class="chip chip-build" data-action="toggle-muscle-group" data-group="${escapeHtml(id)}" data-pick-source="chip" aria-pressed="true" aria-label="Remove ${escapeHtml(muscleLabel(id))}">${escapeHtml(muscleLabel(id))}</button>`
    )
    .join("");
}

function renderMapLabelBtn(groupId, selectedSet) {
  const active = selectedSet.has(groupId);
  return `<button type="button" class="muscle-map-label-btn ${active ? "is-selected" : ""}" data-action="toggle-muscle-group" data-group="${escapeHtml(groupId)}" data-pick-source="map-label" aria-pressed="${active}">${escapeHtml(muscleLabel(groupId))}</button>`;
}

export function renderInteractiveMapStage(selected = [], side = "front") {
  const isBack = side === "back";
  const groups = isBack ? BACK_MAP_GROUPS : FRONT_MAP_GROUPS;
  const selectedSet = new Set((selected || []).map(normalizeMuscleGroup));
  const sideName = isBack ? "Back" : "Front";

  return `
    <div class="muscle-map-layout" data-map-side="${isBack ? "back" : "front"}">
      <div class="muscle-map-col muscle-map-col-left" role="group" aria-label="${sideName} muscles left">
        ${groups.left.map((id) => renderMapLabelBtn(id, selectedSet)).join("")}
      </div>
      <div class="muscle-body-stage">
        ${renderInteractiveBodyMap(selected, isBack ? "back" : "front")}
      </div>
      <div class="muscle-map-col muscle-map-col-right" role="group" aria-label="${sideName} muscles right">
        ${groups.right.map((id) => renderMapLabelBtn(id, selectedSet)).join("")}
      </div>
    </div>`;
}

function renderGroupCell(group, selected, hit, visible) {
  const active = selected.includes(group.id);
  const recent = hit.has(normalizeMuscleGroup(group.id));
  return `
    <button type="button"
      class="muscle-pick-cell ${active ? "is-selected" : ""}"
      data-action="toggle-muscle-group"
      data-group="${escapeHtml(group.id)}"
      data-pick-source="cell"
      aria-pressed="${active}"
      ${visible ? "" : "hidden"}>
      <div class="muscle-pick-icon">${renderMuscleGridIcon(group.id, "h-full w-full", { selected: active })}</div>
      <span class="muscle-pick-meta">
        <span class="muscle-pick-label">${escapeHtml(group.label)}</span>
        ${recent ? `<span class="muscle-pick-hint">recent</span>` : ""}
      </span>
      <span class="muscle-pick-state" aria-hidden="true">${active ? "Selected" : ""}</span>
    </button>`;
}

export function renderMusclePresetBar(ui) {
  const selected = ui.selectedMuscleGroups || [];
  const status = describeMusclePresetState(selected, ui.musclePresetBase || null);
  return `
    <div class="muscle-preset-wrap">
      <div class="segment muscle-preset-segment" role="group" aria-label="Muscle presets">
        ${PRESET_BUTTONS.map((p) => {
          const active = isMusclePresetActive(selected, p.id);
          return `<button type="button" class="segment-btn ${active ? "is-active accent" : ""}" data-action="muscle-preset" data-preset="${p.id}" aria-pressed="${active}">${escapeHtml(p.label)}</button>`;
        }).join("")}
      </div>
      <p class="muscle-preset-status" data-muscle-preset-status data-modified="${status.modified ? "1" : "0"}" aria-live="polite">${escapeHtml(status.label)}</p>
    </div>`;
}

export function renderMuscleGroupPicker(ui, state, { presetsInHeader = false } = {}) {
  const selected = ui.selectedMuscleGroups || [];
  const selectedCount = selected.length;
  const query = String(ui.muscleSearch || "");
  const hit = musclesHitRecently(state.fitnessLog || [], 2);
  const side = ui.muscleMapSide === "back" ? "back" : "front";
  const sideCounts = countMusclesBySide(selected);
  const summaryText =
    selectedCount > 0
      ? `${selectedCount} selected: ${selected.map((id) => muscleLabel(id)).join(", ")}`
      : "None selected";

  const mainVisibleCount = MAIN_MUSCLE_GROUPS.filter((g) => matchesMuscleQuery(g, query)).length;
  const accVisibleCount = ACCESSORY_MUSCLE_GROUPS.filter((g) => matchesMuscleQuery(g, query)).length;
  const totalVisible = mainVisibleCount + accVisibleCount;

  return `
    <div class="muscle-picker" id="muscle-picker-top">
      <div class="muscle-picker-toolbar">
        <div class="muscle-toolbar-search-row">
          <input
            type="search"
            id="muscle-search"
            class="input muscle-search-input"
            data-action="muscle-search"
            value="${escapeHtml(query)}"
            placeholder="Search muscles (e.g. pecs, lats, core)"
            aria-label="Search muscle groups"
            autocomplete="off"
          />
          <button type="button" class="btn muscle-search-clear shrink-0" data-action="muscle-search-clear" aria-label="Clear search" ${query.trim() ? "" : "disabled"}>Clear search</button>
        </div>
        ${presetsInHeader ? "" : renderMusclePresetBar(ui)}
        <div class="muscle-selected-bar">
          <div class="muscle-selected-bar-head">
            <p class="muscle-selected-summary" aria-live="polite" title="${escapeHtml(summaryText)}">
              <span class="muscle-selected-summary-text">${escapeHtml(summaryText)}</span>
            </p>
            <button type="button" class="btn muscle-clear-btn shrink-0" data-action="muscle-clear-all" aria-label="Clear selected muscle groups" ${selectedCount === 0 ? "disabled" : ""}>Clear selected</button>
          </div>
          <!-- Reserved chip slot: always rendered at one fixed 44px height with internal horizontal scroll. -->
          <div class="muscle-selected-row flex flex-nowrap justify-start gap-2" role="group" aria-label="Selected muscle groups">${renderSelectedChips(selected)}</div>
        </div>
      </div>

      <div class="muscle-body-panel">
        <div class="segment" role="group" aria-label="Body view">
          <button type="button" class="segment-btn muscle-side-btn ${side === "front" ? "is-active accent" : ""}" data-action="muscle-map-side" data-side="front" aria-pressed="${side === "front"}">
            <span>Front</span>
            <span class="muscle-side-badge dir-tabular" data-side-count="front" data-has-count="${sideCounts.front > 0 ? "1" : "0"}">${sideCounts.front}</span>
          </button>
          <button type="button" class="segment-btn muscle-side-btn ${side === "back" ? "is-active accent" : ""}" data-action="muscle-map-side" data-side="back" aria-pressed="${side === "back"}">
            <span>Back</span>
            <span class="muscle-side-badge dir-tabular" data-side-count="back" data-has-count="${sideCounts.back > 0 ? "1" : "0"}">${sideCounts.back}</span>
          </button>
        </div>
        ${renderInteractiveMapStage(selected, side)}
        <p class="muscle-map-helper help-text text-center">${side === "front" ? "Tap a region or label. Calves live on Back." : "Tap a region or label."}</p>
      </div>

      <div class="muscle-section" data-muscle-section="main" ${mainVisibleCount > 0 ? "" : "hidden"}>
        <p class="muscle-section-label">Main muscle groups</p>
        <div class="muscle-pick-grid">
          ${MAIN_MUSCLE_GROUPS.map((g) => renderGroupCell(g, selected, hit, matchesMuscleQuery(g, query))).join("")}
        </div>
      </div>
      <div class="muscle-section" data-muscle-section="accessory" ${accVisibleCount > 0 ? "" : "hidden"}>
        <p class="muscle-section-label">Accessory muscle groups</p>
        <div class="muscle-pick-grid">
          ${ACCESSORY_MUSCLE_GROUPS.map((g) => renderGroupCell(g, selected, hit, matchesMuscleQuery(g, query))).join("")}
        </div>
      </div>
      <p class="muscle-search-empty help-text text-center" ${totalVisible > 0 ? "hidden" : ""}>No muscle groups match '${escapeHtml(query.trim())}'.</p>
    </div>
  `;
}

/**
 * In-place DOM patch for the workout builder muscle picker so toggles, presets,
 * search, clear, and Front/Back flips never remount the modal or jump scroll.
 */
export function patchMusclePicker(root, ui, state) {
  const modal = root?.querySelector?.(".workout-builder-modal");
  if (!modal) return false;

  const selected = ui.selectedMuscleGroups || [];
  const selectedSet = new Set(selected.map(normalizeMuscleGroup));
  const count = selected.length;
  const query = String(ui.muscleSearch || "");
  const side = ui.muscleMapSide === "back" ? "back" : "front";
  const sideCounts = countMusclesBySide(selected);
  const presetStatus = describeMusclePresetState(selected, ui.musclePresetBase || null);

  // 1. Presets + modified status line
  modal.querySelectorAll('[data-action="muscle-preset"]').forEach((btn) => {
    const active = isMusclePresetActive(selected, btn.dataset.preset || "");
    btn.classList.toggle("is-active", active);
    btn.classList.toggle("accent", active);
    btn.setAttribute("aria-pressed", String(active));
  });
  const statusEl = modal.querySelector("[data-muscle-preset-status]");
  if (statusEl) {
    statusEl.textContent = presetStatus.label;
    statusEl.setAttribute("data-modified", presetStatus.modified ? "1" : "0");
  }

  // 2. Search input + Clear query button
  const searchInput = modal.querySelector("#muscle-search");
  if (searchInput && document.activeElement !== searchInput && searchInput.value !== query) {
    searchInput.value = query;
  }
  const searchClear = modal.querySelector('[data-action="muscle-search-clear"]');
  if (searchClear) searchClear.disabled = !query.trim();

  // 3. Selected bar summary, Clear button (disabled at 0), and chip row (preserving scrollLeft)
  const summaryText =
    count > 0
      ? `${count} selected: ${selected.map((id) => muscleLabel(id)).join(", ")}`
      : "None selected";
  const summaryEl = modal.querySelector(".muscle-selected-summary");
  if (summaryEl) summaryEl.setAttribute("title", summaryText);
  const summaryTextEl = modal.querySelector(".muscle-selected-summary-text");
  if (summaryTextEl) summaryTextEl.textContent = summaryText;

  const clearBtn = modal.querySelector('[data-action="muscle-clear-all"]');
  if (clearBtn) clearBtn.disabled = count === 0;

  const chipRow = modal.querySelector(".muscle-selected-row");
  if (chipRow) {
    const prevLeft = chipRow.scrollLeft;
    chipRow.innerHTML = renderSelectedChips(selected);
    chipRow.scrollLeft = Math.min(prevLeft, Math.max(0, chipRow.scrollWidth - chipRow.clientWidth));
  }

  // 4. Front / Back segment + badges
  modal.querySelectorAll('[data-action="muscle-map-side"]').forEach((btn) => {
    const active = btn.dataset.side === side;
    btn.classList.toggle("is-active", active);
    btn.classList.toggle("accent", active);
    btn.setAttribute("aria-pressed", String(active));
  });
  const frontBadge = modal.querySelector('[data-side-count="front"]');
  if (frontBadge) {
    frontBadge.textContent = String(sideCounts.front);
    frontBadge.setAttribute("data-has-count", sideCounts.front > 0 ? "1" : "0");
  }
  const backBadge = modal.querySelector('[data-side-count="back"]');
  if (backBadge) {
    backBadge.textContent = String(sideCounts.back);
    backBadge.setAttribute("data-has-count", sideCounts.back > 0 ? "1" : "0");
  }

  // 5. Interactive body map + flanking label buttons
  const mapLayout = modal.querySelector(".muscle-map-layout");
  if (mapLayout) {
    if (mapLayout.getAttribute("data-map-side") === side) {
      mapLayout.querySelectorAll(".muscle-region[data-muscle-group]").forEach((path) => {
        const g = normalizeMuscleGroup(path.getAttribute("data-muscle-group") || "");
        const skip = side === "front" && g === "calves";
        path.setAttribute(
          "fill",
          !skip && selectedSet.has(g) ? "var(--build, #164232)" : "var(--muscle-muted, #8f9bb5)"
        );
      });
      mapLayout.querySelectorAll(".muscle-hit-exact[role='button']").forEach((hit) => {
        const g = normalizeMuscleGroup(hit.getAttribute("data-group") || "");
        hit.setAttribute("aria-pressed", String(selectedSet.has(g)));
      });
      mapLayout.querySelectorAll(".muscle-map-label-btn").forEach((btn) => {
        const g = normalizeMuscleGroup(btn.getAttribute("data-group") || "");
        const active = selectedSet.has(g);
        btn.classList.toggle("is-selected", active);
        btn.setAttribute("aria-pressed", String(active));
      });
    } else {
      mapLayout.outerHTML = renderInteractiveMapStage(selected, side);
    }
  }
  const mapHelper = modal.querySelector(".muscle-map-helper");
  if (mapHelper) {
    mapHelper.textContent =
      side === "front"
        ? "Tap a region or label. Calves live on Back."
        : "Tap a region or label.";
  }

  // 6. Grid rows (thumb-only green selected, constant font-weight, search filter)
  let mainVisible = 0;
  let accVisible = 0;
  const mainIds = new Set(MAIN_MUSCLE_GROUPS.map((g) => g.id));
  modal.querySelectorAll(".muscle-pick-cell[data-group]").forEach((cell) => {
    const groupId = cell.getAttribute("data-group") || "";
    const norm = normalizeMuscleGroup(groupId);
    const active = selectedSet.has(norm);
    const groupObj =
      MAIN_MUSCLE_GROUPS.find((g) => g.id === groupId) ||
      ACCESSORY_MUSCLE_GROUPS.find((g) => g.id === groupId) ||
      { id: groupId, label: muscleLabel(groupId) };
    const visible = matchesMuscleQuery(groupObj, query);
    if (visible) {
      if (mainIds.has(groupId)) mainVisible += 1;
      else accVisible += 1;
    }
    cell.classList.toggle("is-selected", active);
    cell.setAttribute("aria-pressed", String(active));
    cell.hidden = !visible;
    const stateEl = cell.querySelector(".muscle-pick-state");
    if (stateEl) stateEl.textContent = active ? "Selected" : "";
    cell.querySelectorAll(".muscle-pick-icon path[data-muscle-group]").forEach((path) => {
      const pg = normalizeMuscleGroup(path.getAttribute("data-muscle-group") || "");
      if (pg === norm) {
        path.setAttribute(
          "fill",
          active ? "var(--build, #164232)" : "var(--muscle-preview, #687870)"
        );
      }
    });
  });
  const mainSection = modal.querySelector('[data-muscle-section="main"]');
  if (mainSection) mainSection.hidden = mainVisible === 0;
  const accSection = modal.querySelector('[data-muscle-section="accessory"]');
  if (accSection) accSection.hidden = accVisible === 0;
  const emptyEl = modal.querySelector(".muscle-search-empty");
  if (emptyEl) {
    emptyEl.hidden = mainVisible + accVisible > 0;
    emptyEl.textContent = `No muscle groups match '${query.trim()}'.`;
  }

  // 7. Footer Save button + hint
  const saveBtn = modal.querySelector('[data-action="save-workout-plan"]');
  if (saveBtn) {
    saveBtn.disabled = count === 0;
    saveBtn.textContent = count ? `Save · ${count} muscle group${count === 1 ? "" : "s"}` : "Save";
  }
  const footerHint = modal.querySelector(".workout-builder-footer .modal-hint-slot");
  if (footerHint) {
    const settings = { ...defaultFitnessSettings(), ...(state?.fitnessSettings || {}) };
    const level = normalizeExperienceLevel(settings.experienceLevel);
    const splitType = ["ppl", "ul", "calisthenics", "hiit"].includes(settings.splitType)
      ? settings.splitType
      : "ppl";
    const hint = levelVolumeHint(level, count || 1, splitType, settings.sessionMinutes || 60);
    const estMin = splitType === "hiit" ? Math.min(5, hint.max) : hint.min;
    const estMax = splitType === "hiit" ? Math.min(6, hint.max) : hint.max;
    const estRange = estMin === estMax ? `${estMin}` : `${estMin}-${estMax}`;
    if (count) {
      footerHint.className = "help-text text-center modal-hint-slot";
      footerHint.textContent = `Builds ${estRange} exercises across your selected group${count === 1 ? "" : "s"}.`;
    } else {
      footerHint.className = "form-missing-hint text-center modal-hint-slot";
      footerHint.textContent = "Pick at least one muscle group to build.";
    }
  }

  // Keep gear summary check unused-free
  void EQUIPMENT_OPTIONS;
  return true;
}
