import { test } from "node:test";
import assert from "node:assert/strict";
import {
  APPARATUS_NAME_RE,
  EQUIPMENT_OPTIONS,
  defaultFitnessSettings,
  exerciseMatchesEquipment,
  filterExercises,
  effectiveRestSeconds,
  restSecondsForGoal,
  warmupMovesForSession,
  PPL_PRESETS,
  UL_PRESETS,
  CALISTHENICS_PRESETS,
} from "../src/fitness.js";
import { generateWorkoutPlan, levelVolumeHint } from "../src/fitness-plan.js";
import { defaultProfileData } from "../src/store.js";
import { renderFitnessPrefsModal } from "../src/ui/fitness/FitnessPrefsModal.js";

const FORBIDDEN_FOR_BW = [
  "barbell",
  "dumbbell",
  "cable",
  "machine",
  "kettlebell",
  "smith",
  "bench",
  "band",
  "rings",
  "parallettes",
  "pullup_bar",
  "ab_wheel",
  "jump_rope",
  "battle_rope",
];

const APPARATUS_EXERCISES = [
  "Bench Dip",
  "Decline Sit-Up",
  "Pull-Up",
  "Chin-Up",
  "Archer Pull-Up",
  "Inverted Row",
  "Dip",
  "Hanging Leg Raise",
  "Ab Wheel Rollout",
  "Banded Monster Walk",
  "Jump Rope",
  "Copenhagen Plank",
  "Nordic Curl",
];

test("bodyweight-only mode strictly excludes non-bodyweight and apparatus exercises", () => {
  assert.equal(exerciseMatchesEquipment({ equipment: ["bodyweight"] }, ["bodyweight"]), true);
  assert.equal(exerciseMatchesEquipment({ name: "Bench Dip", equipment: ["bodyweight"] }, ["bodyweight"]), false);
  assert.equal(exerciseMatchesEquipment({ name: "Chair Dip", equipment: ["bodyweight"] }, ["bodyweight"]), false);
  assert.equal(exerciseMatchesEquipment({ equipment: ["dumbbell", "bodyweight"] }, ["bodyweight"]), false);
  assert.equal(exerciseMatchesEquipment({ equipment: ["bodyweight", "bench"] }, ["bodyweight"]), false);
  assert.equal(exerciseMatchesEquipment({ equipment: ["bodyweight", "rings"] }, ["bodyweight"]), false);
  assert.equal(exerciseMatchesEquipment({ equipment: ["machine", "bodyweight"] }, ["bodyweight"]), false);
  assert.equal(exerciseMatchesEquipment({ equipment: ["barbell", "bench"] }, ["bench"]), false);

  const filtered = filterExercises("", "all", { equipment: ["bodyweight"] });
  assert.ok(filtered.length > 20, "expected pure bodyweight catalog");
  const bwNames = new Set(filtered.map((ex) => ex.name));
  for (const name of APPARATUS_EXERCISES) {
    assert.equal(bwNames.has(name), false, `${name} must not appear in bodyweight-only catalog`);
  }
  for (const ex of filtered) {
    assert.equal(
      APPARATUS_NAME_RE.test(ex.name),
      false,
      `${ex.name} matches apparatus name pattern in bodyweight-only filter`
    );
    for (const bad of FORBIDDEN_FOR_BW) {
      assert.equal(
        (ex.equipment || []).includes(bad),
        false,
        `${ex.name} should not include ${bad} in bodyweight-only filter`
      );
    }
  }
});

test("apparatus equipment filters include matching moves and defaults keep full gym", () => {
  const byGear = (eq) => new Set(filterExercises("", "all", { equipment: eq }).map((e) => e.name));

  // pullup_bar selected alone and with bodyweight
  for (const eq of [["pullup_bar"], ["bodyweight", "pullup_bar"]]) {
    const names = byGear(eq);
    for (const move of ["Pull-Up", "Chin-Up", "Archer Pull-Up", "Inverted Row", "Hanging Leg Raise"]) {
      assert.equal(names.has(move), true, `${move} should match [${eq}]`);
    }
    assert.equal(names.has("Banded Monster Walk"), false, `Banded Monster Walk should not match [${eq}]`);
    assert.equal(names.has("Copenhagen Plank"), false, `Copenhagen Plank should not match [${eq}]`);
  }

  // band selected
  for (const eq of [["band"], ["bodyweight", "band"]]) {
    assert.equal(byGear(eq).has("Banded Monster Walk"), true, `Banded Monster Walk should match [${eq}]`);
  }

  // bench selected
  for (const eq of [["bench"], ["bodyweight", "bench"]]) {
    const names = byGear(eq);
    assert.equal(names.has("Bench Dip"), true, `Bench Dip should match [${eq}]`);
    assert.equal(names.has("Copenhagen Plank"), true, `Copenhagen Plank should match [${eq}]`);
    assert.equal(names.has("Nordic Curl"), true, `Nordic Curl should match [${eq}]`);
    assert.equal(names.has("Barbell Bench Press"), false, `Barbell Bench Press must not match [${eq}]`);
  }

  // parallettes, ab_wheel, jump_rope
  assert.equal(byGear(["parallettes"]).has("Dip"), true);
  assert.equal(byGear(["ab_wheel"]).has("Ab Wheel Rollout"), true);
  assert.equal(byGear(["jump_rope"]).has("Jump Rope"), true);

  // Defaults & sample profile keep every EQUIPMENT_OPTIONS id and match all apparatus moves
  const allIds = EQUIPMENT_OPTIONS.map((o) => o.id);
  assert.deepEqual(defaultFitnessSettings().equipmentAvailable, allIds);
  assert.deepEqual(defaultProfileData().fitnessSettings.equipmentAvailable, allIds);
  const fullGymNames = byGear(allIds);
  for (const move of APPARATUS_EXERCISES) {
    assert.equal(fullGymNames.has(move), true, `${move} should be included in full gym`);
  }

  // Gear picker UI renders new options from EQUIPMENT_OPTIONS
  const modalHtml = renderFitnessPrefsModal({}, defaultProfileData());
  assert.match(modalHtml, /Pull-up bar/);
  assert.match(modalHtml, /Ab wheel/);
  assert.match(modalHtml, /Jump rope/);
});

test("generateWorkoutPlan honors bodyweight-only across splits", () => {
  const splits = [
    { splitType: "ppl", groups: PPL_PRESETS.push },
    { splitType: "ppl", groups: PPL_PRESETS.pull },
    { splitType: "ppl", groups: PPL_PRESETS.legs },
    { splitType: "ul", groups: UL_PRESETS.upper },
    { splitType: "ul", groups: UL_PRESETS.lower },
    { splitType: "calisthenics", groups: CALISTHENICS_PRESETS.full_body },
  ];
  for (const { splitType, groups } of splits) {
    const plan = generateWorkoutPlan({
      selectedGroups: groups,
      equipment: ["bodyweight"],
      experienceLevel: "beginner",
      splitType,
      sessionMinutes: 60,
    });
    assert.ok(plan.length > 0, `expected exercises for ${splitType} ${groups.join(",")}`);
    for (const ex of plan) {
      const eq = ex.equipment || [];
      assert.ok(eq.every((e) => e === "bodyweight"), `non-bodyweight item leaked: ${ex.name} [${eq}]`);
      assert.notEqual(ex.name, "Bench Dip", `Bench Dip leaked into ${splitType} ${groups.join(",")}`);
      assert.equal(
        APPARATUS_NAME_RE.test(ex.name),
        false,
        `apparatus-named exercise leaked into ${splitType}: ${ex.name}`
      );
    }
  }
});

test("beginner default plan targets 4-5 exercises at 45-60 min", () => {
  const hint60 = levelVolumeHint("beginner", 4, "ppl", 60);
  assert.equal(hint60.min, 4);
  assert.equal(hint60.max, 5);

  const plan = generateWorkoutPlan({
    selectedGroups: PPL_PRESETS.push,
    equipment: ["barbell", "dumbbell", "cable", "machine", "bodyweight", "bench"],
    experienceLevel: "beginner",
    goal: "build_muscle",
    sessionMinutes: 60,
  });
  assert.ok(plan.length >= 4 && plan.length <= 5, `expected 4-5 exercises, got ${plan.length}`);
});

test("effectiveRestSeconds stays consistent with exercise, set, settings, and goal defaults", () => {
  assert.equal(effectiveRestSeconds({ restSeconds: 120 }, {}, { restSeconds: 90, goal: "strength" }), 120);
  assert.equal(effectiveRestSeconds({}, { restSeconds: 75 }, { restSeconds: 90, goal: "strength" }), 75);
  assert.equal(effectiveRestSeconds({}, {}, { restSeconds: 150, goal: "build_muscle" }), 150);
  assert.equal(effectiveRestSeconds({}, {}, { goal: "strength" }), restSecondsForGoal("strength"));
});

test("warmupMovesForSession excludes band moves when equipment lacks bands", () => {
  const upperSession = {
    exercises: [
      { name: "Push-Up", muscleGroup: "chest" },
      { name: "Inverted Row", muscleGroup: "back" },
    ],
  };
  const fullSession = {
    exercises: [
      { name: "Push-Up", muscleGroup: "chest" },
      { name: "Bodyweight Squat", muscleGroup: "quads" },
    ],
  };

  for (const session of [upperSession, fullSession, null]) {
    const bwMoves = warmupMovesForSession(session, ["bodyweight"]);
    assert.ok(bwMoves.length >= 3, "expected bodyweight warm-up moves");
    for (const m of bwMoves) {
      assert.notEqual(m.id, "band-dislocates", "bodyweight warm-up must not include band dislocates");
      assert.ok(
        (m.equipment || ["bodyweight"]).every((eq) => eq === "bodyweight"),
        `non-bodyweight warm-up leaked: ${m.name} [${m.equipment}]`
      );
    }

    const noBandGymMoves = warmupMovesForSession(session, ["barbell", "dumbbell", "bodyweight"]);
    assert.equal(
      noBandGymMoves.some((m) => m.id === "band-dislocates"),
      false,
      "gym without bands must not include band dislocates"
    );
  }

  const bandMovesUpper = warmupMovesForSession(upperSession, ["band", "bodyweight"]);
  assert.equal(
    bandMovesUpper.some((m) => m.id === "band-dislocates"),
    true,
    "band-equipped upper session may include band dislocates"
  );
  const bandMovesFull = warmupMovesForSession(fullSession, ["band", "bodyweight"]);
  assert.equal(
    bandMovesFull.some((m) => m.id === "band-dislocates"),
    true,
    "band-equipped full session may include band dislocates"
  );
});
