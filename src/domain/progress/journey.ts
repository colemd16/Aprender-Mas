
export type CurriculumLevel = { id: number; title: string; summary: string };
export type CurriculumStep = {
  id: string;
  levelId: number;
  position: number;
  title: string;
  kind: "learn" | "checkpoint";
  formSkills: number;
  usageSkills: number;
};

export type LevelState = "done" | "current" | "locked";
export type StepState = "done" | "active" | "upcoming";

export type JourneyStep = CurriculumStep & { state: StepState; skillCount: number };
export type JourneyLevel = CurriculumLevel & { state: LevelState };

export type Journey = {
  levels: JourneyLevel[];
  // Both null only in a course whose levels aren't written yet.
  currentLevel: JourneyLevel | null; // where the learner is
  viewedLevel: JourneyLevel | null; // the level being shown (the current one unless another unlocked one was picked)
  steps: JourneyStep[]; // the viewed level's steps
  activeStep: JourneyStep | null; // null once every step is done, or when viewing another level
};


type OrderedStep = Pick<CurriculumStep, "id" | "levelId" | "position">;

// The active step is the first step, in curriculum order, that isn't completed.
export function findActiveStep<T extends OrderedStep>(steps: T[], completed: Set<string>): T | null {
  const ordered = [...steps].sort((a, b) => a.levelId - b.levelId || a.position - b.position);
  return ordered.find((s) => !completed.has(s.id)) ?? null;
}

// Only completed steps and the active one can be opened; everything after is locked.
export function stepState(steps: OrderedStep[], completed: Set<string>, stepId: string): StepState {
  if (completed.has(stepId)) return "done";
  return findActiveStep(steps, completed)?.id === stepId ? "active" : "upcoming";
}

// The active step's level is the current one; levels before it are done, levels after are
// locked. Any unlocked level can be viewed; a locked one shows the current level instead.
export function buildJourney(levels: CurriculumLevel[], steps: CurriculumStep[], completed: Set<string>, viewLevelId?: number): Journey {
  if (!levels.length) return { levels: [], currentLevel: null, viewedLevel: null, steps: [], activeStep: null };
  const ordered = [...steps].sort((a, b) => a.levelId - b.levelId || a.position - b.position);
  const active = findActiveStep(ordered, completed);
  const currentLevelId = active?.levelId ?? Math.max(...levels.map((l) => l.id));

  const journeyLevels = [...levels]
    .sort((a, b) => a.id - b.id)
    .map((level): JourneyLevel => ({
      ...level,
      state: level.id < currentLevelId || (!active && level.id === currentLevelId) ? "done" : level.id === currentLevelId ? "current" : "locked",
    }));

  const viewable = journeyLevels.find((l) => l.id === viewLevelId && l.state !== "locked");
  const viewedLevelId = viewable?.id ?? currentLevelId;

  const levelSteps = ordered
    .filter((s) => s.levelId === viewedLevelId)
    .map((s): JourneyStep => ({
      ...s,
      state: completed.has(s.id) ? "done" : s.id === active?.id ? "active" : "upcoming",
      skillCount: s.formSkills + s.usageSkills,
    }));

  return {
    levels: journeyLevels,
    currentLevel: journeyLevels.find((l) => l.id === currentLevelId)!,
    viewedLevel: journeyLevels.find((l) => l.id === viewedLevelId)!,
    steps: levelSteps,
    activeStep: levelSteps.find((s) => s.state === "active") ?? null,
  };
}
