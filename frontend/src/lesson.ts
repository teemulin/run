export type Choice = {
  id: string;
  label: string;
  correct: boolean;
  explanation: string;
};

export type Exercise = {
  id: string;
  kind: 'predict' | 'review' | 'complete';
  code: string;
  prompt: string;
  hint?: string;
  choices: readonly Choice[];
};

export type TransferExercise = {
  code: string;
  prompt: string;
  exampleAnswer: string;
};

export type Lesson = {
  id: string;
  title: string;
  objective: string;
  explanation: string;
  practice: Exercise;
  checkpoints: readonly Exercise[];
  transfer?: TransferExercise;
};

export type AnswerResult = { correct: boolean; explanation: string };

// Exercises are curated data. We compare IDs; learner text is never executed.
export function evaluateChoice(
  exercise: Exercise,
  choiceId: string,
): AnswerResult | null {
  const choice = exercise.choices.find(
    (candidate) => candidate.id === choiceId,
  );
  return choice
    ? { correct: choice.correct, explanation: choice.explanation }
    : null;
}

export function validateLessons(lessons: readonly Lesson[]): void {
  const ids = new Set<string>();
  const validId = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
  function register(id: string) {
    if (!validId.test(id) || ids.has(id))
      throw new Error(`Invalid or duplicate ID: ${id}`);
    ids.add(id);
  }
  function requireText(...values: string[]) {
    if (values.some((value) => !value.trim()))
      throw new Error('Empty lesson text');
  }
  if (!lessons.length) throw new Error('No lessons');
  for (const lesson of lessons) {
    register(lesson.id);
    requireText(lesson.title, lesson.objective, lesson.explanation);
    if (lesson.checkpoints.length < 2)
      throw new Error('Two independent questions required');
    requireText(lesson.practice.hint ?? '');
    if (lesson.checkpoints.some((exercise) => exercise.hint !== undefined))
      throw new Error('Hints are only for practice');
    const examples = new Set<string>();
    if (lesson.transfer) {
      requireText(
        lesson.transfer.code,
        lesson.transfer.prompt,
        lesson.transfer.exampleAnswer,
      );
      examples.add(lesson.transfer.code.trim());
    }
    for (const exercise of [lesson.practice, ...lesson.checkpoints]) {
      register(exercise.id);
      requireText(exercise.code, exercise.prompt);
      if (!['predict', 'review', 'complete'].includes(exercise.kind))
        throw new Error('Invalid exercise kind');
      if (examples.has(exercise.code.trim()))
        throw new Error('Repeat example in lesson');
      examples.add(exercise.code.trim());
      const choiceIds = new Set<string>();
      const labels = new Set<string>();
      if (
        exercise.choices.length < 2 ||
        exercise.choices.filter((choice) => choice.correct === true).length !==
          1
      ) {
        throw new Error('Exercise needs exactly one correct choice');
      }
      for (const choice of exercise.choices) {
        requireText(choice.label, choice.explanation);
        if (
          !validId.test(choice.id) ||
          choiceIds.has(choice.id) ||
          labels.has(choice.label.trim()) ||
          typeof choice.correct !== 'boolean'
        ) {
          throw new Error('Invalid or duplicate choice');
        }
        choiceIds.add(choice.id);
        labels.add(choice.label.trim());
      }
    }
  }
}
