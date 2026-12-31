import { escapeHtml } from "./dom.js";
import { normalizeMuscleGroup } from "../fitness.js";
import frontSvgRaw from "../assets/anatomy/front_muscles.svg?raw";
import backSvgRaw from "../assets/anatomy/back_muscles.svg?raw";

const SELECTED = "var(--build, #3ECF8E)";
const SELECTED_MID = "var(--muscle-selected-mid, #53b794)";
const SELECTED_LOW = "var(--muscle-selected-low, #689f99)";
const MUTED = "var(--muscle-muted, #8f9bb5)";
const OUTLINE = "var(--muscle-outline, #525e78)";
const STROKE = "var(--muscle-stroke, #141822)";

/** Crop each side so the full figure (head → feet) fills the stage cleanly. */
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

const FRONT_VIEW = new Set([
  "chest",
  "abs",
  "shoulders",
  "biceps",
  "quads",
  "adductors",
  "abductors",
  "neck",
  "forearms",
]);

/** Front interactive map: calves live on the back view only. */
const FRONT_INTERACTIVE_SKIP = new Set(["calves"]);

/** Paint order: later paths win hit-testing on overlaps. Abs before quads, calves before hamstrings so the limb wins. */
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

/** SVG-only aliases — do not fold into normalizeMuscleGroup. */
const SVG_GROUP_ALIASES = {
  lats: "back",
  "upper-back": "back",
  upper_back: "back",
  hip: "abs",
  hips: "abs",
  obliques: "abs",
};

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

function fillColor(selectedSet, key, multi, intensityMap) {
  if (!selectedSet.has(key)) return MUTED;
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

// Lobe centres in outer SVG coords (bbox quarters), large regions first so
// specific small regions win hit-testing on overlap.
const HIT_CENTRES = {
  front: [
    ["forearms", [[145, 302], [292, 302]]],
    ["quads", [[181, 391], [256, 391]]],
    ["abs", [[219, 290]]],
    ["chest", [[185, 172], [253, 172]]],
    ["biceps", [[167, 239], [271, 239]]],
    ["shoulders", [[173, 184], [266, 184]]],
    ["abductors", [[183, 355], [254, 355]]],
    ["adductors", [[194, 403], [242, 403]]],
    ["neck", [[218, 145]]],
  ],
  back: [
    ["forearms", [[563, 296], [718, 296]]],
    ["calves", [[594, 501], [687, 501]]],
    ["hamstrings", [[605, 443], [678, 443]]],
    ["back", [[609, 258], [673, 258]]],
    ["triceps", [[584, 209], [698, 209]]],
    ["glutes", [[607, 358], [675, 358]]],
    ["shoulders", [[592, 172], [690, 172]]],
    ["traps", [[641, 191]]],
    ["lower_back", [[641, 294]]],
    ["neck", [[639, 127]]],
  ],
};
const HIT_SIZE = 144;

function paintBodyMap(side, selectedSet, { interactive = false, multi = false, intensityMap = null, zoomGroup = "" } = {}) {
  const svg = getTemplate(side).cloneNode(true);
  const zoomVb = zoomGroup ? MUSCLE_ZOOM_VB[normalizeMuscleGroup(zoomGroup)] : "";
  svg.setAttribute("viewBox", zoomVb || (side === "back" ? BACK_VB : FRONT_VB));
  // Pick thumbs use meet so both sides show; full maps also prefer meet.
  svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
  svg.removeAttribute("width");
  svg.removeAttribute("height");

  if (side === "front") splitQuadHipBlobs(svg);
  if (side === "back") clipCalvesBelowKnee(svg);

  const g = svg.querySelector("g");
  if (g) {
    g.removeAttribute("fill");
    g.setAttribute("stroke", "none");
    const order = side === "back" ? BACK_PAINT_ORDER : FRONT_PAINT_ORDER;
    const paths = [...svg.querySelectorAll("path")];
    const rank = (path) => {
      const id = path.getAttribute("id") || "";
      const idx = order.indexOf(id);
      return idx < 0 ? 999 : idx;
    };
    paths.sort((a, b) => rank(a) - rank(b));
    for (const path of paths) g.appendChild(path);
  }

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
    path.setAttribute("stroke", STROKE);
    path.setAttribute("stroke-width", "6");
    path.setAttribute("stroke-linejoin", "round");
    path.setAttribute("fill", fillColor(selectedSet, group, multi, intensityMap));
    path.setAttribute("data-muscle-group", group);

    if (interactive && !skipInteractive) {
      // Visual only; the >=44px hit rects appended below are the targets.
      path.setAttribute("class", "muscle-region");
      path.removeAttribute("data-action");
      path.removeAttribute("data-group");
      path.removeAttribute("role");
      path.removeAttribute("tabindex");
      path.removeAttribute("aria-label");
      path.style.pointerEvents = "none";
    } else {
      path.removeAttribute("class");
      path.removeAttribute("data-action");
      path.removeAttribute("data-group");
      path.removeAttribute("role");
      path.removeAttribute("tabindex");
      path.removeAttribute("aria-label");
      if (skipInteractive) {
        path.style.pointerEvents = "none";
        path.setAttribute("fill", MUTED);
      }
    }
  }

  if (interactive) {
    const NS = "http://www.w3.org/2000/svg";
    for (const [group, centres] of HIT_CENTRES[side] || []) {
      if (side === "front" && FRONT_INTERACTIVE_SKIP.has(group)) continue;
      centres.forEach(([cx, cy], i) => {
        const hit = svg.ownerDocument.createElementNS(NS, "rect");
        hit.setAttribute("x", String(cx - HIT_SIZE / 2));
        hit.setAttribute("y", String(cy - HIT_SIZE / 2));
        hit.setAttribute("width", String(HIT_SIZE));
        hit.setAttribute("height", String(HIT_SIZE));
        hit.setAttribute("fill", "transparent");
        hit.setAttribute("class", "muscle-hit");
        hit.setAttribute("data-action", "toggle-muscle-group");
        hit.setAttribute("data-group", group);
        hit.setAttribute("data-pick-source", "map");
        hit.setAttribute("data-pick-lobe", String(i));
        hit.setAttribute("data-cx", String(cx));
        hit.setAttribute("data-cy", String(cy));
        hit.setAttribute("role", "button");
        hit.setAttribute("aria-pressed", String(selectedSet.has(group)));
        hit.setAttribute("aria-label", group.replace(/_/g, " "));
        // One tab stop per group; the second lobe is pointer-only.
        hit.setAttribute("tabindex", i === 0 ? "0" : "-1");
        if (i > 0) hit.setAttribute("aria-hidden", "true");
        svg.appendChild(hit);
      });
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

export function renderMuscleMap(muscleGroup = "", className = "", { zoom = false } = {}) {
  const g = normalizeMuscleGroup(muscleGroup);
  const selectedSet = asSelectedSet(g);
  const side = useBackView(g) ? "back" : "front";
  const svg = paintBodyMap(side, selectedSet, {
    interactive: false,
    multi: false,
    zoomGroup: zoom ? g : "",
  });
  if (!zoom) svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
  return serializeSvg(svg, escapeHtml(className));
}

/** Interactive front/back body map for workout builder. */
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

export function renderMuscleGridIcon(groupId = "", className = "h-full w-full") {
  return renderMuscleMap(groupId, className, { zoom: true });
}
