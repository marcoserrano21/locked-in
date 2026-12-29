/** Focus-gated surfaces: Train (fitness) and Hustle follow the onboarding focus
 *  unless the user explicitly enables them in Profile (modulesUnlocked). */
export function modulesForFocus(focus) {
  if (focus === "schedule") return { fitness: false, hustle: false };
  if (focus === "fitness") return { fitness: true, hustle: false };
  return { fitness: true, hustle: true }; // both / legacy unknown
}

export function surfaceModules(state) {
  if (state?.preset === "marco") return { fitness: true, hustle: true };
  const unlocked = state?.settings?.modulesUnlocked || {};
  const fromFocus = modulesForFocus(state?.settings?.welcomeFocus);
  return {
    fitness: typeof unlocked.fitness === "boolean" ? unlocked.fitness : fromFocus.fitness,
    hustle: typeof unlocked.hustle === "boolean" ? unlocked.hustle : fromFocus.hustle,
  };
}
