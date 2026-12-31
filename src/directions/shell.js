import * as dirC from "./c.js";
import { renderUnknownRouteNotice } from "./shared.js";

/**
 * Daylight Camp (Direction C) is the sole rendered direction.
 * a.js, b.js, and renderPrototypeSwitcher are kept on disk untouched and gated unused.
 */
export function getDirectionModule(_dir) {
  return dirC;
}

export function renderDirectionEntryShell(
  _dir,
  { ui, state, storageAlertHtml = "", entryModal = "", toast = "", locationLike }
) {
  return `
    <div class="app-entry-frame dir-entry-frame dir-entry-c">
      ${storageAlertHtml}
      ${dirC.renderEntry(ui, state, locationLike)}
    </div>
    ${entryModal}
    <div class="toast-lane" data-region="toast-lane">${toast}</div>`;
}

export function renderDirectionBody(
  _dir,
  tab,
  state,
  ui,
  { canInstall = false, unknownRouteHash = null, fallbackBody = "" } = {}
) {
  const notice = renderUnknownRouteNotice(unknownRouteHash);
  if (tab === "today") {
    return `${notice}${dirC.renderToday(state, ui, { canInstall })}`;
  }
  if (tab === "proof") {
    return `${notice}${dirC.renderProof(state, ui)}`;
  }
  return `${notice}${fallbackBody}`;
}

export function renderDirectionCelebrate(_dir, payload, state) {
  return dirC.renderCelebrate(payload, state);
}

export function renderDirectionShell(
  _dir,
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
  }
) {
  const navHtml = needsCommit ? "" : dirC.renderNav(ui.tab, state);
  const railHtml = needsCommit
    ? ""
    : `<aside class="desktop-rail dir-rail-c" data-region="desktop-rail" aria-label="Track context">${dirC.renderDaylightRail(state, ui)}</aside>`;

  return `
    <div class="app-shell dir-shell dir-shell-c">
      ${navHtml}
      <div class="dir-c-shell-body">
        <main class="app-main dir-main dir-main-c">
          <div class="screen-fade ${tabChanged ? "is-entering" : ""}" data-app-body>
            ${storageAlertHtml}
            ${body}
          </div>
        </main>
        ${railHtml}
      </div>
    </div>
    ${modal}
    ${celebrate}
    <div class="toast-lane" data-region="toast-lane">${toast}</div>`;
}
