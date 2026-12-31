export function renderCommitModal(state) {
  const length = Number(state?.settings?.challengeLength || 30);
  const focus = state?.settings?.welcomeFocus || "both";
  const premium = Boolean(state?.settings?.premiumUnlocked);
  const name = String(state?.settings?.displayName || "").trim() || "you";
  const first = name.split(/\s+/)[0] || "you";
  const firstLabel = `${first[0].toUpperCase()}${first.slice(1)}`;
  const lockedLength = length === 90 && !premium ? 30 : length;

  let identity = `${firstLabel}, you're locking in as someone who ships the next block.`;
  if (focus === "fitness") {
    identity = `${firstLabel}, you're locking in as someone who trains on schedule.`;
  } else if (focus === "schedule") {
    identity = `${firstLabel}, you're locking in as someone who protects the next block.`;
  } else if (focus === "both") {
    identity = `${firstLabel}, you're locking in as someone who builds proof in schedule and training.`;
  }

  const bullets = [
    "One next block at a time.",
    "Core seals the day. Optional does not.",
    "Carried blocks never erase sealed days.",
  ];

  return `
    <div class="modal-backdrop modal-enter !items-center">
      <div class="modal-sheet sheet-enter" role="dialog" aria-modal="true" aria-label="Commitment" data-stop>
        <p class="eyebrow" style="color:var(--build)">Locked-In</p>
        <h1 class="display mt-2 text-5xl leading-none">One track. ${lockedLength} days.</h1>
        <p class="mt-3 text-sm" style="color:var(--mute)">${identity}</p>
        <p class="mt-2 text-sm" style="color:var(--mute)">
          Optional blocks never seal the day. Edit blocks anytime; sealed days stay. Add to home screen for one-tap check-ins.
        </p>
        <p class="mt-4 help-text">Length: <strong style="color:var(--text)">${lockedLength} days</strong> · change anytime in Profile</p>
        <ul class="mt-4 space-y-2 text-sm">
          ${bullets
            .map(
              (b, i) =>
                `<li class="flex gap-2"><span style="color:var(--build)">0${i + 1}</span> ${b}</li>`
            )
            .join("")}
        </ul>
        <button type="button" class="btn btn-primary mt-6 w-full" data-action="start-challenge">
          Lock in for ${lockedLength} days
        </button>
        <button type="button" class="btn mt-2 w-full" data-action="commit-back">Back</button>
      </div>
    </div>
  `;
}
