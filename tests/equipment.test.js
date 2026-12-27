import { test } from "node:test";
import assert from "node:assert/strict";
import {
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

const FORBIDDEN_FOR_BW = [
  "barbell",
  "dumbbell",
  "cable",
  "machine",
  "kettlebell",
  "smith",
  "bench",
  "rings",
  "parallettes",
  "battle_rope",
];

test("bodyweight-only mode strictly excludes non-bodyweight and apparatus exercises", () => {
  assert.equal(exerciseMatchesEquipment({ equipment: ["bodyweight"] }, ["bodyweight"]), true);
  assert.equal(exerciseMatchesEquipment({ equipment: ["dumbbell", "bodyweight"] }, ["bodyweight"]), false);
  assert.equal(exerciseMatchesEquipment({ equipment: ["bodyweight", "bench"] }, ["bodyweight"]), false);
  assert.equal(exerciseMatchesEquipment({ equipment: ["bodyweight", "rings"] }, ["bodyweight"]), false);
  assert.equal(exerciseMatchesEquipment({ equipment: ["machine", "bodyweight"] }, ["bodyweight"]), false);
  assert.equal(exerciseMatchesEquipment({ equipment: ["barbell", "bench"] }, ["bench"]), false);

  const filtered = filterExercises("", "all", { equipment: ["bodyweight"] });
  assert.ok(filtered.length > 20, "expected pure bodyweight catalog");
  for (const ex of filtered) {
    for (const bad of FORBIDDEN_FOR_BW) {
      assert.equal(
        (ex.equipment || []).includes(bad),
        false,
        `${ex.name} should not include ${bad} in bodyweight-only filter`
      );
    }
  }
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
    }
  }
});

test("beginner default plan targets 5-6 exercises at 45-60 min", () => {
  const hint60 = levelVolumeHint("beginner", 4, "ppl", 60);
  assert.equal(hint60.min, 5);
  assert.equal(hint60.max, 6);

  const plan = generateWorkoutPlan({
    selectedGroups: PPL_PRESETS.push,
    equipment: ["barbell", "dumbbell", "cable", "machine", "bodyweight", "bench"],
    experienceLevel: "beginner",
    goal: "build_muscle",
    sessionMinutes: 60,
  });
  assert.ok(plan.length >= 5 && plan.length <= 6, `expected 5-6 exercises, got ${plan.length}`);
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
