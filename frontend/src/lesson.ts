export type Choice = {
  id: string;
  label: string;
  correct: boolean;
  explanation: string;
};

export type Lesson = {
  id: string;
  title: string;
  objective: string;
  explanation: string;
  code: string;
  prompt: string;
  choices: readonly Choice[];
};

export const firstLesson: Lesson = {
  id: 'values-and-expressions',
  title: 'Values and expressions',
  objective: 'Read an expression and predict its value.',
  explanation:
    'A variable gives a value a name. TypeScript can infer that price and quantity are numbers. Multiplication calculates a new number without changing either variable.',
  code: 'const price = 12;\nconst quantity = 3;\nconst total = price * quantity;',
  prompt: 'What is the value of total?',
  choices: [
    {
      id: 'add',
      label: '15',
      correct: false,
      explanation:
        '15 is the sum of 12 and 3. Read the operator again: * means multiplication, not addition.',
    },
    {
      id: 'multiply',
      label: '36',
      correct: true,
      explanation:
        'Exactly. TypeScript evaluates 12 × 3, so total is the number 36.',
    },
    {
      id: 'text',
      label: '"123"',
      correct: false,
      explanation:
        'Both values are numbers, not text. The multiplication operator produces a number.',
    },
  ],
};

export type AnswerResult = { correct: boolean; explanation: string };

// Exercises are curated data. We compare IDs; learner text is never executed.
export function evaluateChoice(
  lesson: Lesson,
  choiceId: string,
): AnswerResult | null {
  const choice = lesson.choices.find((candidate) => candidate.id === choiceId);
  return choice
    ? { correct: choice.correct, explanation: choice.explanation }
    : null;
}
