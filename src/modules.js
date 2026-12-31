/** Focus-gated surfaces: Train (fitness) follows onboarding focus unless the
 *  user explicitly enables it in Profile (modulesUnlocked). Hustle is gated off. */
export function modulesForFocus(focus) {
  if (focus === "schedule") return { fitness: false, hustle: false };
  if (focus === "fitness") return { fitness: true, hustle: false };
  return { fitness: true, hustle: false }; // both / legacy unknown
}

export function surfaceModules(state) {
  if (state?.preset === "marco") return { fitness: true, hustle: false };
  const unlocked = state?.settings?.modulesUnlocked || {};
  const fromFocus = modulesForFocus(state?.settings?.welcomeFocus);
  return {
    fitness: typeof unlocked.fitness === "boolean" ? unlocked.fitness : fromFocus.fitness,
    hustle: false,
  };
}
