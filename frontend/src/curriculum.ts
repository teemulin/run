import { additionalLessons } from './curriculum-advanced';
import { validateLessons } from './lesson';
import type { Lesson } from './lesson';

export const lessons: readonly Lesson[] = [
  {
    id: 'values-and-expressions',
    title: 'Values and expressions',
    objective: 'Read an expression and predict its value.',
    explanation:
      'A variable gives a value a name. Here price and quantity hold numbers; TypeScript infers their exact constant values as literal types. JavaScript calculates the multiplication at runtime, and TypeScript checks the code. The resulting total has type number.',
    transfer: {
      code: 'const total = 4 * 3 + 2;',
      prompt:
        'Predict the value of total and explain the order of the operations.',
      exampleAnswer: '14: multiply 4 by 3 first, then add 2.',
    },
    practice: {
      id: 'values-price-practice',
      hint: 'Read the operator and multiply before combining values.',
      kind: 'predict',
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
            'Exactly. JavaScript evaluates 12 × 3, so total is the number 36.',
        },
        {
          id: 'text',
          label: '"123"',
          correct: false,
          explanation:
            'Both values are numbers, not text. The multiplication operator produces a number.',
        },
      ],
    },
    checkpoints: [
      {
        id: 'values-discount-check',
        kind: 'predict',
        code: 'const cost = 8;\nconst count = 4;\nconst discount = 5;\nconst total = cost * count - discount;',
        prompt: 'What is the value of total?',
        choices: [
          {
            id: 'wrong-add',
            label: '7',
            correct: false,
            explanation: 'Multiplication comes before subtraction.',
          },
          {
            id: 'wrong-no-discount',
            label: '32',
            correct: false,
            explanation: 'The discount also needs to be subtracted.',
          },
          {
            id: 'right',
            label: '27',
            correct: true,
            explanation: '8 × 4 − 5 = 27.',
          },
        ],
      },
      {
        id: 'values-review-check',
        kind: 'review',
        code: '// Requirement: total is the price of 5 tickets.\nconst ticketPrice = 6;\nconst tickets = 5;\nconst total = ticketPrice + tickets;',
        prompt: 'An AI proposes this calculation. Which review is accurate?',
        choices: [
          {
            id: 'right',
            label: 'Replace + with *; the total should be 30.',
            correct: true,
            explanation: 'Each ticket costs 6, so the total is 6 × 5.',
          },
          {
            id: 'wrong',
            label: 'The proposal already meets the requirement.',
            correct: false,
            explanation:
              'Addition gives 11, not the price of all five tickets.',
          },
          {
            id: 'wrong-type',
            label: 'Convert both values to strings first.',
            correct: false,
            explanation:
              'String conversion does not fix a numeric calculation.',
          },
        ],
      },
    ],
  },
  {
    id: 'conditions-and-boolean-logic',
    title: 'Conditions and boolean logic',
    objective: 'Predict a branch and verify a boundary condition.',
    explanation:
      'A comparison produces true or false. An if statement runs its first branch when the condition is true, otherwise its else branch. An inclusive comparison (>=) includes the exact boundary. Use && when both conditions must be true, || when at least one must be true, and ! to negate a boolean: true && false is false, true || false is true, and !true is false.',
    practice: {
      id: 'conditions-score-practice',
      hint: 'Check whether the operator includes the exact boundary before choosing a branch.',
      kind: 'predict',
      code: 'const score = 10;\nif (score >= 10) {\n  console.log("Pass");\n} else {\n  console.log("Retry");\n}',
      prompt: 'What will be printed?',
      choices: [
        {
          id: 'retry',
          label: 'Retry',
          correct: false,
          explanation: 'The >= operator includes the value 10 itself.',
        },
        {
          id: 'pass',
          label: 'Pass',
          correct: true,
          explanation: '10 >= 10 is true, so the first branch runs.',
        },
        {
          id: 'both',
          label: 'Both messages',
          correct: false,
          explanation: 'An if/else chooses exactly one branch.',
        },
      ],
    },
    checkpoints: [
      {
        id: 'conditions-package-check',
        kind: 'predict',
        code: 'const weight = 20;\nconst international = true;\nconst needsSpecialLabel = weight > 20 && international;',
        prompt: 'What is the value of needsSpecialLabel?',
        choices: [
          {
            id: 'true',
            label: 'true',
            correct: false,
            explanation:
              'The operator > excludes equality; && requires both conditions to be true.',
          },
          {
            id: 'false',
            label: 'false',
            correct: true,
            explanation:
              '20 is not strictly greater than 20, so both conditions are not true.',
          },
          {
            id: 'undefined',
            label: 'undefined',
            correct: false,
            explanation: 'A comparison returns a boolean.',
          },
        ],
      },
      {
        id: 'conditions-review-check',
        kind: 'review',
        code: '// Requirement: ages 18 and up may enter.\nconst age = 18; // Example input\nconst canEnter = age >= 18;',
        prompt: 'An AI proposes this condition. Which review is accurate?',
        choices: [
          {
            id: 'wrong-strict',
            label: 'Change >= to >.',
            correct: false,
            explanation: 'That excludes age 18.',
          },
          {
            id: 'wrong-equal',
            label: 'Change >= to ===.',
            correct: false,
            explanation: 'That excludes people older than 18.',
          },
          {
            id: 'right',
            label: 'Keep it; test ages 17, 18 and 19.',
            correct: true,
            explanation:
              'The condition is correct. The boundary and adjacent values are useful tests.',
          },
        ],
      },
    ],
  },
  {
    id: 'functions-and-parameters',
    title: 'Functions and parameters',
    objective: 'Read a function call and choose a correct return expression.',
    explanation:
      'A function groups reusable instructions. A parameter names an input; arguments supply values when you call it. In value: number, the annotation tells TypeScript which input type is allowed. The : number after the parameter list describes the return type. A return statement sends the calculated result back to the caller; annotations do not convert values.',
    practice: {
      id: 'functions-double-practice',
      hint: 'Trace the argument into the parameter, then follow the return expression.',
      kind: 'predict',
      code: 'function double(value: number): number {\n  return value * 2;\n}\nconst result = double(7);',
      prompt: 'What is the value of result?',
      choices: [
        {
          id: 'seven',
          label: '7',
          correct: false,
          explanation: '7 is the argument, not the returned value.',
        },
        {
          id: 'fourteen',
          label: '14',
          correct: true,
          explanation: 'The call supplies 7 to value and returns 7 × 2.',
        },
        {
          id: 'two',
          label: '2',
          correct: false,
          explanation: '2 is a multiplier, not the result of the call.',
        },
      ],
    },
    checkpoints: [
      {
        id: 'functions-subtract-check',
        kind: 'predict',
        code: 'function remaining(total: number, used: number): number {\n  return total - used;\n}\nconst result = remaining(12, 4);',
        prompt: 'What is the value of result?',
        choices: [
          {
            id: 'right',
            label: '8',
            correct: true,
            explanation:
              'The first parameter is 12 and the second is 4; 12 − 4 = 8.',
          },
          {
            id: 'wrong-sum',
            label: '16',
            correct: false,
            explanation: 'The function subtracts rather than adds.',
          },
          {
            id: 'wrong-order',
            label: '-8',
            correct: false,
            explanation: 'Arguments bind in the order of the parameters.',
          },
        ],
      },
      {
        id: 'functions-complete-check',
        kind: 'complete',
        code: '// Requirement: return the cost of all items.\nfunction cost(price: number, count: number): number {\n  // Place the missing statement here.\n}',
        prompt: 'Which statement completes the function?',
        choices: [
          {
            id: 'wrong-add',
            label: 'return price + count;',
            correct: false,
            explanation: 'Adding does not calculate the total cost.',
          },
          {
            id: 'right',
            label: 'return price * count;',
            correct: true,
            explanation:
              'This returns the cost of count items at the given price.',
          },
          {
            id: 'wrong-output',
            label: 'console.log(price * count);',
            correct: false,
            explanation: 'Printing a value is not the same as returning it.',
          },
        ],
      },
    ],
  },
  ...additionalLessons,
];

validateLessons(lessons);
