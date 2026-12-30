import type { Exercise } from './lesson';

export type SkillQuestion = { lessonId: string; exercise: Exercise };

// Fresh, authored examples; never executed as code.
export const reviewQuestions: readonly SkillQuestion[] = [
  {
    lessonId: 'values-and-expressions',
    exercise: {
      id: 'recall-values',
      kind: 'predict',
      code: 'const boxes = 5;\nconst itemsPerBox = 4;\nconst spare = 2;\nconst total = boxes * itemsPerBox + spare;',
      prompt: 'What is total?',
      choices: [
        {
          id: 'sum',
          label: '11',
          correct: false,
          explanation: 'Multiply before adding the spare items.',
        },
        {
          id: 'correct',
          label: '22',
          correct: true,
          explanation: '5 × 4 + 2 = 22.',
        },
        {
          id: 'multiplied',
          label: '20',
          correct: false,
          explanation: '20 omits the two spare items.',
        },
      ],
    },
  },
  {
    lessonId: 'conditions-and-boolean-logic',
    exercise: {
      id: 'recall-conditions',
      kind: 'review',
      code: 'declare const temperature: number;\n// Requirement: open for temperatures below 5.\nconst open = temperature <= 5;',
      prompt: 'Which review is accurate?',
      choices: [
        {
          id: 'keep',
          label: 'Keep <=; it excludes 5.',
          correct: false,
          explanation: '<= includes equality.',
        },
        {
          id: 'strict',
          label: 'Use <; check 4, 5 and 6.',
          correct: true,
          explanation: 'The exact boundary 5 must be excluded.',
        },
        {
          id: 'greater',
          label: 'Use >.',
          correct: false,
          explanation: 'That selects higher temperatures.',
        },
      ],
    },
  },
  {
    lessonId: 'functions-and-parameters',
    exercise: {
      id: 'recall-functions',
      kind: 'predict',
      code: 'function increase(value: number, amount: number): number {\n  return value + amount;\n}\nconst result = increase(9, 3);',
      prompt: 'What does the call return?',
      choices: [
        {
          id: 'correct',
          label: '12',
          correct: true,
          explanation:
            'The arguments bind to value and amount, then the function adds them.',
        },
        {
          id: 'first',
          label: '9',
          correct: false,
          explanation: 'The function adds the second argument.',
        },
        {
          id: 'second',
          label: '3',
          correct: false,
          explanation: '3 is the amount, not the result.',
        },
      ],
    },
  },
  {
    lessonId: 'arrays-and-iteration',
    exercise: {
      id: 'recall-arrays',
      kind: 'predict',
      code: 'const scores = [1, 3, 5];\nconst doubled = scores.map(score => score * 2);',
      prompt: 'What is doubled?',
      choices: [
        {
          id: 'unchanged',
          label: '[1, 3, 5]',
          correct: false,
          explanation: 'Those are the original values.',
        },
        {
          id: 'sum',
          label: '9',
          correct: false,
          explanation: 'map transforms each element rather than adding them.',
        },
        {
          id: 'correct',
          label: '[2, 6, 10]',
          correct: true,
          explanation: 'The callback doubles each of the three elements.',
        },
      ],
    },
  },
  {
    lessonId: 'object-shapes-and-interfaces',
    exercise: {
      id: 'recall-objects',
      kind: 'complete',
      code: 'interface Product {\n  name: string;\n  inStock: boolean;\n}',
      prompt: 'Which value matches Product?',
      choices: [
        {
          id: 'correct',
          label: "{ name: 'Tea', inStock: true }",
          correct: true,
          explanation: 'Both fields have the required types.',
        },
        {
          id: 'missing',
          label: "{ name: 'Tea' }",
          correct: false,
          explanation: 'inStock is required.',
        },
        {
          id: 'text',
          label: "{ name: 'Tea', inStock: 'true' }",
          correct: false,
          explanation: 'A string is not a boolean.',
        },
      ],
    },
  },
  {
    lessonId: 'type-annotations-and-inference',
    exercise: {
      id: 'recall-types',
      kind: 'review',
      code: '// Requirement: return the numeric length of a string.\nfunction size(value: string): string {\n  return value.length;\n}',
      prompt: 'What should be changed?',
      choices: [
        {
          id: 'string-result',
          label: 'Convert the length to a string.',
          correct: false,
          explanation: 'That breaks the stated numeric requirement.',
        },
        {
          id: 'correct',
          label: 'Change the return annotation to number.',
          correct: true,
          explanation: 'length is numeric, and number matches the requirement.',
        },
        {
          id: 'keep',
          label: 'Keep it; TypeScript converts the return value.',
          correct: false,
          explanation: 'Annotations do not convert runtime values.',
        },
      ],
    },
  },
  {
    lessonId: 'unions-and-narrowing',
    exercise: {
      id: 'recall-unions',
      kind: 'complete',
      code: 'function show(value: string | number): string {\n  // Uppercase strings; convert numbers to text.\n}',
      prompt: 'Which return statement is suitable?',
      choices: [
        {
          id: 'wrong',
          label: 'return value.toUpperCase();',
          correct: false,
          explanation: 'This operation is not available on numbers.',
        },
        {
          id: 'correct',
          label:
            "return typeof value === 'string' ? value.toUpperCase() : String(value);",
          correct: true,
          explanation:
            'The typeof guard makes each operation valid for its branch.',
        },
        {
          id: 'always-string',
          label: 'return String(value);',
          correct: false,
          explanation: 'It does not uppercase string inputs.',
        },
      ],
    },
  },
  {
    lessonId: 'optional-values-and-errors',
    exercise: {
      id: 'recall-optional',
      kind: 'predict',
      code: "function nameOrDefault(name?: string): string {\n  return name ?? 'Anonymous';\n}\nconst result = nameOrDefault('');",
      prompt: 'What is result?',
      choices: [
        {
          id: 'fallback',
          label: "'Anonymous'",
          correct: false,
          explanation: 'The empty string is not null or undefined.',
        },
        {
          id: 'undefined',
          label: 'undefined',
          correct: false,
          explanation: 'An empty string was supplied.',
        },
        {
          id: 'correct',
          label: "''",
          correct: true,
          explanation: '?? preserves a supplied empty string.',
        },
      ],
    },
  },
  {
    lessonId: 'generic-functions',
    exercise: {
      id: 'recall-generics',
      kind: 'predict',
      code: "function keep<T>(value: T): T {\n  return value;\n}\nconst result = keep<string>('hello');",
      prompt: 'What is the type of result?',
      choices: [
        {
          id: 'correct',
          label: 'string',
          correct: true,
          explanation: 'The explicit type argument preserves string.',
        },
        {
          id: 'number',
          label: 'number',
          correct: false,
          explanation: 'T is string for this call.',
        },
        {
          id: 'array',
          label: 'string[]',
          correct: false,
          explanation: 'The function returns the input itself, not an array.',
        },
      ],
    },
  },
  {
    lessonId: 'review-and-test-ai-proposal',
    exercise: {
      id: 'recall-review',
      kind: 'review',
      code: '// Requirement: accept even integers (including negative integers and zero), but not fractions.\nfunction isEven(value: number): boolean {\n  return Number.isInteger(value) && value % 2 === 0;\n}',
      prompt: 'Which review is faithful to the requirement?',
      choices: [
        {
          id: 'wrong',
          label: 'Remove the remainder check.',
          correct: false,
          explanation: 'That would allow odd integers.',
        },
        {
          id: 'correct',
          label: 'Keep it; test -2, 0, 2, 3 and 2.5.',
          correct: true,
          explanation:
            'The code checks integers and evenness; tests cover negative and zero values, positive even and odd integers, and fractions.',
        },
        {
          id: 'only-one',
          label: 'Test 2 only.',
          correct: false,
          explanation:
            'A positive example alone cannot distinguish correct behavior from always true.',
        },
      ],
    },
  },
];

export const diagnosticQuestions: readonly SkillQuestion[] = [
  {
    lessonId: 'values-and-expressions',
    exercise: {
      id: 'diagnostic-values',
      kind: 'predict',
      code: 'const hours = 3;\nconst rate = 7;\nconst cost = hours * rate;',
      prompt: 'What is cost?',
      choices: [
        {
          id: 'wrong',
          label: '10',
          correct: false,
          explanation: 'That is addition.',
        },
        {
          id: 'correct',
          label: '21',
          correct: true,
          explanation: 'Multiplying 3 × 7 gives 21.',
        },
        {
          id: 'text',
          label: "'37'",
          correct: false,
          explanation: 'Both values are numbers.',
        },
      ],
    },
  },
  {
    lessonId: 'functions-and-parameters',
    exercise: {
      id: 'diagnostic-functions',
      kind: 'predict',
      code: 'function difference(a: number, b: number): number {\n  return a - b;\n}\nconst result = difference(5, 8);',
      prompt: 'What is result?',
      choices: [
        {
          id: 'wrong',
          label: '3',
          correct: false,
          explanation: 'The order of arguments matters.',
        },
        {
          id: 'sum',
          label: '13',
          correct: false,
          explanation: 'The function subtracts.',
        },
        {
          id: 'correct',
          label: '-3',
          correct: true,
          explanation: '5 − 8 = −3.',
        },
      ],
    },
  },
  {
    lessonId: 'type-annotations-and-inference',
    exercise: {
      id: 'diagnostic-types',
      kind: 'review',
      code: "// Requirement: store a boolean flag.\nlet enabled: boolean = 'false';",
      prompt: 'Which replacement is correct?',
      choices: [
        {
          id: 'correct',
          label: 'let enabled: boolean = false;',
          correct: true,
          explanation: 'The boolean literal matches the annotation.',
        },
        {
          id: 'text',
          label: "let enabled = 'false';",
          correct: false,
          explanation: 'That stores text, not a boolean.',
        },
        {
          id: 'number',
          label: 'let enabled: number = 0;',
          correct: false,
          explanation: 'That stores a number.',
        },
      ],
    },
  },
  {
    lessonId: 'unions-and-narrowing',
    exercise: {
      id: 'diagnostic-unions',
      kind: 'review',
      code: "// Requirement: get string length or leave the number unchanged.\nfunction metric(value: string | number): number {\n  return typeof value === 'string' ? value.length : value;\n}",
      prompt: 'Which assessment is correct?',
      choices: [
        {
          id: 'wrong',
          label: 'Use value.length for both types.',
          correct: false,
          explanation: 'Numbers do not have a length property.',
        },
        {
          id: 'correct',
          label: 'Keep it; the typeof guard narrows the union.',
          correct: true,
          explanation:
            'Each branch returns a number and meets the requirement.',
        },
        {
          id: 'all-number',
          label: 'Change the argument to number.',
          correct: false,
          explanation: 'That excludes a required input case.',
        },
      ],
    },
  },
  {
    lessonId: 'review-and-test-ai-proposal',
    exercise: {
      id: 'diagnostic-tests',
      kind: 'review',
      code: '// Requirement: 0 through 10 inclusive.\nfunction inRange(value: number): boolean {\n  return value >= 0 && value <= 10;\n}',
      prompt: 'Which test set best checks the boundaries?',
      choices: [
        {
          id: 'wrong',
          label: '5 only',
          correct: false,
          explanation: 'An interior value does not test either boundary.',
        },
        {
          id: 'outside',
          label: '-1 and 11 only',
          correct: false,
          explanation: 'These miss the boundary values that must be accepted.',
        },
        {
          id: 'correct',
          label: '-1, 0, 10 and 11',
          correct: true,
          explanation:
            'The tests check both exact boundaries and adjacent outside values.',
        },
      ],
    },
  },
];
