/** Product voice: short, direct, proof-over-vibes. No em dashes. */

export const copy = {
  today: {
    eyebrow: "Today",
    headline: (name) => (name ? `Stay locked in, ${name}` : "One block at a time."),
    editEyebrow: "Today · Edit",
    editTitle: "Edit the track",
    editSubtitle: (day, length) => `Day ${day} of ${length}. Change structure here. Check blocks in Track.`,
    softNote: "Optional blocks don't count toward streak.",
    nowSubtitle: "One block at a time. Core counts. Optional doesn't.",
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
    emptyWizard: "No blocks yet. Add them in Edit.",
    streakRisk: "Core blocks are still open today.",
    mondayFlow: "Weekly flow still open.",
    workoutBlock: "Workout block still open.",
    workoutLate: "Workout block still open.",
    moneySoft: (pct, isMiles = false) =>
      isMiles
        ? `At ${pct}% of your Miles limit.`
        : `At ${pct}% of your Money limit.`,
    reviewEarly: (_day, _length, n) => `${n} review answer${n === 1 ? "" : "s"} open in Proof.`,
    reviewLate: () => "Review is over half unanswered in Proof.",
  },
};
