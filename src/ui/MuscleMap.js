import { escapeHtml } from "./dom.js";
import { muscleLabel, normalizeMuscleGroup } from "../fitness.js";
import frontSvgRaw from "../assets/anatomy/front_muscles.svg?raw";
import backSvgRaw from "../assets/anatomy/back_muscles.svg?raw";

const SELECTED = "var(--build, #164232)";
const SELECTED_MID = "var(--muscle-selected-mid, #53b794)";
const SELECTED_LOW = "var(--muscle-selected-low, #689f99)";
const MUTED = "var(--muscle-muted, #8f9bb5)";
const PREVIEW_NEUTRAL = "var(--muscle-preview, #687870)";
const OUTLINE = "var(--muscle-outline, #525e78)";
const STROKE = "var(--muscle-stroke, #141822)";

/** Crop each side so the full figure (head -> feet) fills the stage cleanly. */
const FRONT_VB = "20 32 396 680";
const BACK_VB = "442 32 396 680";

/** Zoom crop boxes (wider / re-centered so thumbs are not right-biased). */
const MUSCLE_ZOOM_VB = {
  chest: "110 150 220 175",
  abs: "118 230 224 210",
  shoulders: "60 120 340 170",
  biceps: "40 185 380 195",
  quads: "110 340 240 250",
  adductors: "118 355 224 205",
  abductors: "88 325 284 210",
  neck: "159 55 150 115",
  forearms: "18 235 424 230",
  calves: "500 385 280 245",
  back: "506 135 260 280",
  traps: "505 35 250 175",
  triceps: "453 165 330 220",
  hamstrings: "515 360 230 230",
  glutes: "530 300 200 155",
  lower_back: "535 240 200 165",
};

/** Top-to-bottom flanking label layout per view (5 left / 4 right front, 5 left / 5 right back). */
export const FRONT_MAP_GROUPS = {
  left: ["neck", "chest", "biceps", "abs", "adductors"],
  right: ["shoulders", "forearms", "abductors", "quads"],
};

export const BACK_MAP_GROUPS = {
  left: ["neck", "traps", "back", "glutes", "calves"],
  right: ["shoulders", "triceps", "forearms", "lower_back", "hamstrings"],
};

export const FRONT_GROUP_IDS = [...FRONT_MAP_GROUPS.left, ...FRONT_MAP_GROUPS.right];
export const BACK_GROUP_IDS = [...BACK_MAP_GROUPS.left, ...BACK_MAP_GROUPS.right];

const FRONT_VIEW = new Set(FRONT_GROUP_IDS);

/** Front interactive map: calves live on the back view only. */
const FRONT_INTERACTIVE_SKIP = new Set(["calves"]);

/** Paint order: later paths win exact fill hit-testing on overlaps. Abs before quads, calves before hamstrings so the limb wins. */
const FRONT_PAINT_ORDER = [
  "body-outline",
  "chest",
  "neck",
  "shoulders",
  "biceps",
  "forearms",
  "abs",
  "abs-hip",
  "quads",
  "abductors",
  "adductors",
  "calves",
];
const BACK_PAINT_ORDER = [
  "body-outline",
  "neck",
  "traps",
  "shoulders",
  "triceps",
  "back",
  "forearms",
  "lower_back",
  "glutes",
  "calves",
  "hamstrings",
];

/** Dilated stroke hit paint order: large regions first so narrow/small muscles win boundary ties. */
const FRONT_DILATED_ORDER = [
  "quads",
  "abs",
  "abs-hip",
  "chest",
  "biceps",
  "forearms",
  "shoulders",
  "abductors",
  "adductors",
  "neck",
];
const BACK_DILATED_ORDER = [
  "back",
  "glutes",
  "hamstrings",
  "calves",
  "triceps",
  "forearms",
  "traps",
  "shoulders",
  "lower_back",
  "neck",
];

/** SVG-only aliases — do not fold into normalizeMuscleGroup. */
const SVG_GROUP_ALIASES = {
  lats: "back",
  "upper-back": "back",
  upper_back: "back",
  hip: "abs",
  hips: "abs",
  obliques: "abs",
};

/** 120 in inner path coordinates (scaled 0.1) = 12 viewBox units total stroke width (~6 units outward dilation). */
const DILATED_STROKE_WIDTH = "120";

function asSelectedSet(selected) {
  if (Array.isArray(selected)) return new Set(selected.map(normalizeMuscleGroup));
  if (selected && typeof selected === "object" && selected.has) return selected;
  const g = normalizeMuscleGroup(selected || "");
  return g && g !== "all" ? new Set([g]) : new Set();
}

function resolveSvgGroup(raw) {
  const key = String(raw || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "_");
  if (!key || key === "head") return null;
  const aliased = SVG_GROUP_ALIASES[key] || SVG_GROUP_ALIASES[key.replace(/_/g, "-")] || key;
  return normalizeMuscleGroup(aliased);
}

function fillColor(selectedSet, key, multi, intensityMap, previewNeutral = false) {
  if (!selectedSet.has(key)) return MUTED;
  if (previewNeutral) return PREVIEW_NEUTRAL;
  if (!multi) return SELECTED;
  const rank = intensityMap?.get?.(key);
  if (rank === "low") return SELECTED_LOW;
  if (rank === "mid") return SELECTED_MID;
  return SELECTED;
}

function useBackView(group) {
  const g = normalizeMuscleGroup(group);
  return g && !FRONT_VIEW.has(g);
}

function parseSvgRoot(raw) {
  const doc = new DOMParser().parseFromString(raw, "image/svg+xml");
  const root = doc.documentElement;
  if (!root || root.nodeName.toLowerCase() !== "svg") {
    throw new Error("MuscleMap: failed to parse anatomy SVG");
  }
  return root;
}

let frontTemplate = null;
let backTemplate = null;

function getTemplate(side) {
  if (side === "back") {
    if (!backTemplate) backTemplate = parseSvgRoot(backSvgRaw);
    return backTemplate;
  }
  if (!frontTemplate) frontTemplate = parseSvgRoot(frontSvgRaw);
  return frontTemplate;
}

/** Hip-crease lobes on the quads compound path sit under the last abs row. */
function splitQuadHipBlobs(svg) {
  const quads = svg.querySelector("#quads");
  if (!quads) return;
  const d = quads.getAttribute("d") || "";
  const parts = d.match(/M[\s\S]*?Z/gi);
  if (!parts || parts.length < 3) return;
  quads.setAttribute("d", parts.slice(2).join(" "));
  const hip = quads.cloneNode(true);
  hip.setAttribute("id", "abs-hip");
  hip.setAttribute("d", parts.slice(0, 2).join(" "));
  hip.setAttribute("data-muscle-group", "abs");
  quads.parentNode.insertBefore(hip, quads);
}

let calvesClipSeq = 0;

/** Upper calves lobes cross the knee into hamstrings. Keep the lower-leg only. */
function clipCalvesBelowKnee(svg) {
  const calves = svg.querySelector("#calves");
  if (!calves) return;
  const g = calves.parentNode;
  if (!g) return;
  const NS = "http://www.w3.org/2000/svg";
  const id = `calves-below-knee-${++calvesClipSeq}`;
  const clip = svg.ownerDocument.createElementNS(NS, "clipPath");
  clip.setAttribute("id", id);
  clip.setAttribute("clipPathUnits", "userSpaceOnUse");
  const rect = svg.ownerDocument.createElementNS(NS, "rect");
  rect.setAttribute("x", "5400");
  rect.setAttribute("y", "1480");
  rect.setAttribute("width", "2100");
  rect.setAttribute("height", "1200");
  clip.appendChild(rect);
  g.insertBefore(clip, calves);
  calves.setAttribute("clip-path", `url(#${id})`);
}

function paintBodyMap(
  side,
  selectedSet,
  { interactive = false, multi = false, intensityMap = null, zoomGroup = "", selected = true } = {}
) {
  const svg = getTemplate(side).cloneNode(true);
  const zoomVb = zoomGroup ? MUSCLE_ZOOM_VB[normalizeMuscleGroup(zoomGroup)] : "";
  svg.setAttribute("viewBox", zoomVb || (side === "back" ? BACK_VB : FRONT_VB));
  svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
  svg.removeAttribute("width");
  svg.removeAttribute("height");

  if (side === "front") splitQuadHipBlobs(svg);
  if (side === "back") clipCalvesBelowKnee(svg);

  const g = svg.querySelector("g");
  const order = side === "back" ? BACK_PAINT_ORDER : FRONT_PAINT_ORDER;
  if (g) {
    g.removeAttribute("fill");
    g.setAttribute("stroke", "none");
    const paths = [...svg.querySelectorAll("path")];
    const rank = (path) => {
      const id = path.getAttribute("id") || "";
      const idx = order.indexOf(id);
      return idx < 0 ? 999 : idx;
    };
    paths.sort((a, b) => rank(a) - rank(b));
    for (const path of paths) g.appendChild(path);
  }

  const interactivePaths = [];

  for (const path of svg.querySelectorAll("path")) {
    const rawGroup = path.getAttribute("data-muscle-group") || "";
    const id = path.getAttribute("id") || "";
    const isOutline = id === "body-outline" || !rawGroup;
    const group = isOutline ? null : resolveSvgGroup(rawGroup);

    if (!group) {
      path.setAttribute("fill", OUTLINE);
      path.setAttribute("stroke", "none");
      path.removeAttribute("stroke-width");
      path.removeAttribute("data-muscle-group");
      path.removeAttribute("class");
      path.removeAttribute("data-action");
      path.removeAttribute("data-group");
      path.removeAttribute("role");
      path.removeAttribute("tabindex");
      path.removeAttribute("aria-label");
      path.style.pointerEvents = "none";
      continue;
    }

    const skipInteractive = interactive && side === "front" && FRONT_INTERACTIVE_SKIP.has(group);
    const previewNeutral = Boolean(zoomGroup) && !selected;
    path.setAttribute("stroke", STROKE);
    path.setAttribute("stroke-width", "6");
    path.setAttribute("stroke-linejoin", "round");
    path.setAttribute("fill", fillColor(selectedSet, group, multi, intensityMap, previewNeutral));
    path.setAttribute("data-muscle-group", group);
    path.removeAttribute("data-action");
    path.removeAttribute("data-group");
    path.removeAttribute("role");
    path.removeAttribute("tabindex");
    path.removeAttribute("aria-label");

    if (interactive && !skipInteractive) {
      path.setAttribute("class", "muscle-region");
      path.style.pointerEvents = "none";
      interactivePaths.push({ path, id, group });
    } else {
      path.removeAttribute("class");
      if (skipInteractive) {
        path.style.pointerEvents = "none";
        path.setAttribute("fill", MUTED);
      }
    }
  }

  if (interactive && g) {
    const dilatedOrder = side === "back" ? BACK_DILATED_ORDER : FRONT_DILATED_ORDER;
    const byId = new Map(interactivePaths.map((entry) => [entry.id, entry]));

    // Layer A: dilated transparent stroke hit paths inside the same <g> so
    // they inherit the exact anatomy transform and clip-path.
    for (const id of dilatedOrder) {
      const entry = byId.get(id);
      if (!entry) continue;
      const dilated = entry.path.cloneNode(false);
      dilated.removeAttribute("id");
      dilated.removeAttribute("data-muscle-group");
      dilated.setAttribute("class", "muscle-hit muscle-hit-dilated");
      dilated.setAttribute("fill", "none");
      dilated.setAttribute("stroke", "transparent");
      dilated.setAttribute("stroke-width", DILATED_STROKE_WIDTH);
      dilated.setAttribute("stroke-linejoin", "round");
      dilated.setAttribute("stroke-linecap", "round");
      dilated.setAttribute("pointer-events", "stroke");
      dilated.setAttribute("data-action", "toggle-muscle-group");
      dilated.setAttribute("data-group", entry.group);
      dilated.setAttribute("data-pick-source", "map");
      dilated.setAttribute("aria-hidden", "true");
      dilated.setAttribute("tabindex", "-1");
      dilated.style.pointerEvents = "stroke";
      g.appendChild(dilated);
    }

    // Layer B: exact anatomical fill hit paths on top in visual paint order.
    // One tabbable button per group (secondary abs-hip is pointer-only).
    const seenTabGroup = new Set();
    for (const entry of interactivePaths) {
      const exact = entry.path.cloneNode(false);
      exact.removeAttribute("id");
      exact.removeAttribute("data-muscle-group");
      exact.setAttribute("class", "muscle-hit muscle-hit-exact");
      exact.setAttribute("fill", "transparent");
      exact.setAttribute("stroke", "none");
      exact.removeAttribute("stroke-width");
      exact.setAttribute("pointer-events", "fill");
      exact.setAttribute("data-action", "toggle-muscle-group");
      exact.setAttribute("data-group", entry.group);
      exact.setAttribute("data-pick-source", "map");
      exact.style.pointerEvents = "fill";

      const isPrimary = entry.id !== "abs-hip" && !seenTabGroup.has(entry.group);
      if (isPrimary) {
        seenTabGroup.add(entry.group);
        exact.setAttribute("role", "button");
        exact.setAttribute("aria-pressed", String(selectedSet.has(entry.group)));
        exact.setAttribute("aria-label", muscleLabel(entry.group));
        exact.setAttribute("tabindex", "0");
      } else {
        exact.setAttribute("aria-hidden", "true");
        exact.setAttribute("tabindex", "-1");
      }
      g.appendChild(exact);
    }
  }

  return svg;
}

function serializeSvg(svg, className, { ariaHidden = true, ariaLabel = "" } = {}) {
  const classes = ["muscle-map", className].filter(Boolean).join(" ");
  svg.setAttribute("class", classes);
  svg.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  if (ariaHidden) {
    svg.setAttribute("aria-hidden", "true");
    svg.removeAttribute("role");
    svg.removeAttribute("aria-label");
  } else {
    svg.removeAttribute("aria-hidden");
    svg.setAttribute("role", "img");
    if (ariaLabel) svg.setAttribute("aria-label", ariaLabel);
  }
  return svg.outerHTML;
}

export function renderMuscleMap(muscleGroup = "", className = "", { zoom = false, selected = true } = {}) {
  const g = normalizeMuscleGroup(muscleGroup);
  const selectedSet = asSelectedSet(g);
  const side = useBackView(g) ? "back" : "front";
  const svg = paintBodyMap(side, selectedSet, {
    interactive: false,
    multi: false,
    zoomGroup: zoom ? g : "",
    selected,
  });
  if (!zoom) svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
  return serializeSvg(svg, escapeHtml(className));
}

/** Interactive front/back body map for workout builder (dilated anatomical path hits). */
export function renderInteractiveBodyMap(selected = [], side = "front") {
  const selectedSet = asSelectedSet(selected);
  const isBack = side === "back";
  const svg = paintBodyMap(isBack ? "back" : "front", selectedSet, {
    interactive: true,
    multi: true,
  });
  return serializeSvg(svg, "muscle-map-interactive", {
    ariaHidden: false,
    ariaLabel: isBack ? "Back body muscle map" : "Front body muscle map",
  });
}

/** Multi-highlight body map (non-interactive) for analytics. */
export function renderHighlightBodyMap(selected = [], side = "front", className = "", volumeByMuscle = null) {
  const selectedSet = asSelectedSet(selected);
  let intensityMap = null;
  if (volumeByMuscle && typeof volumeByMuscle === "object") {
    const entries = Object.entries(volumeByMuscle);
    const max = Math.max(1, ...entries.map(([, n]) => Number(n) || 0));
    intensityMap = new Map();
    for (const [id, n] of entries) {
      const ratio = (Number(n) || 0) / max;
      const rank = ratio >= 0.66 ? "high" : ratio >= 0.33 ? "mid" : "low";
      intensityMap.set(normalizeMuscleGroup(id), rank);
    }
  }
  const isBack = side === "back";
  const svg = paintBodyMap(isBack ? "back" : "front", selectedSet, {
    interactive: false,
    multi: true,
    intensityMap,
  });
  return serializeSvg(svg, escapeHtml(className));
}

export function renderMuscleThumb(muscleGroup = "", size = "") {
  const cls = size === "lg" ? "muscle-thumb muscle-thumb-lg" : "muscle-thumb";
  return `<div class="${cls}">${renderMuscleMap(muscleGroup, "h-full w-full", { zoom: true })}</div>`;
}

export function renderMuscleGridIcon(groupId = "", className = "h-full w-full", { selected = true } = {}) {
  return renderMuscleMap(groupId, className, { zoom: true, selected });
}
