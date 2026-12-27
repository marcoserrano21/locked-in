/** Product voice: short, direct, proof-over-vibes. No em dashes. */

export const copy = {
  today: {
    eyebrow: "Today",
    headline: (name) => (name ? `Stay locked in, ${name}` : "One block at a time."),
    editEyebrow: "Today · Edit",
    editTitle: "Edit the track",
    editSubtitle: (day, length) => `Day ${day} of ${length}. Change structure here. Check blocks in Track.`,
    softNote: "Soft targets don't count toward streak.",
    nowSubtitle: "One block at a time. Core counts. Soft doesn't.",
    sealedTitle: "All core blocks done.",
    noBlocks: "No blocks for this day.",
    emptyTrack: "Build your first blocks in Edit. One track. No clutter.",
    quickTour: "Quick tour",
  },
  welcome: {
    step1Title: "Lock in your track.",
    step1Subtitle: "Your schedule and logs stay on this device. No account needed.",
    step2Title: "What are you locking in?",
    step2Subtitle: "Pick your starting lane. You can use everything later.",
    step3Title: "Build days",
    step3Subtitle: "Pick build days and a starter template. Edit blocks anytime.",
    step4Title: "Simple or Full?",
    step4Subtitle: "Simple has 4 tabs: Today, Train, Proof, and Profile. Full adds Money (5 tabs).",
    step5Title: "Lock in.",
    step5Subtitle: "Pick your challenge length. Proof over vibes.",
  },
  fitness: {
    setupEyebrow: "Workout setup",
    setupTitle: "Build your training setup",
    setupSubtitle: "Level, gear, outcome, and why. Then we pick muscles.",
    prefsEyebrow: (step) => `Training prefs · ${step}/2`,
    outcomeTitle: "What's the outcome?",
    outcomeSubtitle: "Pick one. Shapes volume and intensity.",
    whyTitle: "Why you train",
    whySubtitle: "Pick up to 3. Greyed tiles unlock when you deselect.",
    equipmentMatch: (n) => `${n} exercises match your gear`,
    historyVolume: "Volume trend",
    historySessions: "Sessions / week",
    historyBalance: "Muscle balance",
    quickTour: "Quick tour",
  },
  proof: {
    lastWeekLabel: "Last week",
    shareLastWeek: "Share week proof",
  },
  challenge: {
    locked90: "90-day lock-in is a beta preview",
    customLabel: "Custom days (7-365)",
    customSave: "Set length",
  },
  coach: {
    emptyWizard: "No week template yet. Finish setup or open Edit and build the track.",
    streakRisk: "Core still open. Midnight doesn't care about your mood.",
    mondayFlow: "Monday money block. Weekly Flow is still open.",
    workoutBlock: "Workout block's still open. Log it while it's fresh.",
    workoutLate: "Workout block still open and it's late. Log before midnight.",
    moneySoft: (pct, isMiles = false) =>
      isMiles
        ? `Miles at ${pct}% of soft stop. Respect the bridge.`
        : `Money target at ${pct}% of soft stop. Respect your limit.`,
    reviewEarly: (day, length, n) => `Day ${day} of ${length}. ${n} review answer${n === 1 ? "" : "s"} still open. Early beats surprise.`,
    reviewLate: (day, length) => `Day ${day} of ${length}. Over half of your review is unanswered. Finish strong.`,
  },
};
