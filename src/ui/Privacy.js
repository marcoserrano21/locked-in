import { icon } from "./dom.js";

export function renderPrivacyContent() {
  return `
    <div class="privacy-list space-y-3">
      <div class="privacy-item">
        <p class="eyebrow mb-1">Stored on this device</p>
        <p class="text-sm" style="color:var(--text-soft)">Your schedule blocks, check-ins, workouts, streaks, money or hours logs, review answers, and preferences are stored in this browser on this device. Shared guest links stay separate from your main data. Nothing is synced to a cloud database.</p>
      </div>
      <div class="privacy-item">
        <p class="eyebrow mb-1">Analytics</p>
        <p class="text-sm" style="color:var(--text-soft)">Vercel Web Analytics counts page views in aggregate. Your personal blocks, workouts, logs, and notes are not sent. No ad trackers.</p>
      </div>
      <div class="privacy-item">
        <p class="eyebrow mb-1">No account</p>
        <p class="text-sm" style="color:var(--text-soft)">No sign-up, login, or cloud account. Clearing browser data or losing this device removes your saved data unless you download a backup.</p>
      </div>
      <div class="privacy-item">
        <p class="eyebrow mb-1">Your controls</p>
        <ul class="space-y-1.5 text-sm" style="color:var(--text-soft)">
          <li><strong>Profile -&gt; Data:</strong> Export JSON backup, Import JSON backup, Reset templates.</li>
          <li><strong>Profile -&gt; Danger:</strong> Restart from onboarding, Reset app (clears all saved data on this device).</li>
          <li><strong>Profile -&gt; Tracks:</strong> Switch or remove profiles on this device.</li>
        </ul>
      </div>
      <div class="privacy-item">
        <p class="eyebrow mb-1">Example data</p>
        <p class="text-sm" style="color:var(--text-soft)">Choosing the example day loads built-in example data on this device. It is labeled as example data, and your own track stays separate.</p>
      </div>
    </div>
  `;
}

export function renderPrivacyModal({ fromEntry = false } = {}) {
  return `
    <div class="modal-backdrop privacy-modal-backdrop modal-enter">
      <div class="modal-sheet modal-scroll-body privacy-modal sheet-enter" role="dialog" aria-modal="true" aria-labelledby="modal-title-privacy" data-stop>
        <div class="modal-head">
          <h2 id="modal-title-privacy" class="display text-3xl">Privacy and local data</h2>
        </div>
        <div class="modal-scroll-inner scroll-touch modal-body mt-4">
          ${renderPrivacyContent()}
        </div>
        <div class="modal-footer">
          <button type="button" class="btn w-full gap-1.5" data-action="close-modal">
            ${fromEntry ? `${icon("left", "h-4 w-4")} Back` : "Close"}
          </button>
        </div>
      </div>
    </div>
  `;
}
