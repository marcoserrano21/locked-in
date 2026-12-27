export const UNDO_TOAST_MS = 12000;

/**
 * Undo toast timer with independent pause reasons ("hover", "focus").
 * Stays paused until every active pause reason is released.
 */
export function createUndoTimer({
  setTimeoutFn = (fn, ms) => setTimeout(fn, ms),
  clearTimeoutFn = (id) => clearTimeout(id),
  nowFn = () => Date.now(),
} = {}) {
  let remainingMs = 0;
  let deadline = 0;
  let timerId = null;
  let onExpire = null;
  const pauseReasons = new Set();

  function schedule() {
    if (!onExpire || timerId != null || pauseReasons.size > 0) return;
    deadline = nowFn() + remainingMs;
    timerId = setTimeoutFn(() => {
      const cb = onExpire;
      timerId = null;
      remainingMs = 0;
      deadline = 0;
      onExpire = null;
      pauseReasons.clear();
      if (typeof cb === "function") cb();
    }, remainingMs);
  }

  function clear() {
    if (timerId != null) {
      clearTimeoutFn(timerId);
      timerId = null;
    }
    remainingMs = 0;
    deadline = 0;
    onExpire = null;
    pauseReasons.clear();
  }

  function start(durationMs, callback) {
    clear();
    remainingMs = Math.max(1000, Number(durationMs) || UNDO_TOAST_MS);
    onExpire = typeof callback === "function" ? callback : null;
    schedule();
  }

  function pause(reason = "hover") {
    pauseReasons.add(reason);
    if (timerId != null) {
      clearTimeoutFn(timerId);
      timerId = null;
      remainingMs = Math.max(300, deadline - nowFn());
      deadline = 0;
    }
  }

  function resume(reason = "hover") {
    pauseReasons.delete(reason);
    if (pauseReasons.size === 0 && onExpire && timerId == null) {
      schedule();
    }
  }

  return {
    start,
    pause,
    resume,
    clear,
    isActive: () => Boolean(onExpire),
    isPaused: () => pauseReasons.size > 0,
    getRemainingMs: () => {
      if (!onExpire) return 0;
      if (timerId != null) return Math.max(0, deadline - nowFn());
      return remainingMs;
    },
  };
}
