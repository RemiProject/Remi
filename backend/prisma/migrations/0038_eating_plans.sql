-- Eating plans, phase 1: how a goal's targets were made, consent for body data, and hiding nutrition numbers.
-- Additive only: new columns are nullable or have defaults, and existing rows are left as they are.

CREATE TYPE "GoalTargetSource" AS ENUM ('CALCULATED', 'MANUAL');

-- Every existing goal was typed in by hand, so it becomes MANUAL. The calculated-goal checks below apply only to
-- CALCULATED rows: an older manual goal (for example LOSE_WEIGHT at 1,000 kcal) stays valid.
ALTER TABLE "UserGoal"
  ADD COLUMN "targetSource" "GoalTargetSource" NOT NULL DEFAULT 'MANUAL',
  ADD COLUMN "fiberTargetG" integer,
  ADD COLUMN "proteinPerKg" numeric(3,2),
  ADD COLUMN "calorieAdjustment" integer,
  ADD CONSTRAINT "UserGoal_fiber_ck" CHECK ("fiberTargetG" IS NULL OR "fiberTargetG" BETWEEN 1 AND 300),
  ADD CONSTRAINT "UserGoal_protein_per_kg_ck" CHECK ("proteinPerKg" IS NULL OR "proteinPerKg" BETWEEN 0.5 AND 3.0),
  -- A calculated goal carries all its figures; weight loss never goes below 1,200 kcal and takes 300-500 kcal off.
  ADD CONSTRAINT "UserGoal_calculated_ck" CHECK (
    "targetSource" <> 'CALCULATED' OR (
      "calorieTarget" IS NOT NULL AND "proteinTargetG" IS NOT NULL AND "proteinPerKg" IS NOT NULL AND "calorieAdjustment" IS NOT NULL
      AND ("goalType" <> 'LOSE_WEIGHT' OR ("calorieTarget" >= 1200 AND "calorieAdjustment" BETWEEN -500 AND -300))
    )
  );

-- Consent to store and use body data (height, weight, birth year, sex, activity). Body data saved before consent is
-- kept, but the API never uses it until the person consents. The birth year is stored as 1 January in "birthDate".
ALTER TABLE "UserProfile"
  ADD COLUMN "bodyDataConsentAt" timestamptz,
  ADD COLUMN "bodyDataConsentVersion" integer,
  ADD CONSTRAINT "UserProfile_body_consent_ck" CHECK (
    ("bodyDataConsentAt" IS NULL) = ("bodyDataConsentVersion" IS NULL) AND ("bodyDataConsentVersion" IS NULL OR "bodyDataConsentVersion" >= 1)
  );

-- Hide calorie numbers in the app; ranking still uses the plan.
ALTER TABLE "UserPreference" ADD COLUMN "hideNutritionNumbers" boolean NOT NULL DEFAULT false;
