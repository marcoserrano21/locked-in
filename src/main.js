import "./directions/fonts.css";
import "./style.css";
import "./directions/directions.css";
import "./directions/daylight.css";
import {
  activeDirection,
  initDirection,
  clearDirectionSurfaceOverride,
  shouldAllowAnalyticsForLocation,
} from "./direction.js";
import {
  renderDirectionEntryShell,
  renderDirectionBody,
  renderDirectionCelebrate,
  renderDirectionShell,
} from "./directions/shell.js";
import { inject } from "@vercel/analytics";
import { UNDO_TOAST_MS, createToastController } from "./undo-timer.js";
import {
  loadState,
  subscribe,
  state,
  ui,
  setUi,
  setUiSilent,
  toggleBlock,
  addUberEntry,
  updateUberEntry,
  deleteUberEntry,
  updateDayBlocks,
  updateDateBlocks,
  exportBackup,
  importBackup,
  markBackupExported,
  resetScheduleToSeed,
  patchState,
  addOutreach,
  updateOutreach,
  deleteOutreach,
  setWorkOverride,
  markCelebrated,
  setThemeSetting,
  setTextSizeSetting,
  toggleHustleCheck,
  resetToTodayUi,
  updateSettings,
  setDay30Answer,
  resetApp,
  listProfiles,
  switchProfile,
  createProfile,
  renameProfile,
  deleteProfile,
  setChallengeLength,
  setDay30Questions,
  addDay30Question,
  removeDay30Question,
  reorderDay30Question,
  setAppMode,
  advanceTour,
  unlockModule,
  needsWelcome,
  completeWelcome,
  finishOnboarding,
  quickStartStarterDay,
  loadMarcoDemo,
  startWorkout,
  addExerciseToSession,
  replaceSessionExercises,
  addFitnessSet,
  updateFitnessSet,
  toggleFitnessSetDone,
  deleteFitnessSet,
  deleteFitnessExercise,
  reorderFitnessUnits,
  cloneSessionExercises,
  restoreSessionExercises,
  removeExerciseFromPair,
  dissolveFitnessPair,
  completeWorkout,
  endWorkoutSession,
  deleteWorkout,
  restoreWorkout,
  setEquipmentAvailable,
  toggleEquipment,
  blockExercise,
  replaceExerciseInSession,
  setPremiumUnlocked,
  updateHustlePlaybook,
  restartFromOnboarding,
  toggleFavoriteExercise,
  unblockExercise,
  patchFitnessSettings,
  toggleTrainWhy,
  toggleSessionTimer,
  getStorageAlert,
  dismissStorageAlert,
  getRecoveryData,
  getProfileSnapshot,
  restoreProfile,
  restoreUberEntry,
  restoreOutreach,
} from "./store.js";
import { summarizeBackupImport } from "./storage.js";
import { challengeProgress, startChallenge, challengeDayNumber, isChallengeUnlocked } from "./challenge.js";
import { blocksFor, uid, DAY_NAMES, dayType, defaultBuildDays } from "./schedule.js";
import { modulesForFocus, surfaceModules } from "./modules.js";
import { todayKey, yesterdayKey, nowMinutes, formatDisplayDate, snapTimeInputValue, dateKey, addDays, parseDateKey } from "./dates.js";
import { resolveBlocksForDate, findNextCoreBlock, sortBlocksChronological, isLateRetroactiveCheck } from "./work.js";
import { formatTimeShort } from "./ui/plan/ScheduleTimeline.js";
import { escapeHtml } from "./ui/dom.js";
import { hashForTab, resolveHashRoute, buildHashUrl } from "./router.js";
import { renderPrivacyModal } from "./ui/Privacy.js";
import { renderDateCal, formatDateFieldDisplay } from "./ui/DatePicker.js";
import {
  activeSessionForDate,
  canCompleteWorkout,
  defaultFitnessSettings,
  EQUIPMENT_OPTIONS,
  effectiveRestSeconds,
  toggleMusclePresetSelection,
  PPL_PRESETS,
  UL_PRESETS,
  CALISTHENICS_PRESETS,
  HIIT_PRESETS,
  restSecondsForGoal,
  shouldAutoStartRest,
  normalizeFocusExercise,
  resolveFocusFromPlan,
  normalizeExperienceLevel,
} from "./fitness.js";
import { generateWorkoutPlan } from "./fitness-plan.js";
import { mergePlaybookFor } from "./hustle-playbook.js";
import { getHustlePack, hustleModeConfig, normalizeHustleMode } from "./hustle-packs.js";
import { backupFilename, formatBackupDate, formatBackupImportError } from "./backup.js";
import { completionForDate } from "./streaks.js";
import { applyTheme, applyTextSize, cycleTheme, getStoredTheme, getExplicitStoredTheme } from "./theme.js";
import { enableBlockReminders, scheduleNextBlockReminder } from "./reminders.js";
import { hapticCheck, hapticSuccess, playRestChime } from "./haptics.js";
import { renderNav, visibleTabs, tabLabelFor } from "./ui/Nav.js";
import { renderToday, patchTodayTrack, patchTodayNudge } from "./ui/Today.js";
import { renderProof } from "./ui/Proof.js";
import { renderMiles, renderUberEditorModal } from "./ui/Miles.js";
import { renderFreelance, renderOutreachEditorModal } from "./ui/Freelance.js";
import {
  renderAddExerciseModal,
  renderFitnessCelebrate,
  renderWorkoutDetailModal,
  patchFitnessExpandState,
  patchFitnessSetCommit,
  patchAddExerciseResults,
  patchSessionTimerClock,
} from "./ui/Fitness.js";
import { renderWorkoutBuilderModal } from "./ui/fitness/WorkoutBuilderModal.js";
import { findExactMusclePreset, patchMusclePicker } from "./ui/fitness/MuscleGroupPicker.js";
import { renderFitnessPrefsModal } from "./ui/fitness/FitnessPrefsModal.js";
import { renderStrangerEntry, renderWelcomeModal } from "./ui/Welcome.js";
import { renderTipsModal } from "./ui/Tips.js";
import {
  renderBlockEditorModal,
  renderEditConfirmModal,
  createBlockFromForm,
  isSaveBlockEnabled,
  renderShiftSheet,
} from "./ui/Plan.js";
import { shareProgress } from "./share.js";
import {
  renderProfile,
  renderResetConfirmModal,
  renderRestartOnboardingModal,
  renderProfileEditorModal,
  renderDeleteProfileModal,
  renderImportPreviewModal,
} from "./ui/Profile.js";
import { renderCommitModal } from "./ui/Commit.js";
import { renderCelebrate } from "./ui/Celebrate.js";
import { renderToast, renderStorageAlertBanner, renderConfirmModal } from "./ui/Install.js";

import { renderHustleEditorModal, makeFlowItem, makeRampWeek } from "./ui/HustleEditor.js";
import { computeStreak } from "./streaks.js";
import { listBetaGuestLinks, getActiveGuestId, storeKeyForGuest } from "./beta.js";

const app = document.getElementById("app");
let pendingPlanAction = null;
let pendingConfirmFn = null;
let pendingUndoFn = null;
const toastController = createToastController({
  setToast: (toast) => {
    setUiSilent({ toast });
    patchToastInPlace();
  },
});
/** When true, next subscribe render tries Today region patch instead of full remount. */
let preferTodayPatch = false;
/** When true, next subscribe render patches Fitness expand state instead of full remount. */
let preferFitnessPatch = false;
/** Skip remount after set weight/reps commit so the caret stays put. */
let preferFitnessSetPatch = false;
/** Patch add-exercise results without remounting the search field. */
let preferAddExerciseSearchPatch = false;
/** Patch muscle picker in place (map, flanking labels, presets, search, chips, grid, footer). */
let preferMusclePickerPatch = false;
/** Skip remount after body-weight commit so the caret stays put. */
let preferBodyWeightSkip = false;
let deferredInstallPrompt = null;
let canInstallPwa = false;
let lastTab = null;
let splashDismissed = false;
let modalOpener = null;
let lastInteractionTrigger = null;
let unknownRouteHash = null;

function announceDirectionLive(text) {
  if (!activeDirection || typeof document === "undefined") return;
  let region = document.getElementById("direction-live");
  if (!region) {
    region = document.createElement("p");
    region.id = "direction-live";
    region.className = "sr-only";
    region.setAttribute("aria-live", "polite");
    region.setAttribute("aria-atomic", "true");
    document.body.appendChild(region);
  }
  region.textContent = String(text || "");
}

function settleEntrySkeleton() {
  if (!activeDirection) return;
  requestAnimationFrame(() => {
    const skels = app?.querySelectorAll?.("[data-dir-skeleton]") || [];
    for (const el of skels) {
      el.setAttribute("aria-busy", "false");
      el.classList.add("is-ready");
    }
  });
}

function shouldInjectAnalytics(loc = typeof window !== "undefined" ? window.location : null) {
  if (!loc) return false;
  const protocol = String(loc.protocol || "").toLowerCase();
  if (protocol !== "https:" && protocol !== "http:") return false;
  const host = String(loc.hostname || "").toLowerCase();
  if (!host) return false;
  if (
    host === "localhost" ||
    host === "127.0.0.1" ||
    host === "::1" ||
    host === "[::1]" ||
    host === "0.0.0.0" ||
    host.endsWith(".localhost") ||
    host.endsWith(".local")
  ) {
    return false;
  }
  if (!shouldAllowAnalyticsForLocation(loc)) return false;
  return true;
}

function syncThemeAndTextSize(curState = state, { force = false } = {}) {
  if (!curState) return;
  const theme = ["dark", "light", "high"].includes(curState?.settings?.theme)
    ? curState.settings.theme
    : "dark";
  const textSize = curState?.settings?.textSize || "default";
  const domTheme = document.documentElement.getAttribute("data-theme");
  const storedTheme = getStoredTheme();
  const daylightOverride = document.documentElement.dataset?.directionSurface === "daylight";
  if (daylightOverride && theme === "dark") {
    applyTheme("light", { force: true, skipStorage: true });
  } else if (force || domTheme !== theme || storedTheme !== theme) {
    applyTheme(theme, { force: true });
  }
  const domSize = document.documentElement.getAttribute("data-text-size") || "default";
  if (force || domSize !== textSize) {
    applyTextSize(textSize, { force: true });
  }
}

function currentTheme() {
  return state?.settings?.theme || getStoredTheme();
}

function showToast(message) {
  toastController.showToast(message);
}

function openConfirm({ title, message, confirmLabel = "Confirm", cancelLabel = "Cancel", danger = false, onConfirm }) {
  pendingConfirmFn = typeof onConfirm === "function" ? onConfirm : null;
  setUi({
    modal: "confirm",
    confirmDialog: { title, message, confirmLabel, cancelLabel, danger },
  });
}

function offerUndo(message, restoreFn) {
  pendingUndoFn = typeof restoreFn === "function" ? restoreFn : null;
  if (ui.fitnessUndo) setUiSilent({ fitnessUndo: null });
  toastController.offerUndo({
    message,
    action: "app-undo",
    actionLabel: "Undo",
    durationMs: UNDO_TOAST_MS,
    onExpire: () => {
      pendingUndoFn = null;
    },
  });
}

function patchToastInPlace() {
  if (!app) return;
  // Today plain toasts live in the reserved slot under Check: in-flow,
  // never overlaying All Blocks rows. Action (undo) toasts keep the lane.
  const slot = app.querySelector("[data-toast-slot]");
  if (slot && !ui.toast?.action) {
    slot.textContent = ui.toast?.message || slot.dataset.default || "";
    const lane = app.querySelector('[data-region="toast-lane"]');
    if (lane) lane.innerHTML = "";
    return;
  }
  const lane = app.querySelector('[data-region="toast-lane"]');
  const html = renderToast(ui.toast);
  if (lane) {
    lane.innerHTML = html;
    return;
  }
  const existing = app.querySelector(".app-toast");
  if (existing && html) existing.outerHTML = html;
  else if (existing && !html) existing.remove();
  else if (!existing && html) {
    app.insertAdjacentHTML("beforeend", `<div class="toast-lane" data-region="toast-lane">${html}</div>`);
  }
}

function focusExerciseSearch() {
  requestAnimationFrame(() => {
    document.getElementById("add-exercise-search")?.focus({ preventScroll: true });
  });
}

function exerciseHasLoggedSets(sessionId, exerciseId) {
  const session = (state.fitnessLog || []).find((item) => item.id === sessionId);
  const exercise = (session?.exercises || []).find((item) => item.id === exerciseId);
  return (exercise?.sets || []).some((set) => set.done);
}

function withReplaceConfirm(sessionId, exerciseId, onProceed) {
  if (!exerciseHasLoggedSets(sessionId, exerciseId)) {
    onProceed();
    return;
  }
  openConfirm({
    title: "Replace exercise?",
    message: "Its logged sets clear. Other exercises stay.",
    confirmLabel: "Replace exercise",
    cancelLabel: "Keep exercise",
    danger: true,
    onConfirm: onProceed,
  });
}

function addCustomExerciseFromSearch(sessionId, name) {
  const trimmed = String(name || "").trim();
  if (!sessionId || !trimmed) return false;
  const replacing = ui.replaceExercise;
  const run = () => {
    if (replacing?.sessionId && replacing?.exerciseId) {
      replaceExerciseInSession(replacing.sessionId, replacing.exerciseId, trimmed);
    } else {
      addExerciseToSession(sessionId, trimmed);
    }
    clearModalState();
    showToast(replacing ? "Exercise replaced" : "Exercise added");
  };
  if (replacing?.sessionId && replacing?.exerciseId) {
    withReplaceConfirm(replacing.sessionId, replacing.exerciseId, run);
  } else {
    run();
  }
  return true;
}

function convertBodyWeight(value, fromUnit, toUnit) {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return null;
  if (fromUnit === toUnit) return n;
  if (fromUnit === "lb" && toUnit === "kg") return Math.round((n / 2.20462) * 10) / 10;
  return Math.round(n * 2.20462);
}

function showFlash(type, message) {
  setUi({ flash: { type, message }, tab: "profile" });
}

function renderBootError(message) {
  dismissSplash();
  const guestId = getActiveGuestId();
  const scopeLabel = guestId ? `guest slot (${guestId})` : "this device's";
  const rawKey = storeKeyForGuest();
  app.innerHTML = `
    <section class="screen p-4">
      <p class="eyebrow" style="color:var(--danger)">Startup error</p>
      <h1 class="display text-3xl mt-1">Your saved track would not load</h1>
      <p class="mt-3 text-sm" style="color:var(--mute)">Nothing was deleted. Download recovery data first, then clear only if that fails.</p>
      <p class="mt-2 text-xs" style="color:var(--mute)" id="boot-recovery-note"></p>
      <div class="mt-5 flex flex-col gap-2">
        <button type="button" class="btn btn-primary w-full" id="boot-recovery">Download recovery</button>
        <button type="button" class="btn w-full" id="boot-reset">Clear ${escapeHtml(scopeLabel)} data and reload</button>
      </div>
    </section>`;
  document.getElementById("boot-recovery")?.addEventListener("click", () => {
    const raw = getRecoveryData() || localStorage.getItem(rawKey);
    const note = document.getElementById("boot-recovery-note");
    if (!raw) {
      if (note) note.textContent = "No recovery file on this device. Import a backup after reloading.";
      return;
    }
    const blob = new Blob([raw], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `locked-in-recovery-${todayKey()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    if (note) note.textContent = "Recovery file downloaded.";
  });
  document.getElementById("boot-reset")?.addEventListener("click", () => {
    localStorage.removeItem(rawKey);
    if (!guestId) {
      localStorage.removeItem("marco-tracker-v3");
      localStorage.removeItem("marco-tracker-v2");
      localStorage.removeItem("marco-tracker-v1");
    }
    location.reload();
  });
}

function dismissSplash() {
  if (splashDismissed) return;
  splashDismissed = true;
  const splash = document.getElementById("app-splash");
  if (!splash) return;
  splash.classList.add("is-leaving");
  const remove = () => splash.remove();
  splash.addEventListener("transitionend", remove, { once: true });
  setTimeout(remove, 500);
}

function ensureTipsModal() {
  // Tips open only via explicit user action (open-tips).
}

function renderDesktopAside(curState, curUi, opts = {}) {
  if (!curState) return "";
  const isSample = curState.preset === "marco";
  const prog = challengeProgress(curState.challenge);
  const streak = computeStreak(curState);
  const realToday = todayKey();
  const completion = completionForDate(curState, realToday);
  const pct = completion.coreCount ? Math.round((completion.doneCore / completion.coreCount) * 100) : 0;
  const runValue = !prog.started && prog.status === "upcoming"
    ? `Starts in ${prog.daysUntilStart} ${prog.daysUntilStart === 1 ? "day" : "days"}`
    : prog.status === "completed"
      ? `Finished · Day ${prog.lengthDays}/${prog.lengthDays}`
      : `Day ${prog.dayNumber}/${prog.lengthDays}`;

  const lastBackup = formatBackupDate(curState.settings?.lastBackupAt);

  let contextCard = "";
  if (curUi.tab === "today") {
    const buildDays = Array.isArray(curState.settings?.buildDays)
      ? curState.settings.buildDays
      : defaultBuildDays();
    const buildLabels = DAY_NAMES.filter((_, idx) => buildDays.includes(idx));
    const maintLabels = DAY_NAMES.filter((_, idx) => !buildDays.includes(idx));
    const tomorrow = dateKey(addDays(parseDateKey(realToday), 1));
    const tomDow = new Date(`${tomorrow}T12:00:00`).getDay();
    const tomType = dayType(tomDow, curState) === "foundation" ? "Build" : "Rest";
    const tomFirst = sortBlocksChronological(resolveBlocksForDate(curState, tomorrow))[0];
    const tomFirstLabel = tomFirst?.time ? `first block ${formatTimeShort(tomFirst.time)}` : "no blocks yet";
    contextCard = `
      <section class="panel-quiet space-y-2">
        <p class="eyebrow mb-0">Week</p>
        <p class="text-sm" style="color:var(--text-soft)"><strong>Build:</strong> ${escapeHtml(buildLabels.length ? buildLabels.join(", ") : "none")}</p>
        <p class="text-sm" style="color:var(--text-soft)"><strong>Rest:</strong> ${escapeHtml(maintLabels.length ? maintLabels.join(", ") : "none")}</p>
        <p class="help-text pt-1">Tomorrow (${escapeHtml(DAY_NAMES[tomDow])}): ${escapeHtml(tomType)} · ${escapeHtml(tomFirstLabel)}</p>
      </section>`;
  } else {
    const blocks = resolveBlocksForDate(curState, realToday);
    const doneLookup = curState.completions?.[realToday] || {};
    const { focus, mode, missed = [] } = findNextCoreBlock(blocks, doneLookup, nowMinutes());
    const carriedSuffix = missed.length ? ` · ${missed.length} carried` : "";
    const pulseLine = completion.complete
      ? "Day sealed."
      : focus
        ? mode === "now"
          ? `Now: ${focus.label}${focus.time ? `, ${formatTimeShort(focus.time)}` : ""}${carriedSuffix}`
          : mode === "catchup"
            ? `Carried: ${focus.label}${focus.time ? `, ${formatTimeShort(focus.time)}` : ""}`
            : mode === "next"
              ? `Next: ${focus.label}${focus.time ? `, ${formatTimeShort(focus.time)}` : ""}${carriedSuffix}`
              : `Next: ${focus.label}${carriedSuffix}`
        : blocks.length
          ? `${completion.doneCore}/${completion.coreCount} core done`
          : "No blocks scheduled today.";
    contextCard = `
      <section class="panel-quiet space-y-2">
        <p class="eyebrow mb-0">Today</p>
        <p class="text-sm font-semibold" style="color:var(--text)">${escapeHtml(pulseLine)}</p>
      </section>`;
  }

  return `
    <section class="panel space-y-3">
      <p class="eyebrow mb-0">${isSample && !opts.hideSampleLabel ? "Sample track" : isSample ? "Current track" : "Your track"}</p>
      <p class="display text-3xl" style="color:var(--build)">${escapeHtml(runValue)}</p>
      <div class="desktop-rail-metrics">
        <div>
          <p class="help-text">Streak</p>
          <p class="display text-2xl">${streak}</p>
        </div>
        <div>
          <p class="help-text">Core today</p>
          <p class="display text-2xl">${completion.doneCore}/${completion.coreCount}</p>
        </div>
      </div>
      <div class="day-rail"><div class="day-rail-fill" style="width:${pct}%"></div></div>
    </section>
    ${contextCard}
    <section class="panel-quiet space-y-1.5">
      <p class="eyebrow mb-0">On this device</p>
      <p class="text-sm" style="color:var(--text-soft)">No account. Data stays here.</p>
      <p class="help-text">Last backup: ${escapeHtml(lastBackup)}</p>
      <p class="help-text">Backups live in Profile → Privacy & data.</p>
    </section>`;
}

function syncHashForCurrentTab({ replace = false } = {}) {
  if (typeof window === "undefined" || needsWelcome) return;
  const nextHash = hashForTab(ui.tab, state, ui);
  if (window.location.hash === nextHash) return;
  const url = buildHashUrl(window.location, nextHash);
  try {
    if (replace) window.history.replaceState(null, "", url);
    else window.history.pushState(null, "", url);
  } catch {
    /* ignore */
  }
}

function applyHashRoute(rawHash, { replaceInvalid = false } = {}) {
  if (typeof window === "undefined") return;
  const key = String(rawHash || "").replace(/^#/, "").trim().toLowerCase();
  if (key === "privacy") {
    setUi({ modal: "privacy" });
    return;
  }
  if (needsWelcome) return;
  const route = resolveHashRoute(rawHash, state);
  if (activeDirection) {
    const trimmed = String(rawHash || "").replace(/^#/, "").trim();
    unknownRouteHash = !route.valid && trimmed ? rawHash : null;
  }
  const patch = { tab: route.tab };
  if (route.todayMode) patch.todayMode = route.todayMode;
  if (route.hustleView) patch.hustleView = route.hustleView;
  if (route.fitnessTab) patch.fitnessTab = route.fitnessTab;
  if (route.launchFitnessShortcut) {
    const settings = state.fitnessSettings || defaultFitnessSettings();
    patch.modal = settings.prefsCaptured ? "workout-builder" : "fitness-prefs";
    patch.fitnessPrefsStep = 1;
    patch.fitnessPrefsMode = "build";
    patch.selectedMuscleGroups = [];
    patch.musclePresetBase = null;
    patch.muscleSearch = "";
    patch.workoutBuilderPreset = "custom";
  } else if (route.openPrivacy) {
    patch.modal = "privacy";
  }
  setUi(patch);
  if ((!route.valid && replaceInvalid) || route.redirected) {
    try {
      window.history.replaceState(null, "", buildHashUrl(window.location, route.canonicalHash));
    } catch {
      /* ignore */
    }
  }
}


/* --- No-jitter render commit (Marco live defect 2026-12-30) ---
   Selection/input changes used to remount the whole app (innerHTML), replay
   enter animations, drop button focus, and jump scroll. commitHtml patches
   the live DOM in place when the new tree has identical structure (the
   selection case: only classes/aria/text change), preserving nodes, focus,
   and every scroll position. Structural changes fall back to innerHTML with
   window + modal scroll and focus restored, animations suppressed. */
let lastCommitKey = null;
function syncNodeAttrs(live, next) {
  const focused = document.activeElement === live;
  for (const attr of [...live.attributes]) {
    if (!next.hasAttribute(attr.name)) live.removeAttribute(attr.name);
  }
  for (const attr of [...next.attributes]) {
    if (focused && attr.name === "value") continue;
    if (live.getAttribute(attr.name) !== attr.value) live.setAttribute(attr.name, attr.value);
  }
  if ("value" in live && "value" in next && !focused && live.value !== next.value) {
    live.value = next.value;
  }
  if ("checked" in live && "checked" in next && live.checked !== next.checked) {
    live.checked = next.checked;
  }
}
function patchTree(live, next) {
  if (live.nodeType !== next.nodeType) return false;
  if (live.nodeType === Node.TEXT_NODE) {
    if (live.nodeValue !== next.nodeValue) live.nodeValue = next.nodeValue;
    return true;
  }
  if (live.nodeType !== Node.ELEMENT_NODE) return true;
  if (live.tagName !== next.tagName) return false;
  if (live.childNodes.length !== next.childNodes.length) return false;
  syncNodeAttrs(live, next);
  for (let i = 0; i < live.childNodes.length; i++) {
    if (!patchTree(live.childNodes[i], next.childNodes[i])) return false;
  }
  return true;
}
function commitHtml(html, key) {
  const sameSurface = key === lastCommitKey && app.childNodes.length > 0;
  if (sameSurface) {
    const tpl = document.createElement("template");
    tpl.innerHTML = html;
    const nextNodes = [...tpl.content.childNodes];
    const liveNodes = [...app.childNodes];
    if (nextNodes.length === liveNodes.length) {
      // Trial on clones first so a structural mismatch never half-patches.
      const clones = liveNodes.map((n) => n.cloneNode(true));
      let ok = true;
      for (let i = 0; i < clones.length && ok; i++) ok = patchTree(clones[i], nextNodes[i]);
      if (ok) {
        for (let i = 0; i < liveNodes.length; i++) patchTree(liveNodes[i], nextNodes[i]);
        lastCommitKey = key;
        return "patched";
      }
    }
  }
  const winY = window.scrollY;
  const scrollers = [...app.querySelectorAll(".modal-scroll-inner, .modal-scroll-body, [data-scroll-preserve]")]
    .map((el) => el.scrollTop);
  app.classList.toggle("no-enter-anim", sameSurface);
  app.innerHTML = html;
  if (sameSurface) {
    window.scrollTo(0, winY);
    [...app.querySelectorAll(".modal-scroll-inner, .modal-scroll-body, [data-scroll-preserve]")]
      .forEach((el, i) => { if (scrollers[i] != null) el.scrollTop = scrollers[i]; });
  }
  lastCommitKey = key;
  return "remounted";
}

function render() {
  if (fitnessPointerDragging) return;
  if (!state) {
    renderBootError("Saved profile data is missing or corrupt.");
    return;
  }
  try {
  syncThemeAndTextSize(state);
  const storageAlertHtml = renderStorageAlertBanner(getStorageAlert());
  const toast =
    activeDirection && ui.tab === "today" && !ui.toast?.action
      ? ""
      : renderToast(ui.toast);

  if (needsWelcome) {
    document.title = "Locked-In";
    const entryModal =
      ui.modal === "privacy"
        ? renderPrivacyModal({ fromEntry: true })
        : ui.welcomeStage === "onboarding"
          ? renderWelcomeModal(ui, state)
          : "";
    const activeModal = entryModal
      ? ui.modal || (ui.welcomeStage === "onboarding" ? "welcome" : null)
      : null;
    const focusSnap = captureFocus();
    const modalJustOpened = Boolean(activeModal) && activeModal !== lastTrappedModal;
    const modalJustClosed = Boolean(lastTrappedModal) && !activeModal;
    if (!lastTrappedModal && activeModal) {
      modalOpener = captureModalOpener();
    }
    commitHtml(activeDirection
      ? renderDirectionEntryShell(activeDirection, {
          ui,
          state,
          storageAlertHtml,
          entryModal,
          toast,
          locationLike: window.location,
        })
      : `
      <div class="app-entry-frame">
        ${storageAlertHtml}
        ${renderStrangerEntry(ui, state)}
      </div>
      ${entryModal}
      <div class="toast-lane" data-region="toast-lane">${toast}</div>
    `, `entry:${activeModal || "none"}:${ui.welcomeStage || ""}`);
    settleEntrySkeleton();
    restoreFocus(focusSnap);
    if (modalJustClosed) {
      restoreModalOpenerFocus(modalOpener);
      modalOpener = null;
      lastInteractionTrigger = null;
    }
    trapModalFocus({
      focusFirst: modalJustOpened && Boolean(activeModal) && ui.modal !== "add-exercise",
    });
    lastTrappedModal = activeModal;
    requestAnimationFrame(() => dismissSplash());
    return;
  }

  const needsCommit =
    !state.challenge?.startDate &&
    ui.modal !== "welcome" &&
    !needsWelcome &&
    ui.modal !== "tips" &&
    ui.modal !== "privacy" &&
    !state.settings?.onboardingCompleted;

  if (
    !activeDirection &&
    preferTodayPatch &&
    !needsCommit &&
    !ui.celebrate &&
    !ui.modal &&
    ui.tab === "today" &&
    (ui.todayMode || "track") === "track"
  ) {
    preferTodayPatch = false;
    if (patchTodayTrack(app, state, ui, { canInstall: canInstallPwa })) {
      const desktopRail = app.querySelector('[data-region="desktop-rail"]');
      if (desktopRail) desktopRail.innerHTML = renderDesktopAside(state, ui);
      patchToastInPlace();
      scheduleNextBlockReminder(state, ui.selectedDate || todayKey());
      return;
    }
  }
  preferTodayPatch = false;

  if (
    preferFitnessPatch &&
    !needsCommit &&
    !ui.celebrate &&
    !ui.modal &&
    ui.tab === "freelance" &&
    (ui.hustleView || "fitness") === "fitness"
  ) {
    preferFitnessPatch = false;
    if (patchFitnessExpandState(app, state, ui)) return;
  }
  preferFitnessPatch = false;

  if (
    preferFitnessSetPatch &&
    !needsCommit &&
    !ui.celebrate &&
    !ui.modal &&
    ui.tab === "freelance" &&
    (ui.hustleView || "fitness") === "fitness"
  ) {
    preferFitnessSetPatch = false;
    if (patchFitnessSetCommit(app, state, ui)) return;
  }
  preferFitnessSetPatch = false;

  if (preferAddExerciseSearchPatch && ui.modal === "add-exercise") {
    preferAddExerciseSearchPatch = false;
    if (patchAddExerciseResults(app, ui, state.fitnessSettings)) return;
  }
  preferAddExerciseSearchPatch = false;

  if (preferMusclePickerPatch && ui.modal === "workout-builder") {
    preferMusclePickerPatch = false;
    if (patchMusclePicker(app, ui, state)) return;
  }
  preferMusclePickerPatch = false;

  if (preferBodyWeightSkip) {
    preferBodyWeightSkip = false;
    return;
  }

  const tabChanged = lastTab != null && lastTab !== ui.tab;
  lastTab = ui.tab;
  if (tabChanged) {
    try {
      window.scrollTo(0, 0);
    } catch {
      /* ignore */
    }
  }
  const effectiveTab =
    ui.tab === "miles" || (ui.tab === "freelance" && !surfaceModules(state).fitness)
      ? "today"
      : ui.tab;
  document.title = `${tabLabelFor(effectiveTab, state)} · Locked-In`;

  let body = "";
  if (effectiveTab === "proof") body = activeDirection ? "" : renderProof(state, ui);
  else if (effectiveTab === "freelance") body = renderFreelance(state, ui);
  else if (effectiveTab === "profile") body = renderProfile(state, ui, listProfiles());
  else body = activeDirection ? "" : renderToday(state, ui, { canInstall: canInstallPwa });

  if (activeDirection) {
    body = renderDirectionBody(activeDirection, effectiveTab, state, ui, {
      canInstall: canInstallPwa,
      unknownRouteHash,
      fallbackBody: body,
    });
  }

  let modal = "";
  if (needsCommit) modal = renderCommitModal(state);
  else if (ui.modal === "confirm") modal = renderConfirmModal(ui);
  else if (ui.modal === "import-preview") modal = renderImportPreviewModal(ui, listProfiles());
  else if (ui.modal === "edit-confirm") modal = renderEditConfirmModal();
  else if (ui.modal === "block-editor") modal = renderBlockEditorModal(ui);
  else if (ui.modal === "profile-editor") modal = renderProfileEditorModal(ui, listProfiles());
  else if (ui.modal === "delete-profile") modal = renderDeleteProfileModal(ui);
  else if (ui.modal === "reset-confirm") modal = renderResetConfirmModal(state);
  else if (ui.modal === "restart-onboarding") modal = renderRestartOnboardingModal(state);
  else if (ui.modal === "welcome") modal = renderWelcomeModal(ui, state);
  else if (ui.modal === "privacy") modal = renderPrivacyModal();
  else if (ui.modal === "tips") modal = renderTipsModal(state, ui);
  else if (ui.modal === "add-exercise") modal = renderAddExerciseModal(ui, state.fitnessSettings);
  else if (ui.modal === "fitness-prefs" || ui.modal === "workout-setup")
    modal = renderFitnessPrefsModal(ui, state);
  else if (ui.modal === "workout-builder") modal = renderWorkoutBuilderModal(ui, state);
  else if (ui.modal === "workout-detail") modal = renderWorkoutDetailModal(state, ui);
  else if (ui.modal === "shift-sheet") modal = renderShiftSheet(ui, state);

  const celebrate = ui.celebrate
    ? ui.celebrate.type === "fitness"
      ? renderFitnessCelebrate(ui.celebrate, ui)
      : activeDirection
        ? renderDirectionCelebrate(activeDirection, ui.celebrate, state)
        : renderCelebrate(ui.celebrate, state)
    : "";

  const activeModal = ui.celebrate
    ? `celebrate:${ui.celebrate.type || "day"}`
    : modal
      ? ui.modal || (needsCommit ? "commit" : null)
      : ui.openExerciseMenu
        ? "exercise-menu"
        : null;

  let savedModalScroll = null;
  if (lastTrappedModal && activeModal === lastTrappedModal) {
    const scroller = app.querySelector(".modal-scroll-inner");
    if (scroller) savedModalScroll = scroller.scrollTop;
  }

  const focusSnap = captureFocus();
  const modalJustOpened = Boolean(activeModal) && activeModal !== lastTrappedModal;
  const modalJustClosed = Boolean(lastTrappedModal) && !activeModal;
  if (!lastTrappedModal && activeModal) {
    modalOpener = captureModalOpener();
  }

  commitHtml(activeDirection
    ? renderDirectionShell(activeDirection, {
        state,
        ui,
        body,
        modal,
        celebrate,
        toast,
        storageAlertHtml,
        needsCommit,
        tabChanged,
        renderDesktopAside,
        locationLike: window.location,
      })
    : `
    <div class="app-shell">
      ${needsCommit ? "" : renderNav(ui.tab, state)}
      <main class="app-main">
        <div class="screen-fade ${tabChanged ? "is-entering" : ""}" data-app-body>
          ${storageAlertHtml}
          ${body}
        </div>
      </main>
      ${needsCommit ? "" : `<aside class="desktop-rail" data-region="desktop-rail" aria-label="Track context">${renderDesktopAside(state, ui)}</aside>`}
    </div>
    ${modal}
    ${celebrate}
    <div class="toast-lane" data-region="toast-lane">${toast}</div>
  `, `shell:${ui.tab}:${activeModal || "none"}:${ui.celebrate ? ui.celebrate.type : "none"}:${needsCommit ? "commit" : ""}`);

  if (activeDirection && ui.tab === "today") {
    const liveEl = app.querySelector("[data-direction-live]");
    if (liveEl) announceDirectionLive(liveEl.textContent);
  }
  settleEntrySkeleton();

  if (savedModalScroll != null && activeModal === lastTrappedModal) {
    const nextScroller = app.querySelector(".modal-scroll-inner");
    if (nextScroller) nextScroller.scrollTop = savedModalScroll;
  }

  restoreFocus(focusSnap);
  if (modalJustClosed) {
    restoreModalOpenerFocus(modalOpener);
    modalOpener = null;
    lastInteractionTrigger = null;
  }
  trapModalFocus({
    focusFirst: modalJustOpened && Boolean(activeModal) && ui.modal !== "add-exercise",
  });
  if (modalJustOpened && activeModal === "workout-builder") {
    // Entry always starts at the top: header, presets, then search/map.
    // Double rAF lands after trap-focus + sheet-enter, which could leave
    // the body scrolled mid-content on some entry paths.
    const resetBuilderScroll = () => {
      const sheet = app.querySelector(".workout-builder-modal");
      const scroller = sheet?.querySelector(".modal-scroll-inner");
      if (sheet) sheet.scrollTop = 0;
      if (scroller) scroller.scrollTop = 0;
    };
    resetBuilderScroll();
    requestAnimationFrame(() => requestAnimationFrame(resetBuilderScroll));
  }
  lastTrappedModal = activeModal;

  scheduleNextBlockReminder(state, ui.selectedDate || todayKey());
  ensureTipsModal();
  requestAnimationFrame(() => dismissSplash());
  } catch (error) {
    console.error("render failed", error);
    renderBootError(error?.message || "Render failed");
  }
}

function withPlanFriction(action) {
  if (state.challenge?.status === "active") {
    pendingPlanAction = action;
    setUi({ modal: "edit-confirm" });
    return;
  }
  action();
}

function getBlocksContext(mode, day, date) {
  if (mode === "date") return resolveBlocksForDate(state, date).map((b) => ({ ...b }));
  return blocksFor(state, day).map((b) => ({ ...b }));
}

function saveBlocksContext(mode, day, date, blocks, note) {
  if (mode === "date") updateDateBlocks(date, blocks, note);
  else updateDayBlocks(day, blocks, note);
}

function maybeCelebrate(date) {
  const c = completionForDate(state, date);
  if (c.complete && !state.celebrations?.[date]) {
    hapticSuccess();
    if (!state.settings?.tourCompleted) {
      updateSettings({ tourCompleted: true });
    }
    setUi({
      celebrate: {
        date,
        doneCore: c.doneCore,
        coreCount: c.coreCount,
      },
    });
  }
}

/** Seal a fitness session and open the full-screen completion screen. */
function sealFitnessSession(sessionId) {
  if (!sessionId) return false;
  if (ui.celebrate?.type === "fitness") return false;
  const session = (state.fitnessLog || []).find((w) => w.id === sessionId);
  if (!session || session.completedAt) {
    showToast("Workout already sealed. History has it.");
    return false;
  }
  const gate = canCompleteWorkout(session);
  if (!gate.ok) {
    showToast(gate.reason || "Not sealed yet. Fill weight and reps on every set.");
    return false;
  }
  const payload = completeWorkout(sessionId);
  if (!payload) return false;
  hapticSuccess();
  setUi({
    celebrate: payload,
    fitnessTab: "today",
    restTimer: null,
    fitnessOpenExerciseId: null,
    fitnessOpenMode: "multi",
    fitnessOpenIds: [],
    fitnessCooldownChecked: [],
    fitnessCooldownSkipped: false,
  });
  return true;
}

/** End session early with partial celebrate. */
function endFitnessSessionEarly(sessionId) {
  if (!sessionId) return false;
  if (ui.celebrate?.type === "fitness") return false;
  const session = (state.fitnessLog || []).find((w) => w.id === sessionId);
  if (!session || session.completedAt) {
    showToast("Workout already sealed. History has it.");
    return false;
  }
  const hasWork =
    (session.exercises || []).some((ex) => (ex.sets || []).some((s) => s.done)) ||
    (session.exercises || []).length > 0;
  if (!hasWork) {
    showToast("Log a set first, then seal.");
    return false;
  }
  openConfirm({
    title: "End workout now?",
    message: "Logged sets save. Unfinished sets stay open.",
    confirmLabel: "End workout",
    cancelLabel: "Keep training",
    onConfirm: () => {
      const payload = endWorkoutSession(sessionId);
      if (!payload) return;
      hapticSuccess();
      setUi({
        celebrate: payload,
        fitnessTab: "today",
        restTimer: null,
        fitnessOpenExerciseId: null,
        fitnessOpenMode: "multi",
        fitnessOpenIds: [],
        fitnessCooldownChecked: [],
        fitnessCooldownSkipped: false,
      });
    },
  });
  return true;
}

function downloadExport() {
  const blob = new Blob([exportBackup()], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = backupFilename();
  a.click();
  URL.revokeObjectURL(url);
  markBackupExported();
  showToast("Backup downloaded");
}

function closeDateField(field) {
  if (!field) return;
  field.classList.remove("is-open");
  const trigger = field.querySelector(".date-field-trigger");
  const popover = field.querySelector(".date-popover");
  if (trigger) trigger.setAttribute("aria-expanded", "false");
  if (popover) popover.hidden = true;
  trapModalFocus({ focusFirst: false });
}

function closeAllDateFields(except = null) {
  app.querySelectorAll(".date-field.is-open").forEach((field) => {
    if (except && field === except) return;
    closeDateField(field);
  });
}

function openDateField(field) {
  if (!field) return;
  closeAllDateFields(field);
  const input = field.querySelector(".date-field-input");
  const popover = field.querySelector(".date-popover");
  const host = popover?.querySelector("[data-date-cal-host]") || popover;
  const trigger = field.querySelector(".date-field-trigger");
  const selected = input?.value || todayKey();
  const [y, m] = selected.split("-").map(Number);
  if (host) {
    host.innerHTML = renderDateCal({
      selected,
      viewYear: y,
      viewMonth: m - 1,
    });
  }
  if (popover) popover.hidden = false;
  field.classList.add("is-open");
  if (trigger) trigger.setAttribute("aria-expanded", "true");
  trapModalFocus({ focusFirst: false });
  requestAnimationFrame(() => {
    const focusDay =
      popover?.querySelector(".date-cal-day.is-selected") ||
      popover?.querySelector(".date-cal-day.is-today") ||
      popover?.querySelector(".date-cal-day:not(.is-outside)");
    try {
      focusDay?.focus({ preventScroll: true });
    } catch {
      /* ignore */
    }
  });
}

function refreshDateCal(field, viewYear, viewMonth) {
  const popover = field?.querySelector(".date-popover");
  const host = popover?.querySelector("[data-date-cal-host]") || popover;
  const input = field?.querySelector(".date-field-input");
  if (!host) return;
  host.innerHTML = renderDateCal({
    selected: input?.value || todayKey(),
    viewYear,
    viewMonth,
  });
  requestAnimationFrame(() => {
    const focusDay =
      popover.querySelector(".date-cal-day.is-selected") ||
      popover.querySelector(".date-cal-day.is-today:not(.is-outside)") ||
      popover.querySelector(".date-cal-day:not(.is-outside)");
    try {
      focusDay?.focus({ preventScroll: true });
    } catch {
      /* ignore */
    }
  });
}

function commitDateFieldValue(field, key) {
  if (!field || !key) return;
  const input = field.querySelector(".date-field-input");
  const valueEl = field.querySelector(".date-field-value");
  if (input) input.value = key;
  if (valueEl) valueEl.textContent = formatDateFieldDisplay(key);
  closeDateField(field);
  const action = input?.dataset?.action;
  if (action === "set-override-date") {
    const day = new Date(`${key}T12:00:00`).getDay();
    setUi({ overrideDate: key, selectedDay: day });
    return;
  }
  if (action === "select-today-date") {
    const day = new Date(`${key}T12:00:00`).getDay();
    setUi({
      selectedDate: key,
      selectedDay: day,
      openBlockMenuIndex: null,
    });
    return;
  }
  if (input) {
    input.dispatchEvent(new Event("change", { bubbles: true }));
  }
}

function clearModalState() {
  pendingPlanAction = null;
  pendingConfirmFn = null;
  setUi({
    modal: null,
    confirmDialog: null,
    pendingImport: null,
    editingBlock: null,
    editingEvent: null,
    editingUber: null,
    editingOutreach: null,
    editingProfile: null,
    deletingProfile: null,
    fitnessAddSession: null,
    fitnessAddPairId: null,
    fitnessAddPairType: null,
    fitnessSearch: "",
    fitnessMuscle: "all",
    fitnessListFilter: "all",
    workoutSetupPreserveSelection: false,
    fitnessEquipmentFilter: null,
    viewingWorkoutId: null,
    shiftSheetType: null,
    replaceExercise: null,
    openExerciseMenu: null,
    openBlockMenuIndex: null,

    tipsTrack: null,
    rebuildSessionId: null,
    muscleSearch: "",
    selectedMuscleGroups: ui.modal === "workout-builder" ? [] : ui.selectedMuscleGroups,
  });
}

let modalFocusHandler = null;
let lastTrappedModal = null;
let fitnessSearchTimer = null;

function captureModalOpener() {
  const active = document.activeElement;
  let el = null;
  if (
    active &&
    active !== document.body &&
    app.contains(active) &&
    !active.closest?.('[role="dialog"], .exercise-menu-sheet')
  ) {
    el = active;
  } else if (
    lastInteractionTrigger &&
    lastInteractionTrigger.isConnected &&
    app.contains(lastInteractionTrigger) &&
    !lastInteractionTrigger.closest?.('[role="dialog"], .exercise-menu-sheet')
  ) {
    el = lastInteractionTrigger;
  }
  if (!el) return null;
  const detailsPath = [];
  let node = el.parentElement;
  while (node && node !== app) {
    if (node.tagName === "DETAILS") {
      const summary = node.querySelector(":scope > summary");
      const text = summary ? String(summary.textContent || "").trim() : "";
      if (text) detailsPath.unshift(text);
    }
    node = node.parentElement;
  }
  return {
    id: el.id || null,
    action: el.dataset?.action || null,
    dataset: { ...(el.dataset || {}) },
    tag: el.tagName,
    detailsPath,
  };
}

function camelToKebab(str) {
  return String(str || "").replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);
}

function restoreModalOpenerFocus(opener) {
  if (!opener) return;
  let matchedDetails = null;
  let searchRoot = app;
  for (const summaryText of opener.detailsPath || []) {
    const detailsList = [...searchRoot.querySelectorAll("details")];
    const match = detailsList.find((d) => {
      const s = d.querySelector(":scope > summary");
      return s && String(s.textContent || "").trim() === summaryText;
    });
    if (match) {
      match.open = true;
      matchedDetails = match;
      searchRoot = match;
    }
  }

  let target = null;
  if (opener.id) {
    target = app.querySelector(`#${CSS.escape(opener.id)}`);
  }
  if (!target && opener.action) {
    let selector = `[data-action="${CSS.escape(opener.action)}"]`;
    for (const [key, val] of Object.entries(opener.dataset || {})) {
      if (key === "action" || val == null) continue;
      selector += `[data-${CSS.escape(camelToKebab(key))}="${CSS.escape(String(val))}"]`;
    }
    target = app.querySelector(selector);
    if (!target) {
      target = app.querySelector(`[data-action="${CSS.escape(opener.action)}"]`);
    }
  }

  if (target && !target.disabled && !target.closest("details:not([open])")) {
    try {
      target.focus({ preventScroll: true });
      return;
    } catch {
      /* ignore */
    }
  }

  if (matchedDetails) {
    const summary = matchedDetails.querySelector(":scope > summary");
    if (summary) {
      try {
        summary.focus({ preventScroll: true });
        return;
      } catch {
        /* ignore */
      }
    }
  }

  const fallbackRoot = app.querySelector("main, .entry-shell") || app;
  const fallback =
    fallbackRoot.querySelector(
      'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex]:not([tabindex="-1"])'
    ) || fallbackRoot.querySelector("h1");
  if (fallback) {
    if (fallback.tagName === "H1" && !fallback.hasAttribute("tabindex")) {
      fallback.setAttribute("tabindex", "-1");
    }
    try {
      fallback.focus({ preventScroll: true });
    } catch {
      /* ignore */
    }
  }
}

function captureFocus() {
  const el = document.activeElement;
  if (!el || el === document.body || !app.contains(el)) return null;
  const tag = el.tagName;
  const isField = ["INPUT", "TEXTAREA", "SELECT"].includes(tag) || el.isContentEditable;
  if (!isField && !el.dataset?.action) return null;
  return {
    id: el.id || null,
    name: el.getAttribute("name") || null,
    action: el.dataset?.action || null,
    field: el.dataset?.field || null,
    session: el.dataset?.session || null,
    exercise: el.dataset?.exercise || null,
    set: el.dataset?.set || null,
    value: el.value,
    dataset: { ...el.dataset },
    start: typeof el.selectionStart === "number" ? el.selectionStart : null,
    end: typeof el.selectionEnd === "number" ? el.selectionEnd : null,
  };
}

function restoreFocus(snap) {
  if (!snap) return;
  let next = null;
  if (snap.id) next = app.querySelector(`#${CSS.escape(snap.id)}`);
  if (!next && snap.action === "fitness-set-field" && snap.session && snap.exercise && snap.set && snap.field) {
    next = app.querySelector(
      `[data-action="fitness-set-field"][data-session="${CSS.escape(snap.session)}"][data-exercise="${CSS.escape(snap.exercise)}"][data-set="${CSS.escape(snap.set)}"][data-field="${CSS.escape(snap.field)}"]`
    );
  }
  if (!next && snap.name) {
    next = app.querySelector(`[name="${CSS.escape(snap.name)}"]`);
  }
  if (!next && snap.action && snap.dataset) {
    const sig = Object.entries(snap.dataset)
      .map(([k, v]) => `[data-${k.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}="${CSS.escape(String(v))}"]`)
      .join("");
    next = app.querySelector(sig);
  }
  if (!next && snap.action === "toggle-muscle-group" && snap.dataset?.group) {
    // The exact control is gone (a deselected chip unmounts): land on the
    // same group's labelled cell, never the first match (the SVG map rect).
    next =
      app.querySelector(
        `[data-action="toggle-muscle-group"][data-group="${CSS.escape(snap.dataset.group)}"][data-pick-source="cell"]`
      ) ||
      app.querySelector(
        `[data-action="toggle-muscle-group"][data-group="${CSS.escape(snap.dataset.group)}"]`
      );
  }
  if (!next && snap.action) {
    next = app.querySelector(`[data-action="${CSS.escape(snap.action)}"]`);
  }
  if (!next) return;
  try {
    next.focus({ preventScroll: true });
    const len = String(next.value ?? "").length;
    if (typeof next.setSelectionRange === "function") {
      try {
        if (snap.start != null) {
          next.setSelectionRange(Math.min(snap.start, len), Math.min(snap.end ?? snap.start, len));
        } else {
          next.setSelectionRange(len, len);
        }
      } catch {
        try {
          next.setSelectionRange(len, len);
        } catch {
          /* ignore */
        }
      }
    }
  } catch {
    /* ignore */
  }
}

function restoreMusclePickerScroll(modalTop, chipLeft) {
  const apply = () => {
    const scroller = app.querySelector(".workout-builder-modal .modal-scroll-inner");
    if (scroller && modalTop != null) scroller.scrollTop = modalTop;
    const chipRow = app.querySelector(".muscle-selected-row");
    if (chipRow && chipLeft != null) {
      chipRow.scrollLeft = Math.min(chipLeft, Math.max(0, chipRow.scrollWidth - chipRow.clientWidth));
    }
  };
  apply();
  requestAnimationFrame(apply);
}

/* Muscle picker controls share data-action + data-group across the map rect,
   the selected chip, and the labelled cell, so focus must be restored by
   data-pick-source too or the first DOM match (the SVG rect) steals it.
   A deselected chip unmounts, so it falls back to the same group's cell.
   Called explicitly after toggle because a tap does not focus a button on
   every platform (iOS Safari), leaving captureFocus nothing to restore. */
function focusMusclePickControl(source, group, lobe = null) {
  if (!group) return;
  const bySource = (s) =>
    app.querySelector(
      `[data-action="toggle-muscle-group"][data-group="${CSS.escape(group)}"][data-pick-source="${CSS.escape(s)}"]`
    );
  const exactLobeEl =
    source === "map" && lobe != null
      ? app.querySelector(
          `[data-action="toggle-muscle-group"][data-group="${CSS.escape(group)}"][data-pick-source="map"][data-pick-lobe="${CSS.escape(String(lobe))}"]`
        )
      : null;
  // Second lobes are aria-hidden pointer-only targets; never park focus on
  // one (screen readers would announce nothing). Fall back to the same
  // group's tabbable lobe 0 via bySource("map") below.
  const exactLobe =
    exactLobeEl && exactLobeEl.getAttribute("aria-hidden") !== "true" ? exactLobeEl : null;
  const target =
    exactLobe ||
    (source && bySource(source)) ||
    bySource("cell") ||
    app.querySelector(
      `[data-action="toggle-muscle-group"][data-group="${CSS.escape(group)}"]`
    );
  try {
    target?.focus({ preventScroll: true });
  } catch {
    /* ignore */
  }
}

function patchRestTimerBar() {
  const bar = app.querySelector(".rest-timer-bar .rest-timer-count");
  const timer = ui.restTimer;
  if (!bar || !timer?.endsAt) return false;
  const left = Math.max(0, Math.ceil((timer.endsAt - Date.now()) / 1000));
  const mm = String(Math.floor(left / 60));
  const ss = String(left % 60).padStart(2, "0");
  bar.textContent = `${mm}:${ss}`;
  return true;
}

function commitFitnessSetField(el) {
  if (!el?.dataset?.session || !el.dataset.exercise || !el.dataset.set || !el.dataset.field) return;
  const value = el.dataset.field === "reps" ? parseInt(el.value, 10) : parseFloat(el.value);
  preferFitnessSetPatch = true;
  updateFitnessSet(el.dataset.session, el.dataset.exercise, el.dataset.set, {
    [el.dataset.field]: Number.isFinite(value) ? value : 0,
  });
}

function commitBodyWeight(el) {
  const raw = String(el?.value || "").trim();
  const n = parseFloat(raw);
  preferBodyWeightSkip = true;
  if (!raw || !Number.isFinite(n) || n <= 0) {
    patchFitnessSettings({ bodyWeight: null, bodyWeightEntered: false });
    return;
  }
  patchFitnessSettings({ bodyWeight: n, bodyWeightEntered: true });
}

function placeCaretAtEnd(el) {
  if (!el || typeof el.setSelectionRange !== "function") return;
  const len = String(el.value ?? "").length;
  try {
    el.setSelectionRange(len, len);
  } catch {
    /* ignore */
  }
}

function getActiveTrapContainer() {
  return (
    app.querySelector(".date-field.is-open .date-popover:not([hidden])") ||
    app.querySelector('.celebrate[role="dialog"]') ||
    app.querySelector('.modal-backdrop [role="dialog"]') ||
    app.querySelector('.exercise-menu-sheet[role="menu"]') ||
    app.querySelector('[role="dialog"]')
  );
}

function getFocusableElements(container) {
  if (!container) return [];
  return [
    ...container.querySelectorAll(
      'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
    ),
  ].filter((el) => !el.closest("[hidden]") && el.getAttribute("aria-hidden") !== "true");
}

function trapModalFocus({ focusFirst = false } = {}) {
  if (modalFocusHandler) {
    document.removeEventListener("keydown", modalFocusHandler);
    modalFocusHandler = null;
  }
  const sheet = getActiveTrapContainer();
  if (!sheet) return;
  const focusable = getFocusableElements(sheet);
  if (!focusable.length) return;
  const activeInside = sheet.contains(document.activeElement);
  if (focusFirst && !activeInside) {
    const first = focusable[0];
    requestAnimationFrame(() => {
      try {
        first.focus({ preventScroll: true });
      } catch {
        /* ignore */
      }
    });
  }
  modalFocusHandler = (e) => {
    if (e.key !== "Tab") return;
    const activeContainer = getActiveTrapContainer();
    if (!activeContainer) return;
    const items = getFocusableElements(activeContainer);
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    const inside = activeContainer.contains(document.activeElement);
    if (e.shiftKey && (!inside || document.activeElement === first)) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && (!inside || document.activeElement === last)) {
      e.preventDefault();
      first.focus();
    }
  };
  document.addEventListener("keydown", modalFocusHandler);
}

app.addEventListener("click", (event) => {
  if (!lastTrappedModal) {
    lastInteractionTrigger =
      event.target?.closest?.("button, a, summary, input, [tabindex], [data-action]") || null;
  }
  // Modals close only via Cancel / Back / close-modal — not empty backdrop taps.
  const t = event.target.closest("[data-action]");
  if (!t) {
    if (!event.target.closest(".date-field")) closeAllDateFields();
    return;
  }
  const action = t.dataset.action;
  if (action === "set-body-weight" || action === "fitness-set-field") return;

  if (action === "toggle-date-picker") {
    const field = t.closest(".date-field");
    if (!field) return;
    if (field.classList.contains("is-open")) closeDateField(field);
    else openDateField(field);
    return;
  }

  if (action === "date-cal-prev" || action === "date-cal-next") {
    const field = t.closest(".date-field");
    const cal = t.closest(".date-cal");
    if (!field || !cal) return;
    let y = Number(cal.dataset.viewYear);
    let m = Number(cal.dataset.viewMonth);
    if (action === "date-cal-prev") {
      m -= 1;
      if (m < 0) {
        m = 11;
        y -= 1;
      }
    } else {
      m += 1;
      if (m > 11) {
        m = 0;
        y += 1;
      }
    }
    refreshDateCal(field, y, m);
    return;
  }

  if (action === "date-cal-today") {
    const field = t.closest(".date-field");
    commitDateFieldValue(field, todayKey());
    return;
  }

  if (action === "date-cal-close") {
    const field = t.closest(".date-field");
    closeDateField(field);
    field?.querySelector(".date-field-trigger")?.focus({ preventScroll: true });
    return;
  }

  if (action === "date-pick") {
    const field = t.closest(".date-field");
    commitDateFieldValue(field, t.dataset.date);
    return;
  }

  if (!t.closest(".date-field")) closeAllDateFields();

  if (action === "close-modal") {
    const wasPrivacy = ui.modal === "privacy";
    clearModalState();
    if (wasPrivacy && !needsWelcome && window.location.hash === "#privacy") {
      syncHashForCurrentTab({ replace: true });
    }
    return;
  }

  if (action === "confirm-dialog-accept") {
    const fn = pendingConfirmFn;
    pendingConfirmFn = null;
    setUi({ modal: null, confirmDialog: null });
    if (fn) fn();
    return;
  }

  if (action === "app-undo") {
    const fn = pendingUndoFn;
    pendingUndoFn = null;
    toastController.completeUndo();
    if (fn) fn();
    toastController.showToast("Change undone");
    return;
  }

  if (action === "dismiss-storage-alert") {
    dismissStorageAlert();
    return;
  }

  if (action === "download-recovery") {
    const raw = getRecoveryData();
    if (!raw) {
      showToast("No recovery file on this device. Import a backup instead.");
      return;
    }
    const blob = new Blob([raw], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `locked-in-recovery-${todayKey()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("Recovery file downloaded");
    return;
  }

  if (action === "confirm-import-backup") {
    const rawText = ui.pendingImport?.rawText;
    if (!rawText) {
      clearModalState();
      return;
    }
    try {
      importBackup(rawText);
      syncThemeAndTextSize(state, { force: true });
      clearModalState();
      setUi({
        flash: { type: "ok", message: "Backup imported. This device now shows the restored track." },
        tab: "profile",
      });
    } catch (error) {
      console.warn(error);
      clearModalState();
      showFlash("error", formatBackupImportError(error));
    }
    return;
  }

  if (action === "set-tab") {
    unknownRouteHash = null;
    if (t.dataset.tab === "today") {
      resetToTodayUi();
      setUi({ tab: "today" });
    } else if (t.dataset.tab === "plan") {
      setUi({ tab: "today", todayMode: "edit" });
    } else {
      setUi({ tab: t.dataset.tab });
    }
    syncHashForCurrentTab();
    try {
      window.scrollTo(0, 0);
    } catch {
      /* ignore */
    }
    return;
  }

  if (action === "today-mode") {
    setUi({ todayMode: t.dataset.mode, tab: "today" });
    window.scrollTo?.(0, 0);
    return;
  }

  if (
    action === "hustle-tab" ||
    action === "hustle-view" ||
    action === "set-hustle-mode" ||
    action === "load-hustle-starter" ||
    action === "open-hustle-editor" ||
    action === "hustle-editor-tab" ||
    action === "hustle-flow-delete" ||
    action === "hustle-flow-move" ||
    action === "hustle-ramp-delete" ||
    action === "add-outreach" ||
    action === "edit-outreach" ||
    action === "delete-outreach" ||
    action === "set-outreach-status" ||
    action === "toggle-hustle" ||
    action === "copy-script" ||
    action === "add-uber" ||
    action === "edit-uber" ||
    action === "delete-uber" ||
    action === "set-app-mode" ||
    action === "welcome-app-mode"
  ) {
    return;
  }

  if (action === "fitness-tab") {
    setUi({ fitnessTab: t.dataset.tab, fitnessHistoryPage: 0, fitnessHistoryFocus: null });
    return;
  }

  if (action === "fitness-history-focus") {
    const next = t.dataset.focus || null;
    setUi({ fitnessHistoryFocus: ui.fitnessHistoryFocus === next ? null : next });
    return;
  }

  if (action === "start-workout") {
    startWorkout();
    showToast("Workout started");
    return;
  }

  if (action === "open-workout-builder") {
    const settings = state.fitnessSettings || defaultFitnessSettings();
    const prefs = Boolean(settings.prefsCaptured);
    setUi({
      modal: prefs ? "workout-builder" : "workout-setup",
      fitnessPrefsMode: "build",
      selectedMuscleGroups: [],
      muscleSearch: "",
      musclePresetBase: null,
      workoutBuilderPreset: "custom",
      workoutBuilderFromSetup: false,
      workoutSetupPreserveSelection: false,
    });
    if (prefs) {
      requestAnimationFrame(() => {
        const scroller = document.querySelector(".modal-scroll-inner");
        if (scroller) scroller.scrollTop = 0;
      });
    }
    return;
  }

  if (action === "workout-builder-change-gear") {
    setUi({
      modal: "workout-setup",
      fitnessPrefsMode: "build",
      workoutSetupPreserveSelection: true,
    });
    requestAnimationFrame(() => {
      const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
      document.getElementById("fitness-prefs-equipment")?.scrollIntoView({
        behavior: reduced ? "auto" : "smooth",
        block: "start",
      });
    });
    return;
  }

  if (action === "workout-builder-back") {
    if (!ui.workoutBuilderFromSetup) {
      setUi({ modal: null, workoutBuilderFromSetup: false });
      return;
    }
    setUi({
      modal: "workout-setup",
      fitnessPrefsMode: "build",
      workoutBuilderFromSetup: false,
    });
    return;
  }

  if (action === "open-fitness-prefs") {
    setUi({
      modal: "workout-setup",
      fitnessPrefsMode: "edit",
      fitnessSessionMenuOpen: false,
      fitnessRestPresetsOpen: false,
    });
    return;
  }

  if (action === "fitness-prefs-continue" || action === "workout-setup-continue") {
    const settings = state.fitnessSettings || defaultFitnessSettings();
    const why = settings.trainWhy || [];
    if (!settings.goal) {
      showToast("Pick an outcome.");
      return;
    }
    if (!why.length) {
      showToast("Pick at least one reason.");
      return;
    }
    if (!(settings.equipmentAvailable || []).length) {
      showToast("Pick at least one equipment option.");
      return;
    }
    const restSeconds = restSecondsForGoal(settings.goal);
    patchFitnessSettings({ prefsCaptured: true, restSeconds });
    if (ui.fitnessPrefsMode === "edit") {
      setUi({ modal: null });
      showToast("Training setup saved · active workout kept");
      return;
    }
    const preserve = Boolean(ui.workoutSetupPreserveSelection);
    setUi({
      modal: "workout-builder",
      selectedMuscleGroups: preserve ? ui.selectedMuscleGroups || [] : [],
      muscleSearch: preserve ? ui.muscleSearch || "" : "",
      musclePresetBase: preserve ? ui.musclePresetBase || null : null,
      workoutBuilderPreset: preserve ? ui.workoutBuilderPreset || "custom" : "custom",
      workoutBuilderFromSetup: true,
      workoutSetupPreserveSelection: false,
    });
    requestAnimationFrame(() => {
      const scroller = document.querySelector(".modal-scroll-inner");
      if (scroller) scroller.scrollTop = 0;
    });
    return;
  }

  if (action === "set-split-type") {
    const split = ["ppl", "ul", "calisthenics", "hiit"].includes(t.dataset.split)
      ? t.dataset.split
      : "ppl";
    patchFitnessSettings({ splitType: split });
    return;
  }

  if (action === "set-gym-days") {
    const days = Math.min(6, Math.max(2, Number(t.dataset.days) || 4));
    patchFitnessSettings({ gymDaysPerWeek: days });
    return;
  }

  if (action === "set-session-minutes") {
    const mins = Number(t.dataset.minutes);
    const sessionMinutes = [30, 45, 60, 90].includes(mins) ? mins : 60;
    patchFitnessSettings({ sessionMinutes });
    return;
  }

  if (action === "toggle-fitness-exercise") {
    const id = t.dataset.exercise || "";
    const expanded = t.getAttribute("aria-expanded") === "true";
    preferFitnessPatch = true;
    const openFromDom = [...app.querySelectorAll('[data-action="toggle-fitness-exercise"][aria-expanded="true"]')]
      .map((btn) => btn.dataset.exercise)
      .filter(Boolean);
    let next;
    if (expanded) {
      next = openFromDom.filter((x) => x !== id);
    } else {
      next = [...new Set([...openFromDom, id])];
    }
    setUi({ fitnessOpenMode: "multi", fitnessOpenIds: next, fitnessOpenExerciseId: id });
    return;
  }

  if (action === "toggle-fitness-pair") {
    const pairId = t.dataset.pairId || "";
    if (!pairId) return;
    const collapsed = ui.fitnessCollapsedPairIds || [];
    const next = collapsed.includes(pairId)
      ? collapsed.filter((id) => id !== pairId)
      : [...collapsed, pairId];
    setUi({ fitnessCollapsedPairIds: next });
    return;
  }

  if (action === "fitness-expand-all") {
    preferFitnessPatch = true;
    setUi({ fitnessOpenMode: "all", fitnessOpenIds: [], fitnessCollapsedPairIds: [] });
    return;
  }

  if (action === "fitness-collapse-all") {
    preferFitnessPatch = true;
    setUi({ fitnessOpenMode: "none", fitnessOpenIds: [] });
    return;
  }

  if (action === "toggle-session-timer") {
    toggleSessionTimer(t.dataset.session);
    return;
  }

  if (action === "muscle-preset") {
    const preset = t.dataset.preset || "";
    const pressed =
      t.getAttribute?.("aria-pressed") === "true" || t.classList?.contains("is-active");
    const { active: alreadyActive, next } = toggleMusclePresetSelection(
      ui.selectedMuscleGroups || [],
      preset,
      { pressed }
    );
    preferMusclePickerPatch = true;
    setUi({
      selectedMuscleGroups: next,
      musclePresetBase: alreadyActive ? null : preset,
      workoutBuilderPreset: alreadyActive ? "custom" : preset,
    });
    return;
  }

  if (action === "muscle-search-clear") {
    preferMusclePickerPatch = true;
    setUi({ muscleSearch: "" });
    app.querySelector("#muscle-search")?.focus({ preventScroll: true });
    return;
  }

  if (action === "muscle-clear-all") {
    if (!(ui.selectedMuscleGroups || []).length) return;
    preferMusclePickerPatch = true;
    setUi({ selectedMuscleGroups: [], musclePresetBase: null, workoutBuilderPreset: "custom" });
    (
      app.querySelector("#muscle-search") ||
      app.querySelector('[data-action="muscle-preset"][data-preset="push"]')
    )?.focus({ preventScroll: true });
    return;
  }

  if (action === "workout-builder-preset") {
    const preset = t.dataset.preset || "custom";
    const settings = state.fitnessSettings || defaultFitnessSettings();
    const split = ["ppl", "ul", "calisthenics", "hiit"].includes(settings.splitType)
      ? settings.splitType
      : "ppl";
    const map =
      split === "ul"
        ? UL_PRESETS
        : split === "calisthenics"
          ? CALISTHENICS_PRESETS
          : split === "hiit"
            ? HIIT_PRESETS
            : PPL_PRESETS;
    const groups = preset === "custom" ? ui.selectedMuscleGroups || [] : [...(map[preset] || [])];
    setUi({ workoutBuilderPreset: preset, selectedMuscleGroups: groups });
    return;
  }

  if (action === "toggle-muscle-group") {
    const pickSource = t.dataset.pickSource || null;
    const group = t.dataset.group;
    if (!group) return;
    const current = ui.selectedMuscleGroups || [];
    const removing = current.includes(group);
    const next = removing ? current.filter((g) => g !== group) : [...current, group];
    const matchedPreset = next.length ? findExactMusclePreset(next) : null;
    const nextBase = !next.length ? null : matchedPreset || ui.musclePresetBase || null;
    preferMusclePickerPatch = true;
    setUi({
      selectedMuscleGroups: next,
      musclePresetBase: nextBase,
      workoutBuilderPreset: matchedPreset || "custom",
    });
    if (pickSource === "chip" && removing) {
      // The chip unmounts: land on the same group's cell, never the next
      // chip (focus identity must not change under the user, or Enter
      // removes a different group). Cell can be search-filtered out, so
      // fall back to the same group's map label, then search/preset.
      const cell = app.querySelector(
        `[data-action="toggle-muscle-group"][data-group="${CSS.escape(group)}"][data-pick-source="cell"]`
      );
      const target =
        (cell && !cell.hidden ? cell : null) ||
        app.querySelector(
          `[data-action="toggle-muscle-group"][data-group="${CSS.escape(group)}"][data-pick-source="map-label"]`
        ) ||
        app.querySelector("#muscle-search") ||
        app.querySelector('[data-action="muscle-preset"][data-preset="push"]');
      target?.focus({ preventScroll: true });
    } else if (pickSource === "map") {
      const exactTarget = app.querySelector(
        `.muscle-hit-exact[role="button"][data-group="${CSS.escape(group)}"]`
      );
      exactTarget?.focus({ preventScroll: true });
    }
    return;
  }

  if (action === "muscle-map-side") {
    const side = t.dataset.side === "back" ? "back" : "front";
    preferMusclePickerPatch = true;
    setUi({ muscleMapSide: side });
    app
      .querySelector(`[data-action="muscle-map-side"][data-side="${side}"]`)
      ?.focus({ preventScroll: true });
    return;
  }

  if (action === "save-workout-plan") {
    const groups = ui.selectedMuscleGroups || [];
    if (!groups.length) {
      showToast("Pick at least one muscle group");
      return;
    }
    const settings = state.fitnessSettings || defaultFitnessSettings();
    const plan = generateWorkoutPlan({
      selectedGroups: groups,
      equipment: settings.equipmentAvailable || defaultFitnessSettings().equipmentAvailable,
      log: state.fitnessLog || [],
      blocked: settings.blockedExercises || [],
      experienceLevel: settings.experienceLevel || "beginner",
      goal: settings.goal || "build_muscle",
      trainWhy: settings.trainWhy || [],
      splitType: settings.splitType || "ppl",
      gymDaysPerWeek: settings.gymDaysPerWeek || 4,
      sessionMinutes: settings.sessionMinutes || 60,
      bodyWeight: settings.bodyWeight,
      preferredUnit: settings.preferredUnit || "lb",
      focusExercise: settings.focusExercise || null,
    });
    const rebuildId = ui.rebuildSessionId || null;
    const existing =
      (rebuildId && (state.fitnessLog || []).find((w) => w.id === rebuildId && !w.completedAt)) ||
      activeSessionForDate(state.fitnessLog);
    const applyPlan = () => {
      if (existing?.id) {
        replaceSessionExercises(existing.id, plan);
      } else {
        startWorkout();
        const session = activeSessionForDate(state.fitnessLog);
        if (session?.id) {
          plan.forEach((ex) =>
            addExerciseToSession(session.id, ex.name, ex.muscleGroup, {
              sets: ex.sets,
              reps: ex.reps,
              weight: ex.weight,
              duration: ex.duration,
              measurement: ex.measurement,
              pairId: ex.pairId,
              pairType: ex.pairType,
              role: ex.role,
              restSeconds: ex.restSeconds,
            })
          );
        }
      }
      const nextFocus = resolveFocusFromPlan(plan, settings.focusExercise);
      patchFitnessSettings({
        focusExercise: nextFocus,
        ...(settings.goal ? { restSeconds: restSecondsForGoal(settings.goal) } : {}),
      });
      clearModalState();
      showToast(plan.length ? `${plan.length} exercises added` : "No exercises match that equipment. Add gear or pick bodyweight.");
    };
    if (existing?.id) {
      const hasLoggedWork = (existing.exercises || []).some((ex) => (ex.sets || []).some((set) => set.done));
      if (hasLoggedWork) {
        openConfirm({
          title: "Replace today's workout?",
          message: "Logged sets in the current workout clear.",
          confirmLabel: "Replace workout",
          cancelLabel: "Keep workout",
          danger: true,
          onConfirm: applyPlan,
        });
        return;
      }
    }
    applyPlan();
    return;
  }

  if (action === "open-add-exercise-empty") {
    startWorkout();
    const session = activeSessionForDate(state.fitnessLog);
    const settings = state.fitnessSettings || defaultFitnessSettings();
    setUi({
      modal: "add-exercise",
      fitnessAddSession: session?.id || "",
      fitnessSearch: "",
      fitnessMuscle: "all",
      fitnessListFilter: "all",
      fitnessEquipmentFilter: [...(settings.equipmentAvailable || defaultFitnessSettings().equipmentAvailable)],
      replaceExercise: null,
      selectedMuscleGroups: [],
    });
    focusExerciseSearch();
    return;
  }

  if (action === "open-add-exercise") {
    const settings = state.fitnessSettings || defaultFitnessSettings();
    setUi({
      modal: "add-exercise",
      fitnessAddSession: t.dataset.session,
      fitnessSearch: "",
      fitnessMuscle: "all",
      fitnessListFilter: "all",
      fitnessEquipmentFilter: [...(settings.equipmentAvailable || defaultFitnessSettings().equipmentAvailable)],
      replaceExercise: null,
      fitnessAddPairId: t.dataset.pairId || null,
      fitnessAddPairType: t.dataset.pairType || null,
    });
    focusExerciseSearch();
    return;
  }

  if (action === "fitness-list-filter") {
    setUi({ fitnessListFilter: t.dataset.filter || "all" });
    return;
  }

  if (action === "toggle-favorite-exercise") {
    toggleFavoriteExercise(t.dataset.name);
    return;
  }

  if (action === "unblock-exercise") {
    unblockExercise(t.dataset.name);
    showToast("Exercise unblocked");
    return;
  }

  if (action === "toggle-equipment-panel") {
    setUi({ fitnessEquipmentOpen: !ui.fitnessEquipmentOpen });
    return;
  }

  if (action === "fitness-equipment-more") {
    setUi({ fitnessEquipmentMore: !ui.fitnessEquipmentMore });
    return;
  }

  if (action === "open-workout-detail") {
    setUi({ modal: "workout-detail", viewingWorkoutId: t.dataset.session });
    return;
  }

  if (action === "pick-exercise") {
    const pairMeta =
      ui.fitnessAddPairId && ui.fitnessAddPairType
        ? { pairId: ui.fitnessAddPairId, pairType: ui.fitnessAddPairType }
        : {};
    addExerciseToSession(t.dataset.session, t.dataset.name, t.dataset.muscle || "", pairMeta);
    clearModalState();
    showToast(pairMeta.pairId ? "Added to group" : "Exercise added");
    return;
  }

  if (action === "replace-pick-exercise") {
    const target = ui.replaceExercise;
    if (target?.sessionId && target?.exerciseId) {
      const name = t.dataset.name;
      const muscle = t.dataset.muscle || "";
      withReplaceConfirm(target.sessionId, target.exerciseId, () => {
        replaceExerciseInSession(target.sessionId, target.exerciseId, name, muscle);
        clearModalState();
        showToast("Exercise replaced");
      });
    }
    return;
  }

  if (action === "add-search-custom-exercise") {
    addCustomExerciseFromSearch(t.dataset.session, t.dataset.name);
    return;
  }

  if (action === "open-exercise-menu") {
    setUi({
      openExerciseMenu: {
        sessionId: t.dataset.session,
        exerciseId: t.dataset.exercise,
        setId: t.dataset.set || "",
        name: t.dataset.name || "",
        pairId: t.dataset.pairId || "",
        pairType: t.dataset.pairType || "",
      },
    });
    return;
  }

  if (action === "toggle-block-menu") {
    const idx = Number(t.dataset.index);
    setUi({ openBlockMenuIndex: ui.openBlockMenuIndex === idx ? null : idx });
    return;
  }

  if (action === "close-exercise-menu") {
    setUi({ openExerciseMenu: null });
    return;
  }

  if (action === "exercise-menu-replace") {
    const settings = state.fitnessSettings || defaultFitnessSettings();
    setUi({
      openExerciseMenu: null,
      modal: "add-exercise",
      fitnessAddSession: t.dataset.session,
      replaceExercise: { sessionId: t.dataset.session, exerciseId: t.dataset.exercise },
      fitnessSearch: "",
      fitnessMuscle: "all",
      fitnessEquipmentFilter: [...(settings.equipmentAvailable || defaultFitnessSettings().equipmentAvailable)],
    });
    focusExerciseSearch();
    return;
  }

  if (action === "exercise-menu-block") {
    const name = t.dataset.name || "";
    blockExercise(name);
    deleteFitnessExercise(t.dataset.session, t.dataset.exercise);
    setUi({ openExerciseMenu: null });
    showToast(`${name} will not be suggested again`);
    return;
  }

  if (action === "exercise-menu-delete") {
    const sessionId = t.dataset.session;
    const exerciseId = t.dataset.exercise;
    const setId = t.dataset.set;
    if (setId) {
      deleteFitnessSet(sessionId, exerciseId, setId);
      setUi({ openExerciseMenu: null });
      showToast("Set deleted");
      return;
    }
    setUi({ openExerciseMenu: null });
    openConfirm({
      title: "Delete exercise?",
      message: "Removes it and its sets from today. Undo appears after.",
      confirmLabel: "Delete exercise",
      cancelLabel: "Keep exercise",
      danger: true,
      onConfirm: () => {
        offerFitnessUndo(sessionId, "Exercise removed");
        deleteFitnessExercise(sessionId, exerciseId);
      },
    });
    return;
  }

  if (action === "exercise-menu-leave-pair") {
    removeExerciseFromPair(t.dataset.session, t.dataset.exercise);
    setUi({ openExerciseMenu: null });
    showToast("Removed from group");
    return;
  }

  if (action === "exercise-menu-make-focus") {
    const name = String(t.dataset.name || "").trim();
    if (!name) return;
    const prev = normalizeFocusExercise(state.fitnessSettings?.focusExercise);
    const same = prev && prev.name.toLowerCase() === name.toLowerCase();
    patchFitnessSettings({
      focusExercise: same
        ? prev
        : { name, startedAt: todayKey(), weekIndex: 1 },
    });
    setUi({ openExerciseMenu: null });
    showToast(same ? `Focus set: Week ${prev.weekIndex}` : `Focus set: ${name}`);
    return;
  }

  if (action === "exercise-menu-clear-focus") {
    patchFitnessSettings({ focusExercise: null });
    setUi({ openExerciseMenu: null });
    showToast("Focus cleared");
    return;
  }

  if (action === "dissolve-fitness-pair") {
    offerFitnessUndo(t.dataset.session, "Group ungrouped");
    dissolveFitnessPair(t.dataset.session, t.dataset.pairId);
    return;
  }

  if (action === "fitness-undo") {
    const undo = ui.fitnessUndo;
    if (!undo?.sessionId || !undo.exercises) {
      toastController.completeUndo();
      setUiSilent({ fitnessUndo: null });
      return;
    }
    const ok = restoreSessionExercises(undo.sessionId, undo.exercises);
    setUiSilent({ fitnessUndo: null });
    toastController.completeUndo(ok ? "Undone" : "Nothing to undo");
    return;
  }

  if (action === "toggle-equipment") {
    const affected = toggleEquipment(t.dataset.id);
    if (affected > 0) {
      showToast(`${affected} active exercise${affected === 1 ? "" : "s"} kept. New plans will use updated gear.`);
    } else {
      showToast("Equipment updated");
    }
    return;
  }

  if (action === "fitness-equipment-preset") {
    const preset = t.dataset.preset;
    const list =
      preset === "bodyweight" ? ["bodyweight"] : EQUIPMENT_OPTIONS.map((opt) => opt.id);
    setEquipmentAvailable(list);
    showToast(preset === "bodyweight" ? "Bodyweight only" : "Full gym");
    return;
  }

  if (action === "toggle-picker-equipment") {
    const key = String(t.dataset.id || "");
    if (!key) return;
    const settings = state.fitnessSettings || defaultFitnessSettings();
    const current = ui.fitnessEquipmentFilter || settings.equipmentAvailable || defaultFitnessSettings().equipmentAvailable;
    const fitnessEquipmentFilter = current.includes(key)
      ? current.filter((id) => id !== key)
      : [...current, key];
    preferAddExerciseSearchPatch = true;
    setUi({ fitnessEquipmentFilter });
    return;
  }

  if (action === "history-page") {
    const dir = Number(t.dataset.dir) || 0;
    const tab = t.dataset.tab;
    if (tab === "fitness") setUi({ fitnessHistoryPage: Math.max(0, (ui.fitnessHistoryPage || 0) + dir) });
    else if (tab === "hustle") setUi({ hustleLogPage: Math.max(0, (ui.hustleLogPage || 0) + dir) });
    else if (tab === "miles") setUi({ milesPage: Math.max(0, (ui.milesPage || 0) + dir) });
    return;
  }

  if (action === "open-hustle-editor") {
    setUi({ modal: "hustle-editor", hustleEditorTab: "brief" });
    return;
  }

  if (action === "hustle-editor-tab") {
    setUi({ hustleEditorTab: t.dataset.tab });
    return;
  }

  if (action === "hustle-flow-delete") {
    const playbook = mergePlaybookFor(state);
    const weeklyFlow = [...(playbook.weeklyFlow || [])];
    weeklyFlow.splice(Number(t.dataset.index), 1);
    updateHustlePlaybook({ weeklyFlow });
    return;
  }

  if (action === "hustle-flow-move") {
    const playbook = mergePlaybookFor(state);
    const weeklyFlow = [...(playbook.weeklyFlow || [])];
    const i = Number(t.dataset.index);
    const j = i + Number(t.dataset.dir);
    if (j < 0 || j >= weeklyFlow.length) return;
    [weeklyFlow[i], weeklyFlow[j]] = [weeklyFlow[j], weeklyFlow[i]];
    updateHustlePlaybook({ weeklyFlow });
    return;
  }

  if (action === "hustle-ramp-delete") {
    const playbook = mergePlaybookFor(state);
    const ramp = [...(playbook.ramp || [])];
    ramp.splice(Number(t.dataset.index), 1);
    updateHustlePlaybook({ ramp });
    return;
  }

  if (action === "fitness-muscle") {
    setUi({ fitnessMuscle: t.dataset.muscle });
    return;
  }

  if (action === "add-fitness-set") {
    addFitnessSet(t.dataset.session, t.dataset.exercise);
    return;
  }

  if (action === "toggle-fitness-set") {
    toggleFitnessSetDone(t.dataset.session, t.dataset.exercise, t.dataset.set);
    hapticCheck();
    const session = (state.fitnessLog || []).find((w) => w.id === t.dataset.session);
    if (session && shouldAutoStartRest(session, t.dataset.exercise, t.dataset.set)) {
      const exercise = (session.exercises || []).find((e) => e.id === t.dataset.exercise);
      const set = (exercise?.sets || []).find((s) => s.id === t.dataset.set);
      const seconds = effectiveRestSeconds(exercise, set, state.fitnessSettings);
      setUi({ restTimer: { endsAt: Date.now() + seconds * 1000, seconds, phase: "run" } });
    }
    return;
  }

  if (action === "start-rest-timer") {
    const seconds = Number(t.dataset.seconds) || 90;
    setUi({
      restTimer: { endsAt: Date.now() + seconds * 1000, seconds, phase: "run" },
      fitnessRestPresetsOpen: false,
      fitnessSessionMenuOpen: false,
    });
    return;
  }

  if (action === "clear-rest-timer") {
    setUi({ restTimer: null });
    return;
  }

  if (action === "toggle-warmup-move") {
    const id = t.dataset.id;
    const prev = ui.fitnessWarmupChecked || [];
    const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
    setUi({ fitnessWarmupChecked: next });
    return;
  }

  if (action === "toggle-warmup-collapse") {
    setUi({ fitnessWarmupCollapsed: !ui.fitnessWarmupCollapsed });
    return;
  }

  if (action === "toggle-cooldown-move") {
    const id = t.dataset.id;
    const prev = ui.fitnessCooldownChecked || [];
    const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
    setUi({ fitnessCooldownChecked: next });
    return;
  }

  if (action === "skip-cooldown") {
    setUi({ fitnessCooldownSkipped: true });
    return;
  }

  if (action === "delete-fitness-set") {
    deleteFitnessSet(t.dataset.session, t.dataset.exercise, t.dataset.set);
    return;
  }

  if (action === "delete-fitness-exercise") {
    const sessionId = t.dataset.session;
    const exerciseId = t.dataset.exercise;
    openConfirm({
      title: "Delete exercise?",
      message: "Removes it and its sets from today. Undo appears after.",
      confirmLabel: "Delete exercise",
      cancelLabel: "Keep exercise",
      danger: true,
      onConfirm: () => {
        offerFitnessUndo(sessionId, "Exercise removed");
        deleteFitnessExercise(sessionId, exerciseId);
      },
    });
    return;
  }

  if (action === "complete-workout") {
    sealFitnessSession(t.dataset.session);
    return;
  }

  if (action === "end-workout-session") {
    endFitnessSessionEarly(t.dataset.session);
    return;
  }

  if (action === "delete-workout") {
    const sessionId = t.dataset.session;
    const log = state.fitnessLog || [];
    const idx = log.findIndex((w) => w.id === sessionId);
    if (idx < 0) return;
    let snapshot = null;
    try {
      snapshot = JSON.parse(JSON.stringify(log[idx]));
    } catch {
      snapshot = { ...log[idx] };
    }
    openConfirm({
      title: "Delete this workout?",
      message: "Removes it from History. Undo appears after.",
      confirmLabel: "Delete workout",
      cancelLabel: "Keep workout",
      danger: true,
      onConfirm: () => {
        deleteWorkout(sessionId);
        if (ui.modal === "workout-detail") clearModalState();
        offerUndo("Workout removed", () => restoreWorkout(snapshot, idx));
      },
    });
    return;
  }

  if (action === "dismiss-fitness-celebrate") {
    setUi({ celebrate: null, fitnessTab: "today" });
    return;
  }

  if (action === "view-fitness-session") {
    const sessionId = t.dataset.session || ui.celebrate?.sessionId || "";
    setUi({
      celebrate: null,
      fitnessTab: "history",
      modal: sessionId ? "workout-detail" : null,
      viewingWorkoutId: sessionId || null,
    });
    return;
  }

  if (action === "welcome-demo") {
    loadMarcoDemo();
    syncThemeAndTextSize(state, { force: true });
    syncHashForCurrentTab({ replace: true });
    return;
  }

  if (action === "welcome-just-start") {
    quickStartStarterDay();
    syncHashForCurrentTab({ replace: true });
    showToast("Starter blocks added. First block is up.");
    return;
  }

  if (action === "welcome-start-setup") {
    setUi({
      welcomeStage: "onboarding",
      modal: "welcome",
      welcomeStep: 1,
      welcomeEquipment:
        Array.isArray(ui.welcomeEquipment) && ui.welcomeEquipment.length
          ? ui.welcomeEquipment
          : defaultFitnessSettings().equipmentAvailable,
    });
    return;
  }

  if (action === "welcome-back-entry") {
    setUi({ welcomeStage: "entry", modal: null });
    return;
  }

  if (action === "open-privacy") {
    setUi({ modal: "privacy" });
    return;
  }

  if (action === "toggle-setup-tip") {
    event.preventDefault();
    event.stopPropagation();
    const tip = t.dataset.tip || null;
    setUi({ setupTipId: ui.setupTipId === tip ? null : tip });
    return;
  }

  if (action === "welcome-focus-pick") {
    const focus = t.value || t.dataset.focus || null;
    if (!focus) return;
    const nameInput = document.getElementById("welcome-name");
    const nextName = nameInput ? String(nameInput.value || "").slice(0, 24) : ui.welcomeName;
    setUi({ welcomeFocus: focus, welcomeName: nextName });
    return;
  }

  if (action === "welcome-block-preset-tile") {
    setUi({ setupBlockPreset: t.dataset.preset || "morning" });
    return;
  }

  if (action === "welcome-app-mode") {
    setUi({ welcomeAppMode: t.dataset.mode === "full" ? "full" : "simple" });
    return;
  }

  if (action === "welcome-skip-step") {
    const nextStep = t.dataset.step;
    if (nextStep === "2") {
      const nameInput = document.getElementById("welcome-name");
      const nextName = nameInput ? String(nameInput.value || "").slice(0, 24) : ui.welcomeName;
      setUi({
        welcomeName: nextName,
        welcomeFocus: ui.welcomeFocus || "both",
        welcomeStep: 2,
      });
      return;
    }
    if (nextStep === "3") {
      const curDays = Array.isArray(ui.setupBuildDays) && ui.setupBuildDays.length
        ? ui.setupBuildDays
        : defaultBuildDays();
      setUi({ setupBuildDays: curDays, welcomeStep: 3 });
      return;
    }
    if (nextStep === "finish") {
      const focus = ui.welcomeFocus || state.settings?.welcomeFocus || "both";
      const eq =
        Array.isArray(ui.welcomeEquipment) && ui.welcomeEquipment.length
          ? ui.welcomeEquipment
          : defaultFitnessSettings().equipmentAvailable;
      finishOnboarding({
        displayName: ui.welcomeName || "",
        focus,
        appMode: ui.welcomeAppMode || "simple",
        buildDays: Array.isArray(ui.setupBuildDays) && ui.setupBuildDays.length ? ui.setupBuildDays : defaultBuildDays(),
        blockPreset: ui.setupBlockPreset || "morning",
        challengeLength: ui.welcomeChallengeLength || 30,
        equipmentAvailable: eq,
        experienceLevel: normalizeExperienceLevel(ui.welcomeFitnessLevel || "beginner"),
      });
      syncHashForCurrentTab({ replace: true });
      const first = String(ui.welcomeName || "").trim().split(/\s+/)[0] || "";
      showToast(first ? `Track ready, ${first}.` : "Track ready.");
      return;
    }
    return;
  }

  if (action === "welcome-fitness-goal") {
    setUi({ welcomeFitnessGoal: t.dataset.goal || null });
    return;
  }

  if (action === "welcome-fitness-style") {
    setUi({ welcomeFitnessStyle: t.dataset.style || null });
    return;
  }

  if (action === "welcome-fitness-level") {
    setUi({ welcomeFitnessLevel: normalizeExperienceLevel(t.dataset.level) });
    return;
  }

  if (action === "welcome-fitness-equipment") {
    const key = String(t.dataset.id || "");
    if (!key) return;
    const current = Array.isArray(ui.welcomeEquipment)
      ? ui.welcomeEquipment
      : defaultFitnessSettings().equipmentAvailable;
    const next = current.includes(key) ? current.filter((id) => id !== key) : [...current, key];
    setUi({ welcomeEquipment: next });
    return;
  }

  if (action === "welcome-equipment-preset") {
    const preset = t.dataset.preset;
    const next =
      preset === "bodyweight" ? ["bodyweight"] : EQUIPMENT_OPTIONS.map((opt) => opt.id);
    setUi({ welcomeEquipment: next });
    return;
  }

  if (action === "welcome-train-why") {
    const key = String(t.dataset.why || "");
    if (!key) return;
    const current = Array.isArray(ui.welcomeTrainWhy) ? ui.welcomeTrainWhy : [];
    const next = current.includes(key)
      ? current.filter((id) => id !== key)
      : current.length >= 3
        ? current
        : [...current, key];
    setUi({ welcomeTrainWhy: next });
    return;
  }

  if (action === "welcome-back") {
    const step = Number(t.dataset.step) || Math.max(1, (ui.welcomeStep || 1) - 1);
    setUi({ welcomeStep: step });
    return;
  }

  if (action === "welcome-back-mode") {
    setUi({ welcomeStep: 4 });
    return;
  }

  if (action === "welcome-next") {
    setUi({ welcomeStep: Number(t.dataset.step) || (ui.welcomeStep || 1) + 1 });
    return;
  }

  if (action === "welcome-toggle-build-day") {
    const day = Number(t.dataset.day);
    const current = Array.isArray(ui.setupBuildDays) ? ui.setupBuildDays : defaultBuildDays();
    const next = current.includes(day) ? current.filter((d) => d !== day) : [...current, day].sort();
    setUi({ setupBuildDays: next });
    return;
  }

  if (action === "welcome-block-preset") {
    setUi({ setupBlockPreset: t.value || "morning" });
    return;
  }

  if (action === "welcome-challenge-length") {
    const days = Number(t.dataset.days);
    if (days === 90 && !state.settings?.premiumUnlocked) {
      showToast("90-day tracks need Beta. Turn it on in Profile → Beta. Length unchanged.");
      return;
    }
    if (!setChallengeLength(days)) {
      showToast(`${days}-day tracks need Beta. Turn it on in Profile → Beta. Length unchanged.`);
      return;
    }
    setUi({ welcomeChallengeLength: days });
    return;
  }

  if (action === "welcome-finish") {
    const focus = ui.welcomeFocus || state.settings?.welcomeFocus || "both";
    const eq = Array.isArray(ui.welcomeEquipment) ? ui.welcomeEquipment : defaultFitnessSettings().equipmentAvailable;
    if (focus !== "schedule" && !eq.length) {
      showToast("Pick at least one equipment option.");
      return;
    }
    finishOnboarding({
      displayName: ui.welcomeName || "",
      focus,
      appMode: ui.welcomeAppMode || state.settings?.appMode || "simple",
      buildDays: Array.isArray(ui.setupBuildDays) && ui.setupBuildDays.length ? ui.setupBuildDays : defaultBuildDays(),
      blockPreset: ui.setupBlockPreset || "morning",
      challengeLength: ui.welcomeChallengeLength || state.settings?.challengeLength || 30,
      equipmentAvailable: eq,
      experienceLevel: normalizeExperienceLevel(ui.welcomeFitnessLevel || "beginner"),
    });
    if (focus === "fitness" || focus === "both") {
      const defaults = defaultFitnessSettings();
      patchFitnessSettings({
        goal: ui.welcomeFitnessGoal || defaults.goal || "build_muscle",
        splitType: ui.welcomeFitnessStyle || defaults.splitType,
        experienceLevel: normalizeExperienceLevel(ui.welcomeFitnessLevel || defaults.experienceLevel),
        equipmentAvailable: [...eq],
        trainWhy: Array.isArray(ui.welcomeTrainWhy) && ui.welcomeTrainWhy.length ? ui.welcomeTrainWhy.slice(0, 3) : ["structure"],
        prefsCaptured: true,
        restSeconds: restSecondsForGoal(ui.welcomeFitnessGoal || defaults.goal || "build_muscle"),
      });
    }
    syncHashForCurrentTab({ replace: true });
    const first = String(ui.welcomeName || "").trim().split(/\s+/)[0] || "";
    showToast(first ? `Track ready, ${first}.` : "Track ready.");
    return;
  }

  if (action === "commit-back") {
    setUi({ modal: "welcome", welcomeStage: "onboarding", welcomeStep: 3 });
    return;
  }

  if (action === "open-tips") {
    const track = t.dataset.track === "fitness" ? "fitness" : "today";
    setUi({ modal: "tips", tipsTrack: track });
    return;
  }

  if (action === "rebuild-workout") {
    const sessionId = t.dataset.session;
    if (!sessionId) return;
    openConfirm({
      title: "Rebuild workout?",
      message: "Current exercises stay until you save the new plan.",
      confirmLabel: "Start rebuild",
      cancelLabel: "Keep current",
      onConfirm: () => {
        setUi({
          fitnessOpenExerciseId: null,
          fitnessOpenMode: "one",
          modal: "workout-setup",
          fitnessPrefsMode: "build",
          selectedMuscleGroups: [],
          workoutBuilderPreset: "custom",
          fitnessSessionMenuOpen: false,
          fitnessRestPresetsOpen: false,
          rebuildSessionId: sessionId,
        });
        showToast("Save setup, then pick muscles. Cancel keeps your plan.");
      },
    });
    return;
  }

  if (action === "set-fitness-goal-radio") {
    const goal = t.dataset.goal || "";
    const current = state.fitnessSettings?.goal || null;
    if (current === goal) {
      patchFitnessSettings({ goal: null });
    } else if (goal) {
      patchFitnessSettings({ goal, restSeconds: restSecondsForGoal(goal) });
    }
    return;
  }

  if (action === "open-restart-onboarding") {
    setUi({ modal: "restart-onboarding" });
    return;
  }

  if (action === "confirm-restart-onboarding") {
    restartFromOnboarding();
    syncThemeAndTextSize(state, { force: true });
    showToast("Setup restarted. Old track data cleared.");
    return;
  }

  if (action === "toggle-block-reminders") {
    const enabled = Boolean(t.checked);
    if (enabled) {
      enableBlockReminders().then((result) => {
        if (!result.ok) {
          updateSettings({ blockReminders: false });
          showToast(
            result.reason === "unsupported"
              ? "Reminders stay off in this browser."
              : "Reminders stay off. Allow notifications in browser settings to turn them on."
          );
          return;
        }
        updateSettings({ blockReminders: true });
        scheduleNextBlockReminder(state, ui.selectedDate || todayKey());
        showToast("Block reminders on");
      });
      return;
    }
    updateSettings({ blockReminders: false });
    showToast("Block reminders off");
    return;
  }

  if (action === "disable-premium-preview") {
    setPremiumUnlocked(false);
    showToast("Beta features off");
    return;
  }

  if (action === "toggle-premium-beta") {
    const on = Boolean(t.checked);
    setPremiumUnlocked(on);
    showToast(on ? "Beta features on" : "Beta features off");
    return;
  }

  if (action === "toggle-day30-section") {
    const dayNum = state.challenge ? challengeDayNumber(state.challenge) : 0;
    const lengthDays = state.challenge?.lengthDays || state.settings?.challengeLength || 30;
    const unlocked = isChallengeUnlocked(state.challenge);
    const nearEnd = dayNum >= Math.ceil(lengthDays * 0.7);
    const currentlyOpen =
      ui.day30SectionOpen != null ? Boolean(ui.day30SectionOpen) : unlocked || nearEnd;
    setUi({ day30SectionOpen: !currentlyOpen });
    return;
  }

  if (action === "toggle-profile-challenge") {
    setUi({ profileChallengeOpen: !Boolean(ui.profileChallengeOpen) });
    return;
  }

  if (action === "toggle-profile-limits") {
    setUi({ profileLimitsOpen: !ui.profileLimitsOpen });
    return;
  }

  if (action === "copy-guest-link") {
    const url = t.dataset.url || "";
    if (!url) return;
    navigator.clipboard?.writeText(url).then(
      () => showToast("Guest link copied"),
      () => showToast("Link not copied. Nothing changed; try again.")
    );
    return;
  }

  if (action === "copy-all-beta-links") {
    const urls = listBetaGuestLinks()
      .map((l) => l.url)
      .join("\n");
    if (!urls) return;
    navigator.clipboard?.writeText(urls).then(
      () => showToast("All beta links copied"),
      () => showToast("Links not copied. Nothing changed; try again.")
    );
    return;
  }

  if (action === "toggle-profile-day30") {
    const dayNum = state.challenge ? challengeDayNumber(state.challenge) : 0;
    const currentlyOpen =
      ui.profileDay30Open != null ? Boolean(ui.profileDay30Open) : dayNum >= 21;
    setUi({ profileDay30Open: !currentlyOpen });
    return;
  }

  if (action === "open-fitness-today") {
    setUi({ tab: "freelance", hustleView: "fitness", fitnessTab: "today", modal: null });
    syncHashForCurrentTab();
    return;
  }

  if (action === "open-hustle-flow") {
    if (surfaceModules(state).fitness) {
      setUi({ tab: "freelance", hustleView: "fitness", fitnessTab: "today", modal: null });
    } else {
      setUi({ tab: "today", todayMode: "track", modal: null });
    }
    syncHashForCurrentTab();
    return;
  }

  if (action === "select-day") {
    setUi({ selectedDay: Number(t.dataset.day), openBlockMenuIndex: null });
    return;
  }

  if (action === "select-date") {
    setUi({
      selectedDate: t.dataset.date,
      selectedDay: Number(t.dataset.day),
      openBlockMenuIndex: null,
    });
    return;
  }

  if (action === "plan-mode") {
    setUi({ planMode: t.dataset.mode, openBlockMenuIndex: null });
    return;
  }

  if (action === "shift-week") {
    setUi({ shiftWeekOffset: (ui.shiftWeekOffset || 0) + Number(t.dataset.dir) });
    return;
  }

  if (action === "pick-override-date") {
    const date = t.dataset.date;
    const day = t.dataset.day != null ? Number(t.dataset.day) : new Date(`${date}T12:00:00`).getDay();
    setUi({ overrideDate: date, selectedDay: day });
    return;
  }

  if (action === "pick-shift-day") {
    const date = t.dataset.date;
    const ov = state.workOverrides?.[date];
    setUi({
      overrideDate: date,
      planMode: "shifts",
      modal: "shift-sheet",
      shiftSheetDate: date,
      shiftSheetType: ov?.type || "work",
    });
    return;
  }

  if (action === "open-shift-sheet") {
    const date = t.dataset.date;
    const ov = state.workOverrides?.[date];
    setUi({
      modal: "shift-sheet",
      shiftSheetDate: date,
      overrideDate: date,
      shiftSheetType: ov?.type || "work",
    });
    return;
  }

  if (action === "shift-type-pick") {
    setUi({ shiftSheetType: t.dataset.type });
    return;
  }

  if (action === "share-progress") {
    const fromCelebrate = t.dataset.fromCelebrate === "1" && ui.celebrate?.type === "fitness";
    const celebrate = fromCelebrate ? ui.celebrate : null;
    const fitnessDate =
      celebrate?.sessionId
        ? (state.fitnessLog || []).find((s) => s.id === celebrate.sessionId)?.date
        : null;
    const date = fitnessDate || ui.selectedDate || todayKey();
    shareProgress(state, t.dataset.scope || "day", date, celebrate || undefined)
      .then((r) => {
        if (!r?.ok) return;
        if (r.method === "download") showToast("Proof card saved to downloads");
        else if (r.method === "clipboard") showToast("Proof card copied");
        else showToast("Share sheet closed");
        if (fromCelebrate) {
          setUi({ celebrate: null, fitnessTab: "today" });
        }
      })
      .catch(() => {});
    return;
  }

  if (action === "tour-next") {
    advanceTour();
    return;
  }

  if (action === "set-app-mode") {
    setAppMode(t.dataset.mode);
    const tabs = visibleTabs(state);
    if (!tabs.some((tab) => tab.id === ui.tab)) {
      setUi({ tab: "today" });
      syncHashForCurrentTab({ replace: true });
    }
    showToast(t.dataset.mode === "full" ? "Full tabs on" : "Simple tabs on");
    return;
  }

  if (action === "set-fitness-level") {
    const level = normalizeExperienceLevel(t.dataset.level);
    patchFitnessSettings({ experienceLevel: level });
    // Segment already shows the level; no toast.
    return;
  }

  if (action === "set-fitness-unit") {
    const next = t.dataset.unit === "kg" ? "kg" : "lb";
    const settings = state.fitnessSettings || defaultFitnessSettings();
    const prev = settings.preferredUnit === "kg" ? "kg" : "lb";
    if (next === prev) return;
    const entered = settings.prefsCaptured || settings.bodyWeightEntered;
    const bodyWeight = entered ? convertBodyWeight(settings.bodyWeight, prev, next) : null;
    patchFitnessSettings({ preferredUnit: next, bodyWeight });
    return;
  }

  if (action === "set-fitness-goal") {
    const goal = t.dataset.goal || "build_muscle";
    patchFitnessSettings({ goal, restSeconds: restSecondsForGoal(goal) });
    return;
  }

  if (action === "toggle-train-why") {
    toggleTrainWhy(t.dataset.why);
    return;
  }

  if (action === "day30-delete") {
    removeDay30Question(t.dataset.index);
    showToast("Question removed");
    return;
  }

  if (action === "day30-move") {
    reorderDay30Question(t.dataset.index, t.dataset.dir);
    return;
  }

  if (action === "smart-start") {
    return;
  }

  if (action === "cycle-theme") {
    clearDirectionSurfaceOverride();
    const next = cycleTheme(currentTheme());
    setThemeSetting(next);
    applyTheme(next);
    return;
  }

  if (action === "set-theme") {
    const next = t.dataset.themeValue;
    if (!next) return;
    clearDirectionSurfaceOverride();
    setThemeSetting(next);
    applyTheme(next);
    return;
  }

  if (action === "set-text-size") {
    const size = t.dataset.size || "default";
    setTextSizeSetting(size);
    applyTextSize(size, { force: true });
    showToast(size === "default" ? "Text size default" : `Text size ${size}`);
    return;
  }

  if (action === "toggle-build-day") {
    const day = Number(t.dataset.day);
    if (!Number.isInteger(day) || day < 0 || day > 6) return;
    const raw =
      Array.isArray(state.settings?.buildDays) && state.settings.buildDays.length
        ? state.settings.buildDays
        : defaultBuildDays();
    const current = [
      ...new Set(raw.map(Number).filter((d) => Number.isInteger(d) && d >= 0 && d <= 6)),
    ].sort((a, b) => a - b);
    const has = current.includes(day);
    if (has && current.length <= 1) {
      showToast("Keep at least one build day.");
      return;
    }
    const next = has ? current.filter((d) => d !== day) : [...current, day].sort((a, b) => a - b);
    updateSettings({ buildDays: next });
    return;
  }

  if (action === "toggle-catchup") {
    updateSettings({ yesterdayCatchUp: Boolean(t.checked) });
    return;
  }

  if (action === "toggle-surface") {
    if (t.dataset.surface === "hustle") return;
    updateSettings({
      modulesUnlocked: { ...(state.settings?.modulesUnlocked || {}), fitness: Boolean(t.checked), hustle: false },
    });
    return;
  }

  if (action === "open-reset") {
    setUi({ modal: "reset-confirm" });
    return;
  }

  if (action === "confirm-reset") {
    resetApp();
    syncThemeAndTextSize(state, { force: true });
    return;
  }

  if (action === "dismiss-flash") {
    setUi({ flash: null });
    return;
  }

  if (action === "dismiss-install") {
    preferTodayPatch = ui.tab === "today" && (ui.todayMode || "track") === "track";
    updateSettings({ installTipDismissed: true });
    return;
  }

  if (action === "install-pwa") {
    if (!deferredInstallPrompt) return;
    deferredInstallPrompt.prompt();
    deferredInstallPrompt.userChoice.finally(() => {
      deferredInstallPrompt = null;
      canInstallPwa = false;
      updateSettings({ installTipDismissed: true });
    });
    return;
  }

  if (action === "open-miles") {
    setUi({ tab: "today", todayMode: "track", modal: null });
    syncHashForCurrentTab({ replace: true });
    return;
  }

  if (action === "open-edit") {
    setUi({ tab: "today", todayMode: "edit", modal: null });
    return;
  }

  if (action === "switch-profile") {
    const id = t.dataset.id;
    const profiles = listProfiles();
    const prev = profiles.find((p) => p.active);
    if (!id || prev?.id === id) return;
    const profile = profiles.find((p) => p.id === id);
    const name = profile?.displayName || "this profile";
    const prevId = prev?.id || null;
    openConfirm({
      title: `Switch to ${name}?`,
      message: "Your current track stays saved on this device. You can undo right after switching.",
      confirmLabel: "Switch track",
      onConfirm: () => {
        switchProfile(id);
        syncThemeAndTextSize(state, { force: true });
        if (prevId) {
          offerUndo(`Now on ${name}`, () => {
            switchProfile(prevId);
            syncThemeAndTextSize(state, { force: true });
          });
        } else {
          showToast(`Now on ${name}`);
        }
      },
    });
    return;
  }

  if (action === "create-profile") {
    const id = createProfile(t.dataset.kind || "blank");
    if (!id) {
      showToast("3 tracks max on this device. Remove one to add another.");
      return;
    }
    syncThemeAndTextSize(state, { force: true });
    showToast(t.dataset.kind === "marco" ? "Sample track added" : "Blank track added");
    return;
  }

  if (action === "fitness-history-sort") {
    const sort = t.dataset.sort === "oldest" ? "oldest" : "recent";
    setUi({ fitnessHistorySort: sort, fitnessHistoryPage: 0 });
    return;
  }

  if (action === "toggle-fitness-session-menu") {
    setUi({ fitnessSessionMenuOpen: !ui.fitnessSessionMenuOpen, fitnessRestPresetsOpen: false });
    return;
  }

  if (action === "open-rest-presets") {
    setUi({ fitnessRestPresetsOpen: true, fitnessSessionMenuOpen: false });
    return;
  }

  if (action === "fitness-history-muscle") {
    const muscle = t.dataset.muscle || null;
    const next = ui.fitnessHistoryMuscle === muscle ? null : muscle;
    setUi({ fitnessHistoryMuscle: next, fitnessHistoryPage: 0, fitnessHistoryFocus: "balance" });
    return;
  }

  if (action === "proof-share-scope") {
    setUi({ proofShareScope: t.dataset.scope === "month" ? "month" : "week" });
    return;
  }

  if (action === "edit-profile") {
    const profiles = listProfiles();
    const profile = profiles.find((p) => p.id === t.dataset.id);
    if (!profile) return;
    setUi({
      modal: "profile-editor",
      editingProfile: { id: profile.id, displayName: profile.displayName },
    });
    return;
  }

  if (action === "delete-profile") {
    const profiles = listProfiles();
    if (profiles.length <= 1) {
      showToast("One track must stay.");
      return;
    }
    const profile = profiles.find((p) => p.id === t.dataset.id);
    if (!profile) return;
    setUi({
      modal: "delete-profile",
      deletingProfile: { id: profile.id, displayName: profile.displayName },
    });
    return;
  }

  if (action === "confirm-delete-profile") {
    const id = t.dataset.id;
    const snapshot = getProfileSnapshot(id);
    const wasActive = listProfiles().find((p) => p.id === id)?.active;
    const ok = deleteProfile(id);
    syncThemeAndTextSize(state, { force: true });
    clearModalState();
    if (ok && snapshot) {
      offerUndo(`Removed ${snapshot.settings?.displayName || "profile"}`, () => {
        restoreProfile(snapshot, Boolean(wasActive));
        syncThemeAndTextSize(state, { force: true });
      });
    } else {
      if (!ok) showToast("Track not removed. Nothing changed.");
    }
    return;
  }

  if (action === "set-challenge-length") {
    const days = Number(t.dataset.days);
    if (days === 90 && !state.settings?.premiumUnlocked) {
      showToast("90-day tracks need Beta. Turn it on in Profile → Beta. Length unchanged.");
      return;
    }
    const ok = setChallengeLength(days);
    if (!ok) {
      showToast(`${days}-day tracks need Beta. Turn it on in Profile → Beta. Length unchanged.`);
      return;
    }
    showToast(`Track length: ${days} days`);
    return;
  }

  if (action === "copy-script") {
    const playbook = mergePlaybookFor(state);
    const text = playbook.scripts?.[t.dataset.script] || "";
    if (!text) return;
    navigator.clipboard
      ?.writeText(text)
      .then(() => showToast("Script copied"))
      .catch(() => showToast("Not copied. Long-press to copy manually."));
    return;
  }

  if (action === "day30-open") {
    setUi({ day30Open: ui.day30Open === t.dataset.id ? null : t.dataset.id });
    return;
  }

  if (action === "day30-status") {
    const id = t.dataset.id;
    const prev = state.day30Answers?.[id] || {};
    setDay30Answer(id, { status: t.dataset.status, note: prev.note || "" });
    return;
  }

  if (action === "day30-coach") {
    setUi({ day30Coach: !ui.day30Coach });
    return;
  }

  if (action === "toggle-block") {
    const date = t.dataset.date;
    const id = t.dataset.id;
    if (!id || !date) return;
    if (t.dataset.morphing === "1") return;
    const realToday = todayKey();
    const trackStart = state.challenge?.startDate;
    const isPreStart = Boolean(trackStart && date < trackStart);
    const isEditable =
      !isPreStart &&
      (date === realToday || (date === yesterdayKey() && state.settings.yesterdayCatchUp !== false));
    if (!isEditable) {
      const msg = isPreStart
        ? `Not started · starts ${formatDisplayDate(trackStart)}`
        : date > realToday
          ? `Preview only · unlocks on ${formatDisplayDate(date)}`
          : "Past day · view only";
      showToast(msg);
      return;
    }
    const blocks = resolveBlocksForDate(state, date);
    const block = blocks.find((b) => b.id === id);
    const wasDone = Boolean(state.completions?.[date]?.[id]);
    const wasSealedBefore = completionForDate(state, date).complete;
    const commitBlockToggle = () => {
      preferTodayPatch = true;
      toggleBlock(date, id);
      if (!wasDone) hapticCheck();
      if (!wasDone && !state.settings?.modulesUnlocked?.proof) {
        if (block && !block.soft) unlockModule("proof");
      }
      const compAfter = completionForDate(state, date);
      if (compAfter.complete && date === realToday) {
        maybeCelebrate(date);
      } else if (wasDone) {
        if (wasSealedBefore && !compAfter.complete) {
          const leftAfter = Math.max(0, compAfter.coreCount - compAfter.doneCore);
          showToast(`Day reopened. ${leftAfter} core to seal.`);
        } else {
          showToast(`Unchecked ${block?.label || "block"}.`);
        }
      } else {
        const { focus: nextFocus, mode: nextMode, missed: nextMissed = [] } = findNextCoreBlock(
          blocks,
          state.completions?.[date] || {},
          date === realToday ? nowMinutes() : null
        );
        const checkedLabel = block?.label || "block";
        const carriedNote = nextMissed.length
          ? ` ${nextMissed.length} carried from earlier.`
          : "";
        if (!nextFocus) {
          showToast(`Checked ${checkedLabel}. Core done; optional blocks remain.`);
        } else if (nextMode === "catchup") {
          showToast(
            `Checked ${checkedLabel}. Next carried: ${nextFocus.label}.${carriedNote}`
          );
        } else if (nextMode === "now") {
          showToast(`Checked ${checkedLabel}. Now: ${nextFocus.label}.${carriedNote}`);
        } else {
          showToast(`Checked ${checkedLabel}. Next: ${nextFocus.label}.${carriedNote}`);
        }
      }
    };

    if (!wasDone) {
      const lateCheck = isLateRetroactiveCheck(block, {
        date,
        today: realToday,
        nowMins: nowMinutes(),
        blocks,
      });
      if (lateCheck.late) {
        const hrs = Math.max(1, Math.round(lateCheck.minutesLate / 60));
        const lateText = hrs === 1 ? "1 hour" : `${hrs} hours`;
        const timePart = block?.time ? `, ${formatTimeShort(block.time)}` : "";
        openConfirm({
          title: `Check ${block?.label || "block"}?`,
          message:
            date < realToday
              ? `It was scheduled yesterday${timePart}. Check it only if you finished it. You can uncheck anytime.`
              : `It was scheduled${timePart}, about ${lateText} ago. Check it only if you finished it. You can uncheck anytime.`,
          confirmLabel: "Yes, finished",
          cancelLabel: "Leave carried",
          onConfirm: () => {
            clearModalState();
            commitBlockToggle();
          },
        });
        return;
      }
      const reducedMotion =
        typeof window !== "undefined" &&
        window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
      if (
        activeDirection &&
        t.dataset.source === "header" &&
        !reducedMotion
      ) {
        const willSeal = t.dataset.willSeal === "true";
        const isUpper = activeDirection === "b";
        t.dataset.morphing = "1";
        t.setAttribute("aria-busy", "true");
        t.classList.add("is-morphing", ...(willSeal ? ["is-morphing-seal"] : []));
        const doneLabel = willSeal
          ? isUpper ? "DAY SEALED" : "Day sealed"
          : isUpper ? "CHECKED" : "Checked";
        t.textContent = doneLabel;
        announceDirectionLive(doneLabel);
        setTimeout(() => {
          commitBlockToggle();
        }, 220);
        return;
      }
    }

    commitBlockToggle();
    return;
  }

  if (action === "dismiss-backup-nudge") {
    updateSettings({ backupNudgeDismissed: true });
    preferTodayPatch = true;
    return;
  }

  if (action === "today-view") {
    const view = t.dataset.view === "timeline" ? "timeline" : "list";
    updateSettings({ todayView: view });
    setUi({ todayView: view });
    return;
  }

  if (action === "setup-toggle-build-day") {
    const day = Number(t.dataset.day);
    const current = Array.isArray(ui.setupBuildDays) ? [...ui.setupBuildDays] : defaultBuildDays();
    const next = current.includes(day) ? current.filter((d) => d !== day) : [...current, day].sort();
    setUi({ setupBuildDays: next });
    return;
  }

  if (action === "setup-toggle-module") {
    const mod = t.dataset.module;
    const modules = { ...(ui.setupModules || {}) };
    modules[mod] = Boolean(t.checked);
    setUi({ setupModules: modules });
    return;
  }

  if (action === "setup-block-preset") {
    setUi({ setupBlockPreset: t.value || t.dataset.preset || "morning" });
    return;
  }

  if (action === "setup-hustle-pack") {
    setUi({ setupHustlePack: t.dataset.pack || "blank" });
    return;
  }

  if (action === "dismiss-celebrate") {
    const date = ui.celebrate?.date || todayKey();
    markCelebrated(date);
    setUi({ celebrate: null });
    return;
  }

  if (action === "start-challenge") {
    patchState((s) => startChallenge(s));
    return;
  }

  if (action === "delete-uber") {
    const id = t.dataset.id;
    const log = state.uberLog || [];
    const idx = log.findIndex((e) => e.id === id);
    if (idx < 0) return;
    const entry = { ...log[idx] };
    openConfirm({
      title: "Delete this session?",
      message: "Undo appears after.",
      confirmLabel: "Delete session",
      cancelLabel: "Keep session",
      danger: true,
      onConfirm: () => {
        deleteUberEntry(id);
        clearModalState();
        offerUndo("Session removed", () => restoreUberEntry(entry, idx));
      },
    });
    return;
  }

  if (action === "add-uber") {
    setUi({
      modal: "uber-editor",
      editingUber: { id: "", date: todayKey(), miles: "", earnings: "" },
    });
    return;
  }

  if (action === "edit-uber") {
    const entry = (state.uberLog || []).find((e) => e.id === t.dataset.id);
    if (!entry) return;
    setUi({ modal: "uber-editor", editingUber: { ...entry } });
    return;
  }

  if (action === "delete-outreach") {
    const id = t.dataset.id;
    const log = state.outreachLog || [];
    const idx = log.findIndex((e) => e.id === id);
    if (idx < 0) return;
    const entry = { ...log[idx] };
    openConfirm({
      title: "Delete this log?",
      message: "Undo appears after.",
      confirmLabel: "Delete log",
      cancelLabel: "Keep log",
      danger: true,
      onConfirm: () => {
        deleteOutreach(id);
        clearModalState();
        offerUndo("Log removed", () => restoreOutreach(entry, idx));
      },
    });
    return;
  }

  if (action === "add-outreach") {
    const hCfg = hustleModeConfig(state.settings?.hustleMode);
    setUi({
      modal: "outreach-editor",
      editingOutreach: {
        id: "",
        date: todayKey(),
        who: "",
        channel: hCfg.defaultChannel,
        status: hCfg.defaultStatus,
        note: "",
      },
      hustleTab: "log",
      tab: "freelance",
    });
    return;
  }

  if (action === "edit-outreach") {
    const entry = (state.outreachLog || []).find((e) => e.id === t.dataset.id);
    if (!entry) return;
    setUi({ modal: "outreach-editor", editingOutreach: { ...entry } });
    return;
  }

  if (action === "set-outreach-status") {
    updateOutreach(t.dataset.id, { status: t.dataset.status });
    return;
  }

  if (action === "toggle-hustle") {
    toggleHustleCheck(t.dataset.id);
    return;
  }

  if (action === "clear-override") {
    withPlanFriction(() => setWorkOverride(t.dataset.date, null));
    return;
  }

  if (action === "add-block") {
    const day = Number(t.dataset.day);
    const date = t.dataset.date;
    const mode = t.dataset.mode || "template";
    withPlanFriction(() => {
      setUi({
        modal: "block-editor",
        editingBlock: {
          day,
          date,
          mode,
          index: -1,
          label: "",
          time: "",
          details: "",
          soft: false,
          tags: "",
        },
      });
    });
    return;
  }

  if (action === "edit-block") {
    const day = Number(t.dataset.day);
    const date = t.dataset.date;
    const mode = t.dataset.mode || "template";
    const index = Number(t.dataset.index);
    const block = getBlocksContext(mode, day, date)[index];
    withPlanFriction(() => {
      setUi({
        modal: "block-editor",
        openBlockMenuIndex: null,
        editingBlock: {
          day,
          date,
          mode,
          index,
          label: block.label,
          time: block.time,
          details: block.details || "",
          soft: Boolean(block.soft),
          tags: block.tags || [],
        },
      });
    });
    return;
  }

  if (action === "delete-block") {
    const day = Number(t.dataset.day);
    const date = t.dataset.date;
    const mode = t.dataset.mode || "template";
    const index = Number(t.dataset.index);
    withPlanFriction(() => {
      const blocks = getBlocksContext(mode, day, date);
      blocks.splice(index, 1);
      saveBlocksContext(mode, day, date, blocks, `Deleted block (${mode})`);
    });
    return;
  }

  if (action === "move-block") {
    const day = Number(t.dataset.day);
    const date = t.dataset.date;
    const mode = t.dataset.mode || "template";
    const index = Number(t.dataset.index);
    const dir = Number(t.dataset.dir);
    withPlanFriction(() => {
      const blocks = getBlocksContext(mode, day, date);
      const target = index + dir;
      if (target < 0 || target >= blocks.length) return;
      const copy = [...blocks];
      const [item] = copy.splice(index, 1);
      copy.splice(target, 0, item);
      saveBlocksContext(mode, day, date, copy, `Reordered blocks (${mode})`);
    });
    return;
  }

  if (action === "confirm-plan-edit") {
    const fn = pendingPlanAction;
    pendingPlanAction = null;
    setUi({ modal: null });
    if (fn) fn();
    return;
  }

  if (action === "export-backup") {
    downloadExport();
    hapticSuccess();
    return;
  }

  if (action === "update-today-from-template") {
    withPlanFriction(() => {
      const key = todayKey();
      const dow = new Date().getDay();
      const blocks = blocksFor(state, dow).map((b) => ({ ...b, tags: b.tags ? [...b.tags] : [] }));
      updateDateBlocks(key, blocks, "Updated today from week template");
      setUi({
        tab: "today",
        todayMode: "track",
        selectedDate: key,
        selectedDay: dow,
        planMode: "template",
      });
      showToast("Today replaced with template");
    });
    return;
  }

  if (action === "reset-seed") {
    withPlanFriction(() => resetScheduleToSeed());
  }
});

function syncBlockEditorSaveButton(fromEl) {
  const form = fromEl?.closest?.('form[data-action="save-block"]') || fromEl;
  if (!form || form.dataset?.action !== "save-block") return;
  const btn = form.querySelector('button[type="submit"]');
  const hint = form.querySelector("[data-missing-hint]");
  const enabled = isSaveBlockEnabled(form, ui.editingBlock);
  if (btn) btn.disabled = !enabled;
  if (hint) {
    const hasTitle = Boolean(form.label?.value?.trim());
    hint.hidden = enabled;
    hint.textContent = hasTitle ? "Make a change to save." : "Enter a block title to save.";
  }
}

app.addEventListener("change", async (event) => {
  const input = event.target;
  if (input?.dataset?.action === "fitness-set-field") {
    commitFitnessSetField(input);
    return;
  }
  if (input?.dataset?.action === "set-override-date") {
    setUi({ overrideDate: input.value });
    return;
  }
  if (input?.dataset?.action === "set-body-weight") {
    commitBodyWeight(input);
    return;
  }
  if (input?.dataset?.action === "toggle-catchup") {
    updateSettings({ yesterdayCatchUp: Boolean(input.checked) });
    return;
  }
  if (input?.dataset?.action === "toggle-surface") {
    if (input.dataset.surface === "hustle") return;
    updateSettings({
      modulesUnlocked: { ...(state.settings?.modulesUnlocked || {}), fitness: Boolean(input.checked), hustle: false },
    });
    return;
  }
  if (input?.dataset?.action === "toggle-premium-beta") {
    setPremiumUnlocked(Boolean(input.checked));
    showToast(input.checked ? "Beta features on" : "Beta features off");
    return;
  }
  if (input?.dataset?.action === "setup-toggle-module") {
    const mod = input.dataset.module;
    const modules = { ...(ui.setupModules || {}) };
    modules[mod] = Boolean(input.checked);
    setUi({ setupModules: modules });
    return;
  }
  if (input?.dataset?.action === "setup-block-preset") {
    setUi({ setupBlockPreset: input.value || "morning" });
    return;
  }
  if (input?.dataset?.action === "welcome-focus-pick") {
    setUi({ welcomeFocus: input.value || null });
    return;
  }
  if (input?.dataset?.action === "welcome-block-preset") {
    setUi({ setupBlockPreset: input.value || "morning" });
    return;
  }
  if (input?.closest?.('form[data-action="save-block"]')) {
    syncBlockEditorSaveButton(input);
    return;
  }
  if (input?.dataset?.action !== "import-backup") return;
  const file = input.files?.[0];
  if (!file) return;
  if (file.size > 2_000_000) {
    showFlash("error", "Backup file is too large (max 2 MB).");
    input.value = "";
    return;
  }
  try {
    const text = await file.text();
    const summary = summarizeBackupImport(text);
    setUi({ modal: "import-preview", pendingImport: summary });
  } catch (error) {
    console.warn(error);
    showFlash("error", error?.message || "Could not read that backup file.");
  } finally {
    input.value = "";
  }
});

app.addEventListener("input", (event) => {
  const el = event.target;
  if (el?.id && Number(el.maxLength) > 0) {
    const counter = app.querySelector(`[data-counter-for="${CSS.escape(el.id)}"]`);
    if (counter) counter.textContent = `${String(el.value || "").length}/${el.maxLength}`;
  }
  if (el?.dataset?.action === "welcome-name-input") {
    ui.welcomeName = String(el.value || "").slice(0, 24);
    return;
  }
  const uberForm = el?.closest?.('form[data-action="save-uber"]');
  if (uberForm) {
    const milesVal = parseFloat(uberForm.miles?.value);
    const ok = Number.isFinite(milesVal) && milesVal > 0;
    const btn = uberForm.querySelector('button[type="submit"]');
    const hint = uberForm.querySelector("[data-missing-hint]");
    if (btn) btn.disabled = !ok;
    if (hint) hint.hidden = ok;
    return;
  }
  const outreachForm = el?.closest?.('form[data-action="save-outreach"]');
  if (outreachForm) {
    const ok = Boolean(outreachForm.who?.value?.trim());
    const btn = outreachForm.querySelector('button[type="submit"]');
    const hint = outreachForm.querySelector("[data-missing-hint]");
    if (btn) btn.disabled = !ok;
    if (hint) hint.hidden = ok;
    return;
  }
  const identityForm = el?.closest?.('form[data-action="profile-identity"]');
  if (identityForm) {
    const ok = Boolean(identityForm.displayName?.value?.trim());
    const btn = identityForm.querySelector('button[type="submit"]');
    const hint = identityForm.querySelector("[data-missing-hint]");
    if (btn) btn.disabled = !ok;
    if (hint) hint.hidden = ok;
    return;
  }
  const profileForm = el?.closest?.('form[data-action="save-profile"]');
  if (profileForm) {
    const ok = Boolean(profileForm.displayName?.value?.trim());
    const btn = profileForm.querySelector('button[type="submit"]');
    const hint = profileForm.querySelector("[data-missing-hint]");
    if (btn) btn.disabled = !ok;
    if (hint) hint.hidden = ok;
    return;
  }
  if (el?.closest?.('form[data-action="save-block"]')) {
    syncBlockEditorSaveButton(el);
    return;
  }
  if (el?.dataset?.action === "set-override-date") {
    // Commit on change/blur only — avoid remounting while typing the date.
    return;
  }
  if (el?.dataset?.action === "fitness-set-field") {
    // Commit on change/blur only so focus survives keystrokes.
    return;
  }
  if (el?.dataset?.action === "set-body-weight") {
    return;
  }
  if (el?.dataset?.action === "muscle-search") {
    if (ui.muscleSearch !== el.value) {
      preferMusclePickerPatch = true;
      setUi({ muscleSearch: el.value });
    }
    return;
  }
  if (el?.name === "query" && el.closest('[data-action="search-exercise"]')) {
    const q = el.value;
    clearTimeout(fitnessSearchTimer);
    fitnessSearchTimer = setTimeout(() => {
      if (ui.fitnessSearch === q) return;
      preferAddExerciseSearchPatch = true;
      setUi({ fitnessSearch: q });
    }, 280);
  }
});

app.addEventListener("blur", (event) => {
  const el = event.target;
  if (el?.dataset?.action === "fitness-set-field") {
    commitFitnessSetField(el);
    return;
  }
  if (el?.dataset?.action === "set-body-weight") {
    commitBodyWeight(el);
    return;
  }
  if (el?.dataset?.action === "set-override-date" && el.value && el.value !== ui.overrideDate) {
    setUi({ overrideDate: el.value });
  }
}, true);

app.addEventListener("focusin", (event) => {
  const el = event.target;
  if (el?.id === "fitness-body-weight" || el?.dataset?.action === "fitness-set-field") {
    requestAnimationFrame(() => placeCaretAtEnd(el));
  }
  // Keyboard focus on a selected-muscle chip: scroll the fixed chip slot
  // horizontally so the whole chip (and its inset focus ring) is inside it.
  // Browsers leave a half-cut chip half-cut on Tab. :focus-visible keeps
  // taps/clicks from moving the chip under the finger; only the slot's own
  // scrollLeft changes, so cells/modal/window never move.
  if (el?.dataset?.pickSource === "chip" && el.matches?.(":focus-visible")) {
    const row = el.closest(".muscle-selected-row");
    if (row) {
      const rowRect = row.getBoundingClientRect();
      const chipRect = el.getBoundingClientRect();
      if (chipRect.left < rowRect.left) row.scrollLeft -= rowRect.left - chipRect.left + 6;
      else if (chipRect.right > rowRect.right) row.scrollLeft += chipRect.right - rowRect.right + 6;
    }
  }
});

function announceFitnessDnD(message) {
  const live = app.querySelector("#fitness-dnd-live");
  if (live) live.textContent = message;
}

let fitnessPointerDragging = false;
let fitnessDragSessionId = null;
let fitnessDragKind = null;
let fitnessDragFromId = null;
let fitnessDragPairId = null;
let fitnessGhost = null;
let fitnessPlaceholder = null;
let fitnessList = null;
let fitnessDragOffsetY = 0;
let fitnessDragStartIndex = -1;
let fitnessDragLastIndex = -1;
let fitnessDragAnnounceAt = 0;
let fitnessSuppressClick = false;
let fitnessAutoScrollRaf = null;
let fitnessLastClientY = 0;

function fitnessUnitKey(el) {
  if (!el) return null;
  if (el.matches?.("[data-pair-group]")) {
    return { type: "pair", pairId: el.dataset.pairId || "" };
  }
  if (el.matches?.("[data-exercise-card]")) {
    return { type: "solo", id: el.dataset.exerciseId || "" };
  }
  return null;
}

function fitnessListUnits(list) {
  if (!list) return [];
  return [...list.children].filter(
    (el) => el !== fitnessGhost && el !== fitnessPlaceholder && el.matches?.("[data-exercise-card], [data-pair-group]")
  );
}

function fitnessPlaceholderIndex() {
  if (!fitnessList || !fitnessPlaceholder) return -1;
  let index = 0;
  for (const el of fitnessList.children) {
    if (el === fitnessGhost) continue;
    if (el === fitnessPlaceholder) return index;
    if (el.matches?.("[data-exercise-card], [data-pair-group]")) index += 1;
  }
  return index;
}

function updateFitnessDragBadge(fromIndex, toIndex, total) {
  const el = fitnessGhost;
  if (!el || fromIndex < 0 || total < 1) return;
  let badge = el.querySelector(":scope > .fitness-dnd-badge") || el.querySelector(".fitness-dnd-badge");
  if (!badge) {
    badge = document.createElement("span");
    badge.className = "fitness-dnd-badge";
    badge.setAttribute("aria-hidden", "true");
    el.appendChild(badge);
  }
  const pos = Math.max(1, Math.min(total, (toIndex >= 0 ? toIndex : fromIndex) + 1));
  const arrow = toIndex > fromIndex ? "↓" : toIndex < fromIndex ? "↑" : "·";
  badge.textContent = `${arrow} ${pos} / ${total}`;
}

function positionFitnessGhost(clientY) {
  if (!fitnessGhost) return;
  const top = clientY - fitnessDragOffsetY;
  fitnessGhost.style.top = `${top}px`;
}

function moveFitnessPlaceholder(clientY) {
  if (!fitnessList || !fitnessPlaceholder) return;
  const units = fitnessListUnits(fitnessList);
  let placed = false;
  for (const unit of units) {
    const rect = unit.getBoundingClientRect();
    if (clientY < rect.top + rect.height / 2) {
      if (unit.previousElementSibling !== fitnessPlaceholder) {
        fitnessList.insertBefore(fitnessPlaceholder, unit);
      }
      placed = true;
      break;
    }
  }
  if (!placed && fitnessPlaceholder.parentNode === fitnessList) {
    fitnessList.appendChild(fitnessPlaceholder);
  }
}

function fitnessDragScrollDelta(clientY) {
  const edge = 64;
  const vh = window.innerHeight;
  if (clientY < edge) return -12;
  if (clientY > vh - edge) return 12;
  return 0;
}

function stopFitnessAutoScroll() {
  if (fitnessAutoScrollRaf) {
    cancelAnimationFrame(fitnessAutoScrollRaf);
    fitnessAutoScrollRaf = null;
  }
}

function tickFitnessDrag(clientY) {
  fitnessLastClientY = clientY;
  positionFitnessGhost(clientY);
  const dy = fitnessDragScrollDelta(clientY);
  if (dy) window.scrollBy(0, dy);
  moveFitnessPlaceholder(clientY);
  const total = fitnessListUnits(fitnessList).length + 1;
  const toIndex = fitnessPlaceholderIndex();
  updateFitnessDragBadge(fitnessDragStartIndex, toIndex, total);
  if (toIndex !== fitnessDragLastIndex && Date.now() - fitnessDragAnnounceAt > 400) {
    fitnessDragLastIndex = toIndex;
    fitnessDragAnnounceAt = Date.now();
    const arrow = toIndex > fitnessDragStartIndex ? "down" : toIndex < fitnessDragStartIndex ? "up" : "same";
    announceFitnessDnD(`Position ${toIndex + 1} of ${total}, ${arrow}`);
  }
  if (dy) {
    stopFitnessAutoScroll();
    fitnessAutoScrollRaf = requestAnimationFrame(() => tickFitnessDrag(fitnessLastClientY));
  } else {
    stopFitnessAutoScroll();
  }
}

function collectFitnessUnitKeys() {
  if (!fitnessList || !fitnessGhost) return [];
  const keys = [];
  for (const el of fitnessList.children) {
    if (el === fitnessPlaceholder) {
      const key = fitnessUnitKey(fitnessGhost);
      if (key) keys.push(key);
      continue;
    }
    if (el === fitnessGhost) continue;
    const key = fitnessUnitKey(el);
    if (key) keys.push(key);
  }
  return keys;
}

function restoreFitnessGhostToList() {
  if (!fitnessGhost) return;
  fitnessGhost.classList.remove("fitness-drag-ghost");
  fitnessGhost.style.cssText = "";
  if (fitnessPlaceholder?.parentNode) {
    fitnessPlaceholder.parentNode.insertBefore(fitnessGhost, fitnessPlaceholder);
  }
  fitnessPlaceholder?.remove();
  fitnessGhost.querySelectorAll(".fitness-dnd-badge").forEach((node) => node.remove());
}

function resetFitnessDragState() {
  stopFitnessAutoScroll();
  document.documentElement.classList.remove("is-fitness-dragging");
  fitnessPointerDragging = false;
  fitnessDragSessionId = null;
  fitnessDragKind = null;
  fitnessDragFromId = null;
  fitnessDragPairId = null;
  fitnessGhost = null;
  fitnessPlaceholder = null;
  fitnessList = null;
  fitnessDragOffsetY = 0;
  fitnessDragStartIndex = -1;
  fitnessDragLastIndex = -1;
}

function abortFitnessDrag() {
  restoreFitnessGhostToList();
  resetFitnessDragState();
}

function startFitnessGripDrag(event, unit, kind) {
  const list = unit.closest("[data-fitness-list]");
  if (!list) return;
  event.preventDefault();
  const rect = unit.getBoundingClientRect();
  fitnessPointerDragging = true;
  fitnessList = list;
  fitnessGhost = unit;
  fitnessDragKind = kind;
  fitnessDragSessionId = kind === "pair" ? unit.dataset.session : unit.dataset.sessionId;
  fitnessDragPairId = kind === "pair" ? unit.dataset.pairId : null;
  fitnessDragFromId = kind === "exercise" ? unit.dataset.exerciseId : null;
  fitnessDragOffsetY = event.clientY - rect.top;
  fitnessLastClientY = event.clientY;

  const placeholder = document.createElement("div");
  placeholder.className = "fitness-drag-placeholder";
  placeholder.style.height = `${rect.height}px`;
  placeholder.setAttribute("aria-hidden", "true");
  fitnessPlaceholder = placeholder;
  list.insertBefore(placeholder, unit);

  unit.classList.add("fitness-drag-ghost");
  unit.style.position = "fixed";
  unit.style.left = `${rect.left}px`;
  unit.style.width = `${rect.width}px`;
  unit.style.top = `${rect.top}px`;
  unit.style.zIndex = "80";
  unit.style.margin = "0";
  unit.style.pointerEvents = "none";

  const unitsBeforeLift = [...list.children].filter(
    (el) => el !== placeholder && el.matches?.("[data-exercise-card], [data-pair-group]")
  );
  fitnessDragStartIndex = Math.max(0, unitsBeforeLift.indexOf(unit));
  if (fitnessDragStartIndex < 0) fitnessDragStartIndex = 0;
  fitnessDragLastIndex = fitnessDragStartIndex;
  document.documentElement.classList.add("is-fitness-dragging");
  try {
    unit.setPointerCapture?.(event.pointerId);
  } catch {
    /* ignore */
  }
  hapticCheck();
  const label =
    kind === "pair" ? unit.dataset.pairType || "group" : unit.dataset.exerciseName || "exercise";
  announceFitnessDnD(`Picked up ${label}. Drag to reorder.`);
  positionFitnessGhost(event.clientY);
  updateFitnessDragBadge(fitnessDragStartIndex, fitnessDragStartIndex, unitsBeforeLift.length);
}

function finishFitnessGripDrop() {
  if (!fitnessPointerDragging || !fitnessDragSessionId) {
    abortFitnessDrag();
    return;
  }
  const sessionId = fitnessDragSessionId;
  const snapshot = cloneSessionExercises(sessionId);
  const keys = collectFitnessUnitKeys();
  const toIndex = fitnessPlaceholderIndex();
  restoreFitnessGhostToList();
  resetFitnessDragState();
  fitnessSuppressClick = true;
  setTimeout(() => {
    fitnessSuppressClick = false;
  }, 320);

  if (!keys.length) {
    announceFitnessDnD("Reorder cancelled");
    return;
  }
  const ok = reorderFitnessUnits(sessionId, keys);
  if (ok && snapshot) {
    pendingUndoFn = null;
    setUiSilent({ fitnessUndo: { sessionId, exercises: snapshot } });
    toastController.offerUndo({
      message: "Exercise order updated",
      action: "fitness-undo",
      actionLabel: "Undo",
      durationMs: UNDO_TOAST_MS,
      onExpire: () => setUiSilent({ fitnessUndo: null }),
    });
    announceFitnessDnD(`Moved to position ${toIndex + 1}`);
  } else {
    announceFitnessDnD("Reorder cancelled");
  }
}

function offerFitnessUndo(sessionId, label) {
  if (!sessionId) return;
  const exercises = cloneSessionExercises(sessionId);
  if (!exercises) return;
  pendingUndoFn = null;
  setUiSilent({ fitnessUndo: { sessionId, exercises } });
  toastController.offerUndo({
    message: label || "Done",
    action: "fitness-undo",
    actionLabel: "Undo",
    durationMs: UNDO_TOAST_MS,
    onExpire: () => setUiSilent({ fitnessUndo: null }),
  });
}

app.addEventListener(
  "pointerdown",
  (event) => {
    if (event.button != null && event.button !== 0) return;
    if (fitnessPointerDragging) return;
    const pairGrip = event.target.closest?.("[data-long-press-drag-pair]");
    const cardGrip = event.target.closest?.("[data-long-press-drag-handle]");
    if (pairGrip) {
      const pairGroup = pairGrip.closest("[data-pair-group]");
      if (pairGroup) startFitnessGripDrag(event, pairGroup, "pair");
      return;
    }
    if (cardGrip) {
      const card = cardGrip.closest("[data-exercise-card]");
      if (card) startFitnessGripDrag(event, card, "exercise");
    }
  },
  { passive: false }
);

app.addEventListener(
  "pointermove",
  (event) => {
    if (!fitnessPointerDragging) return;
    event.preventDefault();
    tickFitnessDrag(event.clientY);
  },
  { passive: false }
);

app.addEventListener("pointerup", () => {
  if (fitnessPointerDragging) finishFitnessGripDrop();
});

app.addEventListener("pointercancel", () => {
  if (fitnessPointerDragging) abortFitnessDrag();
});

app.addEventListener(
  "click",
  (event) => {
    if (!fitnessSuppressClick) return;
    if (event.target.closest("[data-exercise-card], [data-pair-group]")) {
      event.preventDefault();
      event.stopPropagation();
    }
  },
  true
);

app.addEventListener("submit", (event) => {
  const form = event.target.closest("[data-action]");
  if (!form) return;
  event.preventDefault();

  if (
    form.dataset.action === "uber-form" ||
    form.dataset.action === "save-uber" ||
    form.dataset.action === "outreach-form" ||
    form.dataset.action === "save-outreach" ||
    form.dataset.action === "save-hustle-brief" ||
    form.dataset.action === "hustle-flow-add" ||
    form.dataset.action === "hustle-ramp-add"
  ) {
    return;
  }

  if (form.dataset.action === "save-uber") {
    const miles = parseFloat(form.miles.value);
    const earnings = parseFloat(form.earnings.value);
    if (!miles || Number.isNaN(miles)) return;
    const payload = {
      date: form.date.value || todayKey(),
      miles,
      earnings: Number.isNaN(earnings) ? 0 : earnings,
    };
    const id = form.id.value;
    if (id) updateUberEntry(id, payload);
    else addUberEntry(payload.miles, payload.earnings, payload.date);
    clearModalState();
    showToast("Session saved");
    return;
  }

  if (form.dataset.action === "outreach-form") {
    addOutreach({
      who: form.who.value.trim(),
      channel: form.channel.value.trim() || "dm",
      status: form.status.value || "sent",
      note: form.note.value.trim(),
    });
    form.reset();
    return;
  }

  if (form.dataset.action === "save-outreach") {
    const hCfg = hustleModeConfig(state.settings?.hustleMode);
    const payload = {
      who: form.who.value.trim(),
      date: form.date.value || todayKey(),
      channel: form.channel.value.trim() || hCfg.defaultChannel,
      status: form.status.value || hCfg.defaultStatus,
      note: form.note.value.trim(),
    };
    if (!payload.who) return;
    const id = form.id.value;
    if (id) updateOutreach(id, payload);
    else addOutreach(payload);
    clearModalState();
    showToast("Log saved");
    return;
  }

  if (form.dataset.action === "save-profile") {
    const id = form.id.value;
    const name = form.displayName.value.trim();
    if (!id || !name) return;
    const ok = renameProfile(id, name);
    clearModalState();
    showToast(ok ? "Profile saved" : "Profile not saved. Changes kept on screen; retry.");
    return;
  }

  if (form.dataset.action === "profile-identity") {
    const name = form.displayName.value.trim();
    if (!name) return;
    updateSettings({
      displayName: name,
      bio: form.bio.value.trim(),
      portfolioUrl: form.portfolioUrl.value.trim(),
      linkedinUrl: form.linkedinUrl.value.trim(),
    });
    const activeId = listProfiles().find((p) => p.active)?.id;
    if (activeId) renameProfile(activeId, name);
    showToast("Name saved");
    return;
  }

  if (form.dataset.action === "day30-add") {
    const q = form.question.value.trim();
    if (!q) return;
    addDay30Question(q);
    form.reset();
    showToast("Question added");
    return;
  }

  if (form.dataset.action === "profile-day30-questions") {
    const lines = String(form.questions.value || "")
      .split("\n")
      .map((q) => q.trim())
      .filter(Boolean);
    setDay30Questions(lines);
    showToast("Review questions saved");
    return;
  }

  if (form.dataset.action === "profile-miles") {
    return;
  }

  if (form.dataset.action === "day30-note") {
    const id = form.dataset.id;
    const prev = state.day30Answers?.[id] || {};
    setDay30Answer(id, {
      status: prev.status || "partial",
      note: form.note.value.trim(),
    });
    return;
  }

  if (form.dataset.action === "override-form") {
    const date = form.date.value;
    const type = form.type.value;
    withPlanFriction(() => {
      setWorkOverride(date, {
        type,
        start: form.start.value.trim() || "10:00 AM",
        end: form.end.value.trim() || "7:30 PM",
        note: form.note.value.trim(),
      });
      setUi({ overrideDate: date });
    });
    return;
  }

  if (form.dataset.action === "save-block") {
    if (!isSaveBlockEnabled(form, ui.editingBlock)) return;
    const day = Number(form.day.value);
    const date = form.date.value;
    const mode = form.mode.value || "template";
    const index = Number(form.index.value);
    const hour = form.hour?.value;
    const minute = form.minute?.value;
    const rawTime =
      hour != null && minute != null && hour !== "" && minute !== ""
        ? `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`
        : form.time?.value || "";
    const wasSnapped = rawTime && snapTimeInputValue(rawTime) !== rawTime;
    const draft = createBlockFromForm(form);
    const blocks = getBlocksContext(mode, day, date);
    if (index < 0) {
      blocks.push(draft);
      saveBlocksContext(mode, day, date, blocks, `Added block (${mode})`);
    } else {
      const prev = blocks[index];
      blocks[index] = { ...prev, ...draft, id: prev.id || uid("custom") };
      saveBlocksContext(mode, day, date, blocks, `Edited block (${mode})`);
    }
    if (wasSnapped) showToast("Rounded to the nearest 15 minutes");
    clearModalState();
    return;
  }

  if (form.dataset.action === "set-custom-challenge-length" || form.dataset.action === "welcome-custom-challenge") {
    if (!state.settings?.premiumUnlocked) {
      showToast("Custom lengths need Beta. Turn it on in Profile → Beta. Length unchanged.");
      return;
    }
    const days = Number(form.days?.value);
    if (!setChallengeLength(days)) {
      showToast("Length unchanged. Pick 7 to 365 days.");
      return;
    }
    if (form.dataset.action === "welcome-custom-challenge") {
      setUi({ welcomeChallengeLength: days });
    }
    showToast(`Track length: ${days} days`);
    return;
  }

  if (form.dataset.action === "welcome-name") {
    const name = form.displayName.value.trim().slice(0, 24);
    if (!name) return;
    setUi({ welcomeStep: 2, welcomeName: name, welcomeFocus: null, modal: "welcome" });
    return;
  }

  if (form.dataset.action === "welcome-focus") {
    const name = form.displayName.value.trim().slice(0, 24);
    const focus = form.focus?.value || ui.welcomeFocus;
    if (!focus) {
      showToast("Pick Schedule, Fitness, or Both.");
      return;
    }
    const modulesFromFocus = { ...modulesForFocus(focus), money: false };
    setUi({
      welcomeStep: 3,
      welcomeName: name,
      welcomeFocus: focus,
      setupModules: modulesFromFocus,
      modal: "welcome",
    });
    return;
  }

  if (form.dataset.action === "welcome-mode") {
    const name = form.displayName.value.trim().slice(0, 24);
    const focus = form.focus?.value || ui.welcomeFocus || "both";
    const appMode = form.appMode.value === "full" ? "full" : "simple";
    const hasCoach = focus === "fitness" || focus === "both";
    completeWelcome(name, focus, appMode);
    setUi({
      welcomeStep: hasCoach ? 6 : 5,
      welcomeName: name,
      welcomeFocus: focus,
      welcomeAppMode: appMode,
      setupModules: {
        ...ui.setupModules,
        money: appMode === "full",
      },
      modal: "welcome",
    });
    return;
  }

  if (form.dataset.action === "search-exercise") {
    setUi({ fitnessSearch: form.query.value });
    return;
  }

  if (form.dataset.action === "save-hustle-brief") {
    updateHustlePlaybook({
      niche: form.niche.value.trim(),
      positioning: form.positioning.value.trim(),
      moneyBlock: form.moneyBlock.value.trim(),
    });
    updateSettings({
      portfolioUrl: form.portfolioUrl.value.trim(),
      linkedinUrl: form.linkedinUrl.value.trim(),
    });
    showToast("Brief saved");
    return;
  }

  if (form.dataset.action === "hustle-flow-add") {
    const playbook = mergePlaybookFor(state);
    const item = makeFlowItem(form.label.value, form.detail.value);
    if (!item.label) return;
    updateHustlePlaybook({ weeklyFlow: [...(playbook.weeklyFlow || []), item] });
    form.reset();
    showToast("Flow item added");
    return;
  }

  if (form.dataset.action === "hustle-ramp-add") {
    const playbook = mergePlaybookFor(state);
    const items = String(form.items.value || "")
      .split("\n")
      .map((x) => x.trim())
      .filter(Boolean);
    const week = makeRampWeek(form.label.value, items);
    if (!week.label || !week.items.length) return;
    updateHustlePlaybook({ ramp: [...(playbook.ramp || []), week] });
    form.reset();
    showToast("Ramp week added");
    return;
  }

  if (form.dataset.action === "save-hustle-scripts") {
    updateHustlePlaybook({
      scripts: {
        warmDm: form.warmDm.value,
        contraHeadline: form.contraHeadline.value,
        socialPost: form.socialPost.value,
        discoveryOpener: form.discoveryOpener.value,
      },
    });
    showToast("Scripts saved");
    return;
  }

  if (form.dataset.action === "custom-exercise") {
    const sessionId = form.sessionId.value;
    addCustomExerciseFromSearch(sessionId, form.name.value);
  }
});

loadState();
initDirection(document, undefined, { explicitTheme: getExplicitStoredTheme() || state?.settings?.theme || "light" });
applyTheme(getExplicitStoredTheme() || state?.settings?.theme || "light", { force: true, skipStorage: !getExplicitStoredTheme() });
if (shouldInjectAnalytics()) {
  inject();
}
syncThemeAndTextSize(state, { force: true });
resetToTodayUi();
setUi({
  tab: "today",
  theme: state?.settings?.theme || getStoredTheme(),
  hustleView: "fitness",
  fitnessTab: "today",
  ...(needsWelcome ? { welcomeStage: "entry", modal: null, welcomeStep: 1 } : {}),
});
subscribe(render);
render();

/** Tick rest timer + live session clock (DOM patch — no full remount). */
setInterval(() => {
  const onFitness = ui.tab === "freelance" && (ui.hustleView || "fitness") === "fitness";
  const timer = ui.restTimer;
  if (timer?.phase === "done") {
    if (Date.now() >= (timer.doneUntil || 0)) setUi({ restTimer: null });
    return;
  }
  if (timer?.endsAt) {
    if (Date.now() >= timer.endsAt) {
      playRestChime();
      setUi({ restTimer: { phase: "done", doneUntil: Date.now() + 4000 } });
      return;
    }
    if (onFitness) patchRestTimerBar();
  }
  if (onFitness) {
    const running = app.querySelector("[data-session-timer][data-running='1']");
    if (running) patchSessionTimerClock(app, state);
  }
}, 1000);

function syncKeyboardInset() {
  const vv = window.visualViewport;
  if (!vv) {
    document.documentElement.style.setProperty("--keyboard-inset", "0px");
    return;
  }
  const inset = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
  document.documentElement.style.setProperty("--keyboard-inset", `${Math.round(inset)}px`);
}
syncKeyboardInset();
window.visualViewport?.addEventListener("resize", syncKeyboardInset);
window.visualViewport?.addEventListener("scroll", syncKeyboardInset);
window.addEventListener("resize", syncKeyboardInset);

(function applyLaunchHash() {
  const rawHash = location.hash || "";
  if (rawHash.replace(/^#/, "").trim().toLowerCase() === "privacy") {
    setUi({ modal: "privacy" });
    return;
  }
  if (needsWelcome) return;
  if (!rawHash) {
    syncHashForCurrentTab({ replace: true });
    return;
  }
  applyHashRoute(rawHash);
})();

window.addEventListener("hashchange", () => {
  applyHashRoute(location.hash);
});

window.addEventListener("popstate", () => {
  applyHashRoute(location.hash);
});

function handleEscapeKey(event) {
  if (event.key !== "Escape" || event.defaultPrevented) return false;
  const open = app.querySelector(".date-field.is-open");
  if (open) {
    event.preventDefault();
    closeDateField(open);
    open.querySelector(".date-field-trigger")?.focus();
    return true;
  }
  if (ui.openExerciseMenu) {
    event.preventDefault();
    setUi({ openExerciseMenu: null });
    return true;
  }
  if (ui.celebrate) {
    event.preventDefault();
    if (ui.celebrate.type === "fitness") {
      setUi({ celebrate: null, fitnessTab: "today" });
    } else {
      const date = ui.celebrate?.date || todayKey();
      markCelebrated(date);
      setUi({ celebrate: null });
    }
    return true;
  }
  const commitOpen =
    !needsWelcome &&
    !state?.challenge?.startDate &&
    ui.modal !== "welcome" &&
    ui.modal !== "tips" &&
    ui.modal !== "privacy" &&
    !state?.settings?.onboardingCompleted;
  if (commitOpen) {
    event.preventDefault();
    setUi({ modal: "welcome", welcomeStage: "onboarding", welcomeStep: 3 });
    return true;
  }
  if (ui.modal === "welcome" || (needsWelcome && ui.welcomeStage === "onboarding" && !ui.modal)) {
    event.preventDefault();
    const step = Math.max(1, Number(ui.welcomeStep) || 1);
    if (step > 1) {
      setUi({ welcomeStep: step - 1 });
    } else {
      setUi({ welcomeStage: "entry", modal: null });
    }
    return true;
  }
  if (ui.modal) {
    event.preventDefault();
    const wasPrivacy = ui.modal === "privacy";
    clearModalState();
    if (wasPrivacy && !needsWelcome && window.location.hash === "#privacy") {
      syncHashForCurrentTab({ replace: true });
    }
    return true;
  }
  if (ui.fitnessSessionMenuOpen || ui.openBlockMenuIndex != null) {
    event.preventDefault();
    setUi({ fitnessSessionMenuOpen: false, openBlockMenuIndex: null });
    return true;
  }
  return false;
}

document.addEventListener("keydown", (event) => {
  handleEscapeKey(event);
});

/** Accessible arrow-key navigation for role=tablist segments. */
app.addEventListener("keydown", (event) => {
  if (handleEscapeKey(event)) return;

  const muscleHit = event.target?.closest?.(".muscle-hit");
  if (muscleHit && (event.key === "Enter" || event.key === " ")) {
    event.preventDefault();
    muscleHit.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    return;
  }

  const dayBtn = event.target?.closest?.(".date-cal-day");
  if (dayBtn && app.contains(dayBtn)) {
    const grid = dayBtn.closest(".date-cal-grid");
    const days = grid ? [...grid.querySelectorAll(".date-cal-day")] : [];
    const idx = days.indexOf(dayBtn);
    if (idx >= 0) {
      let next = -1;
      if (event.key === "ArrowLeft") next = idx - 1;
      else if (event.key === "ArrowRight") next = idx + 1;
      else if (event.key === "ArrowUp") next = idx - 7;
      else if (event.key === "ArrowDown") next = idx + 7;
      else if (event.key === "Home") next = idx - (idx % 7);
      else if (event.key === "End") next = idx - (idx % 7) + 6;
      if (next >= 0 && next < days.length) {
        event.preventDefault();
        days[next].focus();
        return;
      }
    }
  }

  if (event.key !== "ArrowLeft" && event.key !== "ArrowRight" && event.key !== "Home" && event.key !== "End") {
    return;
  }
  const tab = event.target?.closest?.('[role="tab"]');
  const tablist = tab?.closest?.('[role="tablist"]');
  if (!tab || !tablist || !app.contains(tablist)) return;
  const tabs = [...tablist.querySelectorAll('[role="tab"]')];
  if (tabs.length < 2) return;
  const idx = tabs.indexOf(tab);
  if (idx < 0) return;
  event.preventDefault();
  let next = idx;
  if (event.key === "ArrowRight") next = (idx + 1) % tabs.length;
  else if (event.key === "ArrowLeft") next = (idx - 1 + tabs.length) % tabs.length;
  else if (event.key === "Home") next = 0;
  else if (event.key === "End") next = tabs.length - 1;
  const target = tabs[next];
  target?.focus();
  target?.click();
});

/** Vanilla hover/focus preview for Today hybrid rows (no Radix). */
(function initHybridHoverPreview() {
  let openTimer = null;
  let closeTimer = null;
  let card = null;
  let activeRow = null;
  const OPEN_MS = 300;
  const CLOSE_MS = 160;

  function ensureCard() {
    if (card) return card;
    card = document.createElement("div");
    card.className = "hybrid-preview";
    card.setAttribute("role", "tooltip");
    card.hidden = true;
    document.body.appendChild(card);
    return card;
  }

  function escapeText(value) {
    return String(value || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function positionCard(row) {
    const el = ensureCard();
    const rect = row.getBoundingClientRect();
    const pad = 8;
    const width = Math.min(288, window.innerWidth - pad * 2);
    // Beside the row, never over it or the next row.
    let left = rect.right + 8;
    if (left + width > window.innerWidth - pad) left = rect.left - width - 8;
    let top = Math.max(pad, rect.top);
    if (left < pad) {
      left = Math.min(Math.max(pad, rect.left), window.innerWidth - width - pad);
      top = rect.bottom + 6;
    }
    el.style.width = `${width}px`;
    el.style.left = `${left}px`;
    el.style.top = `${top}px`;
    requestAnimationFrame(() => {
      const cr = el.getBoundingClientRect();
      if (cr.bottom > window.innerHeight - pad) {
        el.style.top = `${Math.max(pad, rect.top - cr.height - 6)}px`;
      }
    });
  }

  function renderCard(row) {
    const el = ensureCard();
    const label = row.dataset.previewLabel || row.querySelector(".hybrid-label")?.textContent || "Block";
    const time = row.dataset.previewTime || "";
    const tags = String(row.dataset.previewTags || "").trim();
    const soft = row.dataset.previewSoft === "1";
    const details = String(row.dataset.previewDetails || "").trim();
    const metaBits = [time, soft ? "Soft" : "Core"];
    if (tags && tags !== "[object Object]") metaBits.push(tags);
    el.innerHTML = `
      <p class="hybrid-preview-title">${escapeText(label)}</p>
      <p class="hybrid-preview-meta">${escapeText(metaBits.join(" · "))}</p>
      ${details ? `<p class="hybrid-preview-details">${escapeText(details)}</p>` : ""}
    `;
  }

  function openFor(row) {
    if (!row || row.disabled || row.getAttribute("aria-disabled") === "true") return;
    // Narrow screens: the row already shows label/time; a card would cover rows.
    if (window.innerWidth < 900) return;
    clearTimeout(closeTimer);
    closeTimer = null;
    if (activeRow && activeRow !== row) {
      activeRow.removeAttribute("aria-describedby");
    }
    activeRow = row;
    renderCard(row);
    const el = ensureCard();
    const id = `hybrid-preview-${row.dataset.blockId || "row"}`;
    el.id = id;
    row.setAttribute("aria-describedby", id);
    el.hidden = false;
    el.classList.remove("is-leaving");
    positionCard(row);
    requestAnimationFrame(() => el.classList.add("is-open"));
  }

  function scheduleOpen(row) {
    clearTimeout(openTimer);
    openTimer = setTimeout(() => openFor(row), OPEN_MS);
  }

  function hideCard() {
    const el = ensureCard();
    el.classList.remove("is-open");
    el.classList.add("is-leaving");
    if (activeRow) activeRow.removeAttribute("aria-describedby");
    setTimeout(() => {
      if (!el.classList.contains("is-open")) {
        el.hidden = true;
        el.classList.remove("is-leaving");
      }
    }, CLOSE_MS);
    activeRow = null;
  }

  function scheduleClose() {
    clearTimeout(openTimer);
    openTimer = null;
    clearTimeout(closeTimer);
    closeTimer = setTimeout(hideCard, CLOSE_MS);
  }

  function rowFromEvent(event) {
    const row = event.target?.closest?.(".hybrid-row");
    if (!row || !app.contains(row)) return null;
    return row;
  }

  app.addEventListener(
    "pointerover",
    (event) => {
      const row = rowFromEvent(event);
      if (!row) return;
      if (activeRow === row) {
        clearTimeout(closeTimer);
        return;
      }
      scheduleOpen(row);
    },
    true
  );

  app.addEventListener(
    "pointerout",
    (event) => {
      const row = rowFromEvent(event);
      if (!row) return;
      const related = event.relatedTarget;
      if (related && row.contains(related)) return;
      scheduleClose();
    },
    true
  );

  app.addEventListener(
    "focusin",
    (event) => {
      const row = rowFromEvent(event);
      if (!row) return;
      scheduleOpen(row);
    },
    true
  );

  app.addEventListener(
    "focusout",
    (event) => {
      const row = rowFromEvent(event);
      if (!row) return;
      const related = event.relatedTarget;
      if (related && row.contains(related)) return;
      scheduleClose();
    },
    true
  );

  window.addEventListener("scroll", () => {
    if (activeRow) positionCard(activeRow);
  }, true);
})();

app.addEventListener("mouseover", (event) => {
  if (event.target.closest?.(".app-toast")) toastController.pause("hover");
});

app.addEventListener("mouseout", (event) => {
  const toastEl = event.target.closest?.(".app-toast");
  if (toastEl && !toastEl.contains(event.relatedTarget)) toastController.resume("hover");
});

app.addEventListener("focusin", (event) => {
  if (event.target.closest?.(".app-toast")) toastController.pause("focus");
});

app.addEventListener("focusout", (event) => {
  const toastEl = event.target.closest?.(".app-toast");
  if (toastEl && !toastEl.contains(event.relatedTarget)) toastController.resume("focus");
});

window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  deferredInstallPrompt = event;
  canInstallPwa = true;
  if (!needsWelcome && state) {
    patchTodayNudge(app, state, ui, { canInstall: canInstallPwa });
  }
});

window.addEventListener("appinstalled", () => {
  deferredInstallPrompt = null;
  canInstallPwa = false;
  updateSettings({ installTipDismissed: true });
});

if ("serviceWorker" in navigator) {
  // A page first loaded under an old worker keeps running that stale bundle
  // even after the new worker activates. Reload once on takeover, but only
  // when a previous worker controlled this page (never on first install).
  const hadController = Boolean(navigator.serviceWorker.controller);
  let reloadingForUpdate = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (!hadController || reloadingForUpdate) return;
    reloadingForUpdate = true;
    window.location.reload();
  });
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register("./sw.js", { updateViaCache: "none" })
      .then((reg) => {
        reg.update().catch(() => {});
      })
      .catch((error) => {
        console.warn("SW registration failed", error);
      });
  });
}
