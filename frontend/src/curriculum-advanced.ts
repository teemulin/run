import type { Lesson } from './lesson';

// Continue the initial path with authored, static practice examples.
export const additionalLessons: readonly Lesson[] = [
  {
    id: 'arrays-and-iteration',
    title: 'Arrays and iteration',
    objective: 'Trace a list transformation and spot a loop boundary mistake.',
    explanation:
      'An array holds ordered values; indexes start at zero. map applies a function (callback) to each value and creates a new array. In price => price + 1, the arrow introduces a function with one parameter that returns price + 1. A for…of loop visits the values. Use let for a changing variable: total += length means total = total + length. An index loop starts at 0, i++ adds one after each iteration, and i < array.length stops before the first invalid index.',
    transfer: {
      code: 'const amounts = [3, 0, 2];\nlet total = 0;\nfor (const amount of amounts) {\n  total += amount;\n}',
      prompt:
        'Trace total after every iteration. What would total be for an empty array, and why?',
      exampleAnswer:
        'After each iteration: 3, 3, 5. For an empty array, total stays 0 because the loop has no values to visit.',
    },
    practice: {
      id: 'arrays-map-practice',
      hint: 'Follow the arrow function once for each element; remember that map returns a list.',
      kind: 'predict',
      code: 'const prices = [2, 4, 6];\nconst increased = prices.map(price => price + 1);',
      prompt: 'What is increased?',
      choices: [
        {
          id: 'original',
          label: '[2, 4, 6]',
          correct: false,
          explanation:
            'Those are the original values, before the callback adds one.',
        },
        {
          id: 'mapped',
          label: '[3, 5, 7]',
          correct: true,
          explanation:
            'map applies +1 to each element and returns a new array.',
        },
        {
          id: 'sum',
          label: '12',
          correct: false,
          explanation:
            'map transforms each element; it does not sum the array.',
        },
      ],
    },
    checkpoints: [
      {
        id: 'arrays-loop-check',
        kind: 'predict',
        code: 'const lengths = [2, 5, 3];\nlet total = 0;\nfor (const length of lengths) {\n  total += length;\n}',
        prompt: 'What is total after the loop?',
        choices: [
          {
            id: 'last',
            label: '3',
            correct: false,
            explanation: 'The loop adds each value to the running total.',
          },
          {
            id: 'largest',
            label: '5',
            correct: false,
            explanation: '5 is the largest element, not the sum.',
          },
          {
            id: 'total',
            label: '10',
            correct: true,
            explanation: 'The running total is 0 + 2 + 5 + 3.',
          },
        ],
      },
      {
        id: 'arrays-boundary-check',
        kind: 'review',
        code: "// Requirement: print each name exactly once and no extra output.\nconst names = ['Ada', 'Lin'];\nfor (let i = 0; i <= names.length; i++) {\n  console.log(names[i]);\n}",
        prompt: 'Which review correctly identifies the defect?',
        choices: [
          {
            id: 'strict',
            label: 'Use i < names.length.',
            correct: true,
            explanation: 'Valid indexes are 0 and 1; <= also visits index 2.',
          },
          {
            id: 'keep',
            label:
              'The loop prints each name exactly once with no extra output.',
            correct: false,
            explanation:
              'It prints undefined on an extra iteration at the index equal to length.',
          },
          {
            id: 'start-one',
            label: 'Start i at 1.',
            correct: false,
            explanation:
              'That skips the first item and still visits an out-of-range index.',
          },
        ],
      },
    ],
  },
  {
    id: 'object-shapes-and-interfaces',
    title: 'Object shapes and interfaces',
    objective: 'Match values to an interface and read named properties.',
    explanation:
      'Objects group values under property names. An interface describes the required properties and their types. A value with the required shape can be passed to a function expecting that interface.',
    practice: {
      id: 'objects-shape-practice',
      hint: 'Match the required property names and check whether each value has the expected type.',
      kind: 'complete',
      code: 'interface Book {\n  title: string;\n  pages: number;\n}\n// Choose a valid Book value.',
      prompt: 'Which object matches Book?',
      choices: [
        {
          id: 'wrong-type',
          label: "{ title: 'Runes', pages: '120' }",
          correct: false,
          explanation: 'pages must be a number, not a string.',
        },
        {
          id: 'missing',
          label: "{ title: 'Runes' }",
          correct: false,
          explanation: 'pages is required.',
        },
        {
          id: 'valid',
          label: "{ title: 'Runes', pages: 120 }",
          correct: true,
          explanation:
            'Both required properties exist with the expected types.',
        },
      ],
    },
    checkpoints: [
      {
        id: 'objects-read-check',
        kind: 'predict',
        code: "interface Task {\n  label: string;\n  done: boolean;\n}\nconst task: Task = { label: 'Read', done: false };\nconst result = task.done;",
        prompt: 'What is result?',
        choices: [
          {
            id: 'false',
            label: 'false',
            correct: true,
            explanation: 'task.done reads the boolean property.',
          },
          {
            id: 'label',
            label: "'Read'",
            correct: false,
            explanation: 'That is task.label, not task.done.',
          },
          {
            id: 'text',
            label: "'false'",
            correct: false,
            explanation: 'done is a boolean, not text.',
          },
        ],
      },
      {
        id: 'objects-review-check',
        kind: 'review',
        code: "// Requirement: return the item's price.\ninterface Item {\n  name: string;\n  price: number;\n}\nfunction priceOf(item: Item): number {\n  return item.price;\n}",
        prompt: 'An AI suggests this function. Which review is accurate?',
        choices: [
          {
            id: 'wrong-name',
            label: 'Return item.name instead.',
            correct: false,
            explanation:
              'name is a string and does not meet the price requirement.',
          },
          {
            id: 'correct-shape',
            label: 'Keep it; test different item prices.',
            correct: true,
            explanation:
              'The function reads the numeric price property as required.',
          },
          {
            id: 'wrong-type',
            label: 'Change price to string in Item.',
            correct: false,
            explanation:
              'The requirement and function return type are numeric.',
          },
        ],
      },
    ],
  },
  {
    id: 'type-annotations-and-inference',
    title: 'Type annotations and inference',
    objective: 'Recognize inferred types and correct a type mismatch.',
    explanation:
      'TypeScript often infers a type from the initial value. An explicit annotation tells the checker what values are allowed. A type annotation does not convert a runtime value; return types also describe what a function must return.',
    practice: {
      id: 'types-inference-practice',
      hint: 'Look at the initial value and remember that let allows the variable to change.',
      kind: 'predict',
      code: 'let attempts = 3;\nattempts += 1;',
      prompt: 'What type does TypeScript infer for attempts?',
      choices: [
        {
          id: 'string',
          label: 'string',
          correct: false,
          explanation: 'The initial value is a number, not a quoted string.',
        },
        {
          id: 'number',
          label: 'number',
          correct: true,
          explanation:
            'A mutable variable initialized with 3 is inferred as number.',
        },
        {
          id: 'boolean',
          label: 'boolean',
          correct: false,
          explanation: 'The value is numeric, not true or false.',
        },
      ],
    },
    checkpoints: [
      {
        id: 'types-mismatch-check',
        kind: 'complete',
        code: "// Requirement: count is the number twelve.\nconst count: number = '12';",
        prompt: 'Which replacement meets the requirement and type?',
        choices: [
          {
            id: 'string-type',
            label: "const count: string = '12';",
            correct: false,
            explanation:
              'The initializer is already a string. Changing the annotation accepts it but fails the numeric requirement.',
          },
          {
            id: 'assert',
            label: "const count = '12';",
            correct: false,
            explanation: 'Removing the annotation does not convert the string.',
          },
          {
            id: 'literal',
            label: 'const count: number = 12;',
            correct: true,
            explanation: 'The numeric literal 12 matches the annotation.',
          },
        ],
      },
      {
        id: 'types-return-check',
        kind: 'review',
        code: '// Requirement: return the count as text.\nfunction format(count: number): string {\n  return count;\n}',
        prompt: 'Which review is accurate?',
        choices: [
          {
            id: 'convert',
            label: 'Return String(count).',
            correct: true,
            explanation:
              'String converts the number to a string matching the required result.',
          },
          {
            id: 'keep',
            label: 'Keep it; the return annotation converts the value.',
            correct: false,
            explanation: 'Type annotations do not perform runtime conversion.',
          },
          {
            id: 'number-type',
            label: 'Change the return type to number.',
            correct: false,
            explanation:
              'That would change the requirement rather than satisfy it.',
          },
        ],
      },
    ],
  },
  {
    id: 'unions-and-narrowing',
    title: 'Unions and narrowing',
    objective: 'Use a guard to handle each possible type safely.',
    explanation:
      "A union such as string | number accepts either type. Narrow it with a guard such as typeof before using a type-specific operation. A type alias (type Result = ...) names a type; an object union can use a shared property with different literal values, such as kind: 'ok' or kind: 'error', to distinguish variants. A check of kind lets TypeScript know which properties exist. The conditional expression condition ? yes : no selects the value after ? if true, otherwise the value after :.",
    practice: {
      id: 'unions-typeof-practice',
      hint: 'Determine which type the argument has before tracing the appropriate branch.',
      kind: 'predict',
      code: "function describe(value: string | number): string {\n  if (typeof value === 'string') {\n    return value.toUpperCase();\n  }\n  return String(value);\n}\nconst result = describe('run');",
      prompt: 'What is result?',
      choices: [
        {
          id: 'unchanged',
          label: "'run'",
          correct: false,
          explanation: 'The string branch calls toUpperCase.',
        },
        {
          id: 'numeric',
          label: '0',
          correct: false,
          explanation:
            'The argument is a string, so the numeric branch is not used.',
        },
        {
          id: 'uppercase',
          label: "'RUN'",
          correct: true,
          explanation:
            'typeof detects a string and the string branch uppercases it.',
        },
      ],
    },
    checkpoints: [
      {
        id: 'unions-discriminant-check',
        kind: 'complete',
        code: "type Result =\n  | { kind: 'ok'; value: number }\n  | { kind: 'error'; message: string };\nfunction read(result: Result): number {\n  // Return the value for success, or 0 for error.\n}",
        prompt: 'Which return statement correctly narrows Result?',
        choices: [
          {
            id: 'guard',
            label: "return result.kind === 'ok' ? result.value : 0;",
            correct: true,
            explanation:
              'The kind check identifies the variant with a value property.',
          },
          {
            id: 'unguarded',
            label: 'return result.value;',
            correct: false,
            explanation: 'The error variant does not have value.',
          },
          {
            id: 'wrong-variant',
            label: "return result.kind === 'error' ? result.value : 0;",
            correct: false,
            explanation: 'The error branch has message, not value.',
          },
        ],
      },
      {
        id: 'unions-review-check',
        kind: 'review',
        code: "// Requirement: double numbers, leave strings unchanged.\nfunction adjust(value: string | number): string | number {\n  return typeof value === 'number' ? value * 2 : value;\n}",
        prompt: 'Which review of the proposed function is accurate?',
        choices: [
          {
            id: 'unconditional',
            label: 'Multiply the value without a guard.',
            correct: false,
            explanation:
              'Strings must remain unchanged, and the union requires narrowing.',
          },
          {
            id: 'correct-guard',
            label: 'Keep it; test a number and a string.',
            correct: true,
            explanation:
              'The guard lets the numeric branch multiply and preserves strings.',
          },
          {
            id: 'strings-only',
            label: 'Change the input type to string.',
            correct: false,
            explanation: 'That removes the required number case.',
          },
        ],
      },
    ],
  },
  {
    id: 'optional-values-and-errors',
    title: 'Optional values and errors',
    objective:
      'Handle missing values without losing valid values; reason about error handling.',
    explanation:
      'An optional property can be undefined. Optional chaining (?.) avoids reading through an absent value; nullish coalescing (??) uses a fallback only for null or undefined, not 0 or an empty string. A try/catch can handle a thrown error, but should return or report an intentional fallback.',
    practice: {
      id: 'optional-zero-practice',
      hint: 'Check whether the supplied value is absent or present before applying the fallback.',
      kind: 'predict',
      code: 'function countOrDefault(count?: number): number {\n  return count ?? 10;\n}\nconst result = countOrDefault(0);',
      prompt: 'What is result?',
      choices: [
        {
          id: 'zero',
          label: '0',
          correct: true,
          explanation:
            'Zero is a valid number; ?? only falls back for null or undefined.',
        },
        {
          id: 'default',
          label: '10',
          correct: false,
          explanation: 'Zero is not null or undefined.',
        },
        {
          id: 'absent',
          label: 'undefined',
          correct: false,
          explanation: 'The supplied argument is 0.',
        },
      ],
    },
    checkpoints: [
      {
        id: 'optional-chain-check',
        kind: 'predict',
        code: "function label(name?: string): string {\n  return name?.trim() ?? 'Guest';\n}\nconst result = label();",
        prompt: 'What is result?',
        choices: [
          {
            id: 'blank',
            label: "''",
            correct: false,
            explanation:
              'No argument is supplied; the function uses the fallback.',
          },
          {
            id: 'guest',
            label: "'Guest'",
            correct: true,
            explanation:
              'Optional chaining returns undefined, and ?? selects Guest.',
          },
          {
            id: 'throws',
            label: 'An error is thrown',
            correct: false,
            explanation:
              'The optional chain prevents calling trim on undefined.',
          },
        ],
      },
      {
        id: 'optional-error-check',
        kind: 'review',
        code: "declare function readMessage(): string;\n// Requirement: return 'Unavailable' when read fails.\nfunction message(): string {\n  try {\n    return readMessage();\n  } catch {\n    return '';\n  }\n}",
        prompt: 'Which review best matches the stated requirement?',
        choices: [
          {
            id: 'empty-ok',
            label: 'Keep the empty-string fallback.',
            correct: false,
            explanation:
              'The required fallback is the specific text Unavailable.',
          },
          {
            id: 'remove-catch',
            label: 'Remove the catch block.',
            correct: false,
            explanation:
              'That would let a read error escape instead of returning the required fallback.',
          },
          {
            id: 'fallback',
            label: "Return 'Unavailable' in catch.",
            correct: true,
            explanation:
              'An error from readMessage is handled by returning the required fallback.',
          },
        ],
      },
    ],
  },
  {
    id: 'generic-functions',
    title: 'Generic functions',
    objective: 'Explain how a type parameter preserves the caller’s type.',
    explanation:
      'A generic type parameter describes a relationship between types, such as a function returning the same type it receives. TypeScript infers the type parameter from the argument. An array may be empty, so a first-element function should also account for undefined.',
    practice: {
      id: 'generics-identity-practice',
      hint: 'The explicit type argument determines T. Trace how T appears in both the parameter and return types.',
      kind: 'predict',
      code: 'function identity<T>(value: T): T {\n  return value;\n}\nconst result = identity<number>(42);',
      prompt: 'What is the type of result?',
      choices: [
        {
          id: 'unknown',
          label: 'unknown',
          correct: false,
          explanation: 'T is explicitly number for this call.',
        },
        {
          id: 'number',
          label: 'number',
          correct: true,
          explanation:
            'The type argument makes both value and the return type number.',
        },
        {
          id: 'string',
          label: 'string',
          correct: false,
          explanation: 'The type parameter is number, not string.',
        },
      ],
    },
    checkpoints: [
      {
        id: 'generics-first-check',
        kind: 'predict',
        code: "function first<T>(items: T[]): T | undefined {\n  return items[0];\n}\nconst label = first(['Ada', 'Lin']);",
        prompt: 'What is the type of label?',
        choices: [
          {
            id: 'string-only',
            label: 'string',
            correct: false,
            explanation:
              'The declared return type allows undefined because an array may be empty.',
          },
          {
            id: 'array',
            label: 'string[]',
            correct: false,
            explanation: 'first returns an element, not the whole array.',
          },
          {
            id: 'optional-string',
            label: 'string | undefined',
            correct: true,
            explanation:
              'T is inferred as string; the return annotation includes undefined.',
          },
        ],
      },
      {
        id: 'generics-review-check',
        kind: 'review',
        code: "// Requirement: preserve the input value's type in an array.\nfunction wrap<T>(value: T): T[] {\n  return [value];\n}\nconst result = wrap<boolean>(true);",
        prompt: 'Which review is accurate?',
        choices: [
          {
            id: 'correct',
            label: 'Keep it; result is a boolean array.',
            correct: true,
            explanation: 'T preserves the boolean input type in the array.',
          },
          {
            id: 'any',
            label: 'Replace T with any to preserve the type.',
            correct: false,
            explanation: 'any loses the type relationship and useful checking.',
          },
          {
            id: 'string',
            label: 'Change the return type to string[].',
            correct: false,
            explanation: 'That would not preserve a boolean input type.',
          },
        ],
      },
    ],
  },
  {
    id: 'review-and-test-ai-proposal',
    title: 'Review and test an AI-style proposal',
    objective:
      'Check an implementation against its requirement and select boundary tests.',
    explanation:
      'Generated code can look plausible and still misunderstand a requirement. Read the requirement first, trace representative inputs, then test the boundary and adjacent values. Number.isInteger(value) is true for integer numbers (including negative numbers and zero), not fractions. The remainder operator % gives the remainder of division. A good review can also conclude that the code is correct; do not invent a defect.',
    transfer: {
      code: '// Requirement: accept integer counts from 2 to 4 inclusive.\nfunction accepts(count: number): boolean {\n  return count > 2 && count <= 4;\n}',
      prompt:
        'Write a corrected return statement. Name test inputs and expected results that would expose the boundary and fractional-input defects.',
      exampleAnswer:
        'return Number.isInteger(count) && count >= 2 && count <= 4; Tests: 1 → false, 2 → true, 3 → true, 4 → true, 5 → false, 2.5 → false. The original excludes 2 and incorrectly accepts 2.5.',
    },
    practice: {
      id: 'review-shipping-practice',
      hint: 'Ask which result is required at the exact boundary; then test just below and just above it.',
      kind: 'review',
      code: '// Requirement: free shipping for totals of 50 or more.\nfunction freeShipping(total: number): boolean {\n  return total > 50;\n}',
      prompt: 'An AI proposes this function. What should you change and test?',
      choices: [
        {
          id: 'strict',
          label: 'Keep >; test 51 only.',
          correct: false,
          explanation:
            'That misses the equality boundary, where the proposed condition is wrong.',
        },
        {
          id: 'inclusive',
          label: 'Use >=; test 49, 50 and 51.',
          correct: true,
          explanation:
            '50 must qualify. Testing just below, at and above the boundary checks the requirement.',
        },
        {
          id: 'equal',
          label: 'Use ===; test 50 only.',
          correct: false,
          explanation: 'Totals above 50 would incorrectly fail.',
        },
      ],
    },
    checkpoints: [
      {
        id: 'review-quantity-check',
        kind: 'review',
        code: '// Requirement: allow whole quantities from 1 to 5 inclusive.\nfunction validQuantity(value: number): boolean {\n  return Number.isInteger(value) && value >= 1 && value <= 5;\n}',
        prompt: 'Which review is best?',
        choices: [
          {
            id: 'valid',
            label: 'Keep it; test 0, 1, 5, 6 and 2.5.',
            correct: true,
            explanation:
              'The implementation checks integer and both inclusive bounds; the tests cover boundaries and fractions.',
          },
          {
            id: 'strict',
            label: 'Change <= 5 to < 5.',
            correct: false,
            explanation: 'The requirement includes 5.',
          },
          {
            id: 'integer',
            label: 'Remove Number.isInteger(value).',
            correct: false,
            explanation: 'Fractions would incorrectly qualify.',
          },
        ],
      },
      {
        id: 'review-discount-tests-check',
        kind: 'review',
        code: '// Requirement: apply a 10% discount for members only.\nfunction payable(price: number, member: boolean): number {\n  return member ? price * 0.9 : price;\n}',
        prompt: 'Which test set best checks the stated behavior?',
        choices: [
          {
            id: 'members-only',
            label: 'payable(100, true) → 90 only',
            correct: false,
            explanation: 'That does not check the non-member branch.',
          },
          {
            id: 'both-branches',
            label: 'payable(100, true) → 90; payable(100, false) → 100',
            correct: true,
            explanation:
              'The same price in both branches tests that only members get the discount.',
          },
          {
            id: 'wrong',
            label: 'payable(100, false) → 90; payable(100, true) → 100',
            correct: false,
            explanation: 'The expected values reverse the requirement.',
          },
        ],
      },
    ],
  },
];
