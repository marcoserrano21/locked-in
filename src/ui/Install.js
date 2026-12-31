import { escapeHtml } from "./dom.js";

export function isStandaloneDisplay() {
  if (typeof window === "undefined") return true;
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    window.navigator.standalone === true
  );
}

export function isIosDevice() {
  if (typeof navigator === "undefined") return false;
  return /iphone|ipad|ipod/i.test(navigator.userAgent);
}

/**
 * Compact install tip for mobile. Hidden when already installed or dismissed.
 * @param {object} state
 * @param {{ canInstall?: boolean }} opts
 */
export function renderInstallTip(state, opts = {}) {
  const standalone = opts.standalone ?? isStandaloneDisplay();
  if (standalone) return "";
  if (state.settings?.installTipDismissed) return "";

  const canInstall = Boolean(opts.canInstall);
  const ios = isIosDevice();

  let body = "";
  if (canInstall) {
    body = `
      <p class="text-sm" style="color:var(--text-soft)">Add Locked-In to your home screen for one-tap check-ins.</p>
      <div class="mt-3 flex gap-2">
        <button type="button" class="btn btn-primary flex-1" data-action="install-pwa">Install</button>
        <button type="button" class="btn flex-1" data-action="dismiss-install">Don't remind me</button>
      </div>`;
  } else if (ios) {
    body = `
      <p class="text-sm" style="color:var(--text-soft)">iPhone: Share → Add to Home Screen.</p>
      <button type="button" class="btn mt-3 w-full" data-action="dismiss-install">Don't remind me</button>`;
  } else {
    body = `
      <p class="text-sm" style="color:var(--text-soft)">Browser menu → Add to home screen.</p>
      <button type="button" class="btn mt-3 w-full" data-action="dismiss-install">Don't remind me</button>`;
  }

  return `
    <aside class="panel-quiet install-tip" data-region="today-nudge" role="status" aria-label="Install tip">
      <p class="eyebrow mb-1">Home screen</p>
      ${body}
    </aside>
  `;
}

export function renderToast(toast) {
  if (!toast?.message) return "";
  if (toast.action) {
    return `
    <div class="app-toast app-toast-with-action" role="status" aria-live="polite">
      <span>${escapeHtml(toast.message)}</span>
      <button type="button" class="app-toast-action" data-action="${escapeHtml(toast.action)}">${escapeHtml(toast.actionLabel || "Undo")}</button>
    </div>`;
  }
  return `
    <div class="app-toast" role="status" aria-live="polite">${escapeHtml(toast.message)}</div>
  `;
}

export function renderStorageAlertBanner(alert) {
  if (!alert?.message) return "";
  const isCorrupt = alert.kind === "corrupt-store";
  return `
    <div class="banner banner-warn storage-alert-banner mx-4 mt-3 flex flex-wrap items-center gap-2" role="alert" data-region="storage-alert">
      <span class="text-xs font-semibold flex-1 min-w-0">${escapeHtml(alert.message)}</span>
      ${
        isCorrupt
          ? `<button type="button" class="btn !min-h-11 !px-3 !text-xs shrink-0" data-action="download-recovery">Download recovery</button>`
          : `<button type="button" class="btn btn-primary !min-h-11 !px-3 !text-xs shrink-0" data-action="export-backup">Download backup</button>`
      }
      <button type="button" class="btn !min-h-11 !px-3 !text-xs shrink-0" data-action="dismiss-storage-alert">Hide</button>
    </div>
  `;
}

export function renderConfirmModal(ui) {
  const cfg = ui?.confirmDialog;
  if (!cfg) return "";
  const confirmCls = cfg.danger ? "btn btn-danger flex-1" : "btn btn-primary flex-1";
  return `
    <div class="modal-backdrop modal-enter">
      <div class="modal-sheet sheet-enter" role="dialog" aria-modal="true" aria-labelledby="modal-title-confirm" data-stop>
        <div class="modal-head">
          <h2 id="modal-title-confirm" class="display text-3xl">${escapeHtml(cfg.title || "Confirm")}</h2>
        </div>
        <div class="modal-body modal-scroll-inner scroll-touch mt-2">
          <p class="text-sm" style="color:var(--text-soft)">${escapeHtml(cfg.message || "")}</p>
        </div>
        <div class="modal-footer">
          <div class="modal-footer-row">
            <button type="button" class="btn" data-action="close-modal">${escapeHtml(cfg.cancelLabel || "Cancel")}</button>
            <button type="button" class="${confirmCls}" data-action="confirm-dialog-accept">${escapeHtml(cfg.confirmLabel || "Confirm")}</button>
          </div>
        </div>
      </div>
    </div>
  `;
}

export function renderFlash(flash) {
  if (!flash?.message) return "";
  const kind = flash.type === "ok" ? "banner-ok" : "banner-warn";
  return `
    <div class="banner ${kind} flex items-start justify-between gap-2" role="alert">
      <span>${escapeHtml(flash.message)}</span>
      <button type="button" class="icon-btn" data-action="dismiss-flash" aria-label="Dismiss message">×</button>
    </div>
  `;
}
