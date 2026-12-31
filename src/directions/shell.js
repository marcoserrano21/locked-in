import * as dirA from "./a.js";
import * as dirB from "./b.js";
import * as dirC from "./c.js";
import { renderPrototypeSwitcher, renderUnknownRouteNotice } from "./shared.js";

const MODULES = {
  a: dirA,
  b: dirB,
  c: dirC,
};

export function getDirectionModule(dir) {
  return MODULES[dir] || null;
}

export function renderDirectionEntryShell(
  dir,
  { ui, state, storageAlertHtml = "", entryModal = "", toast = "", locationLike }
) {
  const mod = getDirectionModule(dir);
  if (!mod) return "";
  return `
    ${renderPrototypeSwitcher(dir, locationLike)}
    <div class="app-entry-frame dir-entry-frame dir-entry-${dir}">
      ${storageAlertHtml}
      ${mod.renderEntry(ui, state, locationLike)}
    </div>
    ${entryModal}
    <div class="toast-lane" data-region="toast-lane">${toast}</div>`;
}

export function renderDirectionBody(
  dir,
  tab,
  state,
  ui,
  { canInstall = false, unknownRouteHash = null, fallbackBody = "" } = {}
) {
  const mod = getDirectionModule(dir);
  const notice = renderUnknownRouteNotice(unknownRouteHash);
  if (!mod) return `${notice}${fallbackBody}`;
  if (tab === "today") {
    return `${notice}${mod.renderToday(state, ui, { canInstall })}`;
  }
  if (tab === "proof") {
    return `${notice}${mod.renderProof(state, ui)}`;
  }
  return `${notice}${fallbackBody}`;
}

export function renderDirectionCelebrate(dir, payload, state) {
  const mod = getDirectionModule(dir);
  if (!mod) return "";
  return mod.renderCelebrate(payload, state);
}

export function renderDirectionShell(
  dir,
  {
    state,
    ui,
    body = "",
    modal = "",
    celebrate = "",
    toast = "",
    storageAlertHtml = "",
    needsCommit = false,
    tabChanged = false,
    renderDesktopAside = () => "",
    locationLike,
  }
) {
  const mod = getDirectionModule(dir);
  if (!mod) return "";

  const navHtml = needsCommit ? "" : mod.renderNav(ui.tab, state);
  const railHtml =
    dir === "a" && !needsCommit
      ? `<aside class="desktop-rail dir-rail-a" data-region="desktop-rail" aria-label="Track context">${renderDesktopAside(state, ui, { hideSampleLabel: true })}</aside>`
      : "";

  return `
    ${renderPrototypeSwitcher(dir, locationLike)}
    <div class="app-shell dir-shell dir-shell-${dir}">
      ${navHtml}
      <main class="app-main dir-main dir-main-${dir}">
        <div class="screen-fade ${tabChanged ? "is-entering" : ""}" data-app-body>
          ${storageAlertHtml}
          ${body}
        </div>
      </main>
      ${railHtml}
    </div>
    ${modal}
    ${celebrate}
    <div class="toast-lane" data-region="toast-lane">${toast}</div>`;
}
