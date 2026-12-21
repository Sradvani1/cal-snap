export const AppConstants = {
  Gemini: {
    model: 'gemini-3.7-flash',
    maxTokens: 4096,
    confidenceThreshold: 0.6,
    /** Upper bound on free-text meal descriptions sent to the model. */
    maxDescriptionChars: 1000,
  },
  Nutrition: {
    carbsCalPerGram: 4.0,
    proteinCalPerGram: 4.0,
    fatCalPerGram: 9.0,
    fiberCalPerGram: 2.0,
    alcoholCalPerGram: 7.0,
    fiberGramsPer1000Kcal: 14.0,
    defaultMacroProteinPct: 0.28,
    defaultMacroCarbsPct: 0.47,
    defaultMacroFatPct: 0.25,
    /**
     * Sanity guards for machine-extracted nutrition. Values above these caps
     * are physically impossible for real food and indicate a misparse (e.g.
     * "58.365" read as 58365). Legitimate intake never approaches them.
     */
    plausibleItemMax: {
      proteinG: 200,
      carbsG: 300,
      saturatedFatG: 150,
      unsaturatedFatG: 150,
      fiberG: 100,
      estimatedWeightG: 2000,
    },
    plausibleDayMax: {
      calories: 9000,
      proteinG: 600,
      carbsG: 900,
      fatG: 500,
      saturatedFatG: 250,
      unsaturatedFatG: 250,
      fiberG: 250,
    },
  },
  Deficit: {
    defaultDeficitKcal: 350,
    minDeficitKcal: 0,
    maxDeficitKcal: 750,
    minCaloriesMale: 1500,
    minCaloriesFemale: 1200,
  },
  ActivityMultipliers: {
    sedentary: 1.2,
    lightlyActive: 1.375,
    moderatelyActive: 1.55,
    veryActive: 1.725,
    extraActive: 1.9,
  },
  Plateau: {
    weeksToDetect: 3,
    weightChangeThresholdKg: 0.23,
    weeklyMinimumDaySpacing: 6,
  },
  WeightProjection: {
    maxWeeks: 104,
  },
  Progress: {
    /** Bounds the progress-page weigh-in read; export still loads everything. */
    maxWeighInsToLoad: 500,
  },
  Onboarding: {
    minAgeYears: 16,
    maxAgeYears: 90,
    defaultGoalWeightLossPct: 0.1,
  },
  MealPhoto: {
    maxLongEdgePx: 1280,
    minLongEdgePx: 896,
    initialJPEGQuality: 0.72,
    minJPEGQuality: 0.5,
    preferredMaxBytes: 500_000,
    softMaxBytes: 750_000,
    hardMaxBytes: 1_000_000,
    outputMIMEType: 'image/jpeg',
    qualityRetrySteps: [0.72, 0.65, 0.6, 0.55, 0.5] as const,
    longEdgeRetrySteps: [1280, 1152, 1024, 896] as const,
  },
} as const;
