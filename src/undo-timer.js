export const UNDO_TOAST_MS = 15000;
export const PLAIN_TOAST_MS = 2400;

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
    if (!onExpire) return;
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

/**
 * Toast controller that ensures plain toasts never cancel or replace an active undo toast.
 * Plain toasts arriving during an active undo window are queued and shown after expiry.
 */
export function createToastController({
  setToast,
  setTimeoutFn = (fn, ms) => setTimeout(fn, ms),
  clearTimeoutFn = (id) => clearTimeout(id),
  nowFn = () => Date.now(),
  undoMs = UNDO_TOAST_MS,
  plainMs = PLAIN_TOAST_MS,
} = {}) {
  const undoTimer = createUndoTimer({ setTimeoutFn, clearTimeoutFn, nowFn });
  let plainTimerId = null;
  let queuedPlainMessage = null;
  let onUndoExpireCb = null;

  function clearPlainTimer() {
    if (plainTimerId != null) {
      clearTimeoutFn(plainTimerId);
      plainTimerId = null;
    }
  }

  function showPlainNow(message) {
    clearPlainTimer();
    setToast?.({ message });
    plainTimerId = setTimeoutFn(() => {
      plainTimerId = null;
      setToast?.(null);
    }, plainMs);
  }

  function showToast(message) {
    if (undoTimer.isActive()) {
      queuedPlainMessage = message;
      return false;
    }
    showPlainNow(message);
    return true;
  }

  function offerUndo({
    message,
    action = "app-undo",
    actionLabel = "Undo",
    onExpire = null,
    durationMs = undoMs,
  } = {}) {
    clearPlainTimer();
    queuedPlainMessage = null;
    undoTimer.clear();
    onUndoExpireCb = typeof onExpire === "function" ? onExpire : null;
    setToast?.({ message, action, actionLabel });
    undoTimer.start(durationMs, () => {
      const expireCb = onUndoExpireCb;
      onUndoExpireCb = null;
      if (typeof expireCb === "function") expireCb();
      if (queuedPlainMessage != null) {
        const nextMsg = queuedPlainMessage;
        queuedPlainMessage = null;
        showPlainNow(nextMsg);
      } else {
        setToast?.(null);
      }
    });
  }

  function completeUndo(confirmationMessage = null) {
    clearPlainTimer();
    queuedPlainMessage = null;
    onUndoExpireCb = null;
    undoTimer.clear();
    if (confirmationMessage != null) {
      showPlainNow(confirmationMessage);
    } else {
      setToast?.(null);
    }
  }

  function clear() {
    clearPlainTimer();
    queuedPlainMessage = null;
    onUndoExpireCb = null;
    undoTimer.clear();
    setToast?.(null);
  }

  return {
    showToast,
    offerUndo,
    completeUndo,
    pause: (reason = "hover") => undoTimer.pause(reason),
    resume: (reason = "hover") => undoTimer.resume(reason),
    clear,
    isUndoActive: () => undoTimer.isActive(),
    isPaused: () => undoTimer.isPaused(),
    getRemainingMs: () => undoTimer.getRemainingMs(),
    getQueuedMessage: () => queuedPlainMessage,
  };
}
