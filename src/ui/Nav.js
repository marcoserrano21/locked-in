import { escapeHtml, icon } from "./dom.js";
import { surfaceModules } from "../modules.js";

const TABS = [
  { id: "today", label: "Today", icon: "today" },
  { id: "freelance", label: "Hustle", icon: "freelance" },
  { id: "miles", label: "Miles", icon: "miles" },
  { id: "proof", label: "Proof", icon: "proof" },
  { id: "profile", label: "Profile", icon: "profile" },
];

export function visibleTabs(state) {
  const s = state?.settings || {};
  const isFull = s.appMode === "full";
  const isMarco = state?.preset === "marco";
  const moneyLabel = isMarco ? "Miles" : "Money";
  const surfaces = surfaceModules(state);
  return TABS.filter((t) => {
    if (t.id === "miles") return isFull;
    if (t.id === "freelance") return surfaces.fitness || surfaces.hustle;
    return t.id === "today" || t.id === "proof" || t.id === "profile";
  }).map((t) => {
    if (t.id === "miles") return { ...t, label: moneyLabel };
    if (t.id === "freelance") return { ...t, label: surfaces.fitness ? "Train" : "Hustle" };
    return t;
  });
}

export function tabLabelFor(tabId, state) {
  const isMarco = state?.preset === "marco";
  if (tabId === "freelance") return surfaceModules(state).fitness ? "Train" : "Hustle";
  if (tabId === "miles") return isMarco ? "Miles" : "Money";
  if (tabId === "proof") return "Proof";
  if (tabId === "profile") return "Profile";
  return "Today";
}

export function renderNav(activeTab, state) {
  const tabs = visibleTabs(state);
  const isSample = state?.preset === "marco";
  const displayName = String(state?.settings?.displayName || "").trim();
  return `
    <nav class="nav-shell" aria-label="Primary">
      <div class="nav-brand">
        <p class="display text-2xl leading-none">Locked-In</p>
        <p class="nav-brand-sub">${isSample ? "Sample track" : escapeHtml(displayName || "Local track")}</p>
      </div>
      <div class="nav-list flex gap-0.5">
        ${tabs
          .map((t) => {
            const isActive = activeTab === t.id;
            return `
          <button type="button" class="nav-item ${isActive ? "is-active" : ""}" data-action="set-tab" data-tab="${t.id}"${isActive ? ' aria-current="page"' : ""}>
            <span class="nav-icon">${icon(t.icon, "h-[18px] w-[18px]")}</span>
            <span class="nav-label">${t.label}</span>
          </button>`;
          })
          .join("")}
      </div>
    </nav>
  `;
}
