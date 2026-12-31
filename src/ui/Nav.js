import { escapeHtml, icon } from "./dom.js";
import { surfaceModules } from "../modules.js";

const TABS = [
  { id: "today", label: "Today", icon: "today" },
  { id: "freelance", label: "Train", icon: "freelance" },
  { id: "proof", label: "Proof", icon: "proof" },
  { id: "profile", label: "Profile", icon: "profile" },
];

export function visibleTabs(state) {
  const surfaces = surfaceModules(state);
  return TABS.filter((t) => {
    if (t.id === "freelance") return surfaces.fitness;
    return t.id === "today" || t.id === "proof" || t.id === "profile";
  }).map((t) => {
    if (t.id === "freelance") return { ...t, label: "Train" };
    return t;
  });
}

export function tabLabelFor(tabId, _state) {
  if (tabId === "freelance") return "Train";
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
