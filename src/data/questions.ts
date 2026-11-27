import type { Question } from '../types.ts';

export const QUESTIONS: Question[] = [
  // =========================================================================
  // 1. VARIABLES AND DATA TYPES
  // =========================================================================
  {
    id: 'q-var-1',
    format: 'mcq',
    topicId: 'variables_data_types',
    difficulty: 'Beginner',
    marks: 2,
    title: 'Default Output of Boolean Variables',
    prompt: 'What does the following C++ snippet print to standard output?',
    code: `#include <iostream>
using namespace std;

int main() {
    bool isPassed = (15 >= 10);
    bool isEmpty = false;
    cout << isPassed << " " << isEmpty;
    return 0;
}`,
    options: ['true false', '1 0', 'TRUE FALSE', 'Compilation error'],
    correctIndex: 1,
    optionExplanations: [
      'std::cout prints booleans as 1 and 0 unless std::boolalpha is applied.',
      'Correct. Without boolalpha, true prints as 1 and false prints as 0.',
      'C++ does not print uppercase TRUE/FALSE by default.',
      'Relational comparisons yield valid bool values with no syntax issues.',
    ],
    explanation:
      'In C++, relational expressions evaluate to bool. By default, ostream::operator<<(bool) outputs 1 for true and 0 for false.',
    conceptExample: `bool ready = true;\ncout << ready; // prints 1\ncout << boolalpha << ready; // prints true`,
  },
  {
    id: 'q-var-2',
    format: 'true_false',
    topicId: 'variables_data_types',
    difficulty: 'Intermediate',
    marks: 3,
    title: 'Constant Qualifier Mutability',
    prompt: 'Evaluate the statement below and justify your reasoning.',
    statement:
      'Declaring a variable as `const int limit = 50;` prevents reassignment inside the same function, so writing `limit = limit + 5;` later causes a compile-time error.',
    correctAnswer: true,
    justificationKeywords: ['const', 'compile', 'immutable', 'read-only', 'modify', 'reassign'],
    modelJustification:
      'True. The const qualifier makes the variable read-only after initialization, so the compiler rejects any subsequent assignment or modification to it.',
    explanation:
      'const enforces immutability at compile time. Any attempt to assign to a const object fails compilation with an assignment-of-read-only-variable error.',
    conceptExample: `const double PI = 3.14159;\n// PI = 3.14; // Compile error: read-only variable`,
  },
  {
    id: 'q-var-3',
    format: 'fill_blanks',
    topicId: 'variables_data_types',
    difficulty: 'Beginner',
    marks: 3,
    title: 'Declare Typed Student Record',
    prompt: 'Complete the variable declarations so the program stores an integer ID, a floating-point GPA, and a single letter grade.',
    codeTemplate: `#include <iostream>
using namespace std;

int main() {
    ___0___ studentId = 1042;
    ___1___ gpa = 3.75;
    ___2___ letterGrade = 'A';
    cout << studentId << " " << gpa << " " << letterGrade;
    return 0;
}`,
    blanks: [
      { id: 'b0', hint: 'integer type', acceptedAnswers: ['int', 'long'] },
      { id: 'b1', hint: 'floating-point type', acceptedAnswers: ['double', 'float'] },
      { id: 'b2', hint: 'character type', acceptedAnswers: ['char'] },
    ],
    explanation:
      'Use int for whole numbers, double (or float) for decimal numbers, and char for single characters enclosed in single quotes.',
  },

  // =========================================================================
  // 2. OPERATORS AND EXPRESSIONS
  // =========================================================================
  {
    id: 'q-op-1',
    format: 'predict_output',
    topicId: 'operators_expressions',
    difficulty: 'Beginner',
    marks: 3,
    title: 'Integer Division and Remainder',
    prompt: 'Predict the exact output produced by this program.',
    code: `#include <iostream>
using namespace std;

int main() {
    int total = 23;
    int groupSize = 5;
    cout << total / groupSize << endl;
    cout << total % groupSize << endl;
    return 0;
}`,
    expectedOutput: `4\n3`,
    dryRunSteps: [
      { step: 1, line: '5-6', statement: 'int total = 23; int groupSize = 5;', variables: 'total=23, groupSize=5', output: '' },
      { step: 2, line: '7', statement: 'cout << total / groupSize << endl;', variables: '23 / 5 = 4 (truncated)', output: '4\\n' },
      { step: 3, line: '8', statement: 'cout << total % groupSize << endl;', variables: '23 % 5 = 3 (remainder)', output: '3\\n' },
    ],
    explanation:
      'When both operands of / are integers, C++ performs integer division and truncates the fractional remainder. The % operator returns the integer remainder.',
  },
  {
    id: 'q-op-2',
    format: 'guess_output',
    topicId: 'operators_expressions',
    difficulty: 'Advanced',
    marks: 4,
    title: 'Short-Circuit Logical Evaluation',
    prompt: 'Trace the logical operators and side effects carefully to determine the exact output.',
    code: `#include <iostream>
using namespace std;

int main() {
    int a = 0, b = 5;
    bool r1 = (a != 0) && (++b > 5);
    bool r2 = (a == 0) || (++b > 10);
    cout << r1 << " " << r2 << " " << b;
    return 0;
}`,
    expectedOutput: '0 1 5',
    dryRunSteps: [
      { step: 1, line: '5', statement: 'int a = 0, b = 5;', variables: 'a=0, b=5', output: '' },
      { step: 2, line: '6', statement: 'bool r1 = (a != 0) && (++b > 5);', variables: 'a!=0 is false -> RHS skipped! r1=false, b=5', output: '' },
      { step: 3, line: '7', statement: 'bool r2 = (a == 0) || (++b > 10);', variables: 'a==0 is true -> RHS skipped! r2=true, b=5', output: '' },
      { step: 4, line: '8', statement: 'cout << r1 << " " << r2 << " " << b;', variables: 'r1=0, r2=1, b=5', output: '0 1 5' },
    ],
    explanation:
      'Both && and || short-circuit. Because (a != 0) is false, ++b in r1 never executes. Because (a == 0) is true, ++b in r2 also never executes, leaving b at 5.',
  },
  {
    id: 'q-op-3',
    format: 'debug_code',
    topicId: 'operators_expressions',
    difficulty: 'Beginner',
    marks: 4,
    title: 'Fix Operator Precedence in Average Calculation',
    prompt:
      'The program below reads two integers a and b and is supposed to print their exact arithmetic mean (e.g., for 3 and 4, output 3.5). Fix the bug in the expression.',
    buggyCode: `#include <iostream>
using namespace std;

int main() {
    int a, b;
    cin >> a >> b;
    double avg = a + b / 2.0;
    cout << avg << endl;
    return 0;
}`,
    bugLineNumber: 7,
    bugSummary: 'Division (/) has higher precedence than addition (+), so b / 2.0 is evaluated before adding a.',
    correctedCode: `#include <iostream>
using namespace std;

int main() {
    int a, b;
    cin >> a >> b;
    double avg = (a + b) / 2.0;
    cout << avg << endl;
    return 0;
}`,
    testCases: [
      { id: 'tc-1', stdin: '3 4', expectedOutput: '3.5' },
      { id: 'tc-2', stdin: '10 20', expectedOutput: '15' },
      { id: 'tc-3', stdin: '7 2', expectedOutput: '4.5', isHidden: true },
    ],
    explanation:
      'Because / binds tighter than +, a + b / 2.0 computes a + (b / 2.0). Parentheses (a + b) / 2.0 ensure the sum is calculated first before dividing by 2.0.',
  },

  // =========================================================================
  // 3. TYPE CONVERSION
  // =========================================================================
  {
    id: 'q-conv-1',
    format: 'mcq',
    topicId: 'type_conversion',
    difficulty: 'Intermediate',
    marks: 2,
    title: 'Mixed-Type Arithmetic Promotion',
    prompt: 'What is the output of this C++ snippet?',
    code: `#include <iostream>
using namespace std;

int main() {
    int x = 5, y = 2;
    double res = static_cast<double>(x / y) + 0.5;
    cout << res;
    return 0;
}`,
    options: ['3', '2.5', '3.5', '2'],
    correctIndex: 1,
    optionExplanations: [
      'x / y is evaluated before static_cast<double> is applied.',
      'Correct. Integer division 5 / 2 yields 2 first; casting 2 to double gives 2.0, and 2.0 + 0.5 = 2.5.',
      'To get 3.5, x must be cast before dividing: static_cast<double>(x) / y.',
      'Adding 0.5 promotes the result to double 2.5.',
    ],
    explanation:
      'Casting the result of integer division (x / y) happens too late—truncation already occurred inside the parentheses.',
    conceptExample: `double a = static_cast<double>(5 / 2); // 2.0\ndouble b = static_cast<double>(5) / 2; // 2.5`,
  },
  {
    id: 'q-conv-2',
    format: 'true_false',
    topicId: 'type_conversion',
    difficulty: 'Beginner',
    marks: 3,
    title: 'Narrowing Assignment Truncation',
    prompt: 'Determine whether the following statement is True or False and explain why.',
    statement:
      'Assigning `double price = 9.99;` into `int rounded = price;` rounds `9.99` up to `10`.',
    correctAnswer: false,
    justificationKeywords: ['truncat', 'fraction', 'decimal', '9', 'toward zero', 'discard'],
    modelJustification:
      'False. Converting a double to an int truncates (discards) the fractional part toward zero rather than rounding, so rounded becomes 9.',
    explanation:
      'Implicit narrowing conversion from double to int always truncates the decimal digits rather than rounding to nearest.',
    conceptExample: `double d = 9.99;\nint n = d; // n is 9, not 10`,
  },
  {
    id: 'q-conv-3',
    format: 'predict_output',
    topicId: 'type_conversion',
    difficulty: 'Intermediate',
    marks: 3,
    title: 'Chained Implicit and Explicit Casts',
    prompt: 'Predict the output of the type conversions below.',
    code: `#include <iostream>
using namespace std;

int main() {
    double a = 7.8;
    int b = a;
    double c = b / 2;
    double d = b / 2.0;
    cout << b << " " << c << " " << d;
    return 0;
}`,
    expectedOutput: '7 3 3.5',
    dryRunSteps: [
      { step: 1, line: '5', statement: 'double a = 7.8;', variables: 'a=7.8', output: '' },
      { step: 2, line: '6', statement: 'int b = a;', variables: 'b=7 (truncated)', output: '' },
      { step: 3, line: '7', statement: 'double c = b / 2;', variables: '7 / 2 = 3 (int div), c=3.0', output: '' },
      { step: 4, line: '8', statement: 'double d = b / 2.0;', variables: '7 / 2.0 = 3.5, d=3.5', output: '' },
      { step: 5, line: '9', statement: 'cout << b << " " << c << " " << d;', variables: 'b=7, c=3, d=3.5', output: '7 3 3.5' },
    ],
    explanation:
      'b receives 7 by truncation. Then b / 2 performs integer division (3), whereas b / 2.0 promotes b to double and produces 3.5.',
  },

  // =========================================================================
  // 4. IF AND ELSE STATEMENTS
  // =========================================================================
  {
    id: 'q-if-1',
    format: 'debug_code',
    topicId: 'if_else',
    difficulty: 'Beginner',
    marks: 4,
    title: 'Assignment Inside If Condition',
    prompt:
      'This program checks whether an input integer x equals 10 and prints "Ten" or "Other". Currently it always prints "Ten". Fix the bug.',
    buggyCode: `#include <iostream>
using namespace std;

int main() {
    int x;
    cin >> x;
    if (x = 10) {
        cout << "Ten" << endl;
    } else {
        cout << "Other" << endl;
    }
    return 0;
}`,
    bugLineNumber: 7,
    bugSummary: 'Used assignment operator (=) instead of equality comparison (==) inside the if condition.',
    correctedCode: `#include <iostream>
using namespace std;

int main() {
    int x;
    cin >> x;
    if (x == 10) {
        cout << "Ten" << endl;
    } else {
        cout << "Other" << endl;
    }
    return 0;
}`,
    testCases: [
      { id: 'tc-1', stdin: '10', expectedOutput: 'Ten' },
      { id: 'tc-2', stdin: '5', expectedOutput: 'Other' },
      { id: 'tc-3', stdin: '0', expectedOutput: 'Other', isHidden: true },
    ],
    explanation:
      'if (x = 10) assigns 10 to x and evaluates to 10 (truthy). Replacing = with == compares x against 10 without mutating x.',
  },
  {
    id: 'q-if-2',
    format: 'code_arrangement',
    topicId: 'if_else',
    difficulty: 'Beginner',
    marks: 4,
    title: 'Arrange Even/Odd Classifier',
    prompt: 'Arrange the statements in the correct syntactic order to read an integer and print whether it is Even or Odd.',
    orderedLines: [
      'int n;',
      'cin >> n;',
      'if (n % 2 == 0) {',
      '    cout << "Even";',
      '} else {',
      '    cout << "Odd";',
      '}',
    ],
    initialOrder: [2, 0, 5, 1, 3, 6, 4],
    explanation:
      'First declare n and read input with cin >> n. Then evaluate (n % 2 == 0) to branch between printing "Even" and "Odd".',
  },
  {
    id: 'q-if-3',
    format: 'coding_challenge',
    topicId: 'if_else',
    difficulty: 'Intermediate',
    marks: 6,
    title: 'Leap Year Validator',
    prompt:
      'Write a C++ program that reads a positive integer year from standard input and prints "LEAP" if it is a leap year, or "COMMON" otherwise. A year is a leap year if it is divisible by 400, OR (divisible by 4 and not divisible by 100).',
    starterCode: `#include <iostream>
using namespace std;

int main() {
    int year;
    cin >> year;
    // Write your condition here

    return 0;
}`,
    sampleInput: '2024',
    sampleOutput: 'LEAP',
    constraints: '1 <= year <= 9999',
    referenceSolution: `#include <iostream>
using namespace std;

int main() {
    int year;
    cin >> year;
    if ((year % 400 == 0) || (year % 4 == 0 && year % 100 != 0)) {
        cout << "LEAP" << endl;
    } else {
        cout << "COMMON" << endl;
    }
    return 0;
}`,
    testCases: [
      { id: 'tc-1', stdin: '2024', expectedOutput: 'LEAP' },
      { id: 'tc-2', stdin: '1900', expectedOutput: 'COMMON' },
      { id: 'tc-3', stdin: '2000', expectedOutput: 'LEAP', isHidden: true },
      { id: 'tc-4', stdin: '2023', expectedOutput: 'COMMON', isHidden: true },
    ],
    explanation:
      'Century years like 1900 are divisible by 4 and 100, so they are NOT leap years unless also divisible by 400 (like 2000).',
  },

  // =========================================================================
  // 5. NESTED CONDITIONS
  // =========================================================================
  {
    id: 'q-nestif-1',
    format: 'guess_output',
    topicId: 'nested_conditions',
    difficulty: 'Intermediate',
    marks: 4,
    title: 'Dangling Else Association',
    prompt: 'Carefully trace which `if` owns the `else` clause when braces are omitted.',
    code: `#include <iostream>
using namespace std;

int main() {
    int a = 5, b = 12;
    if (a > 10)
        if (b > 10)
            cout << "X";
    else
        cout << "Y";
    cout << "Z";
    return 0;
}`,
    expectedOutput: 'Z',
    dryRunSteps: [
      { step: 1, line: '5', statement: 'int a = 5, b = 12;', variables: 'a=5, b=12', output: '' },
      { step: 2, line: '6', statement: 'if (a > 10)', variables: '5 > 10 is false', output: '' },
      { step: 3, line: '7-10', statement: 'Inner if-else skipped completely', variables: 'else belongs to inner if(b>10)', output: '' },
      { step: 4, line: '11', statement: 'cout << "Z";', variables: 'a=5, b=12', output: 'Z' },
    ],
    explanation:
      'Despite the misleading indentation, C++ binds `else` to the nearest unmatched `if` (`if (b > 10)`). Since the outer `if (a > 10)` is false, the entire inner `if-else` is skipped and only `Z` prints.',
  },
  {
    id: 'q-nestif-2',
    format: 'mcq',
    topicId: 'nested_conditions',
    difficulty: 'Intermediate',
    marks: 2,
    title: 'Safe Nested Guard Check',
    prompt: 'Why is a nested condition (or short-circuit &&) preferred when checking `total / count > 50`?',
    options: [
      'It makes the CPU execute floating-point division faster',
      'It prevents division by zero if count == 0',
      'C++ requires every if statement to contain another if',
      'It automatically converts int to double',
    ],
    correctIndex: 1,
    optionExplanations: [
      'Guarding does not alter hardware division speed.',
      'Correct. Checking `if (count != 0)` before `if (total / count > 50)` ensures division by zero never occurs.',
      'Nested ifs are optional.',
      'Conditional guards do not change operand types.',
    ],
    explanation:
      'Evaluating `total / count` when `count == 0` causes undefined behavior / runtime crash. An outer guard ensures the inner division only runs for valid non-zero divisors.',
  },
  {
    id: 'q-nestif-3',
    format: 'coding_challenge',
    topicId: 'nested_conditions',
    difficulty: 'Advanced',
    marks: 6,
    title: 'Triangle Classification',
    prompt:
      'Read three integer side lengths a, b, c. First validate if they can form a triangle (sum of any two sides > third side, all > 0). If invalid, print "INVALID". If valid, print "EQUILATERAL", "ISOSCELES", or "SCALENE".',
    starterCode: `#include <iostream>
using namespace std;

int main() {
    int a, b, c;
    cin >> a >> b >> c;
    // Classify triangle

    return 0;
}`,
    sampleInput: '5 5 8',
    sampleOutput: 'ISOSCELES',
    constraints: '-100 <= a, b, c <= 1000',
    referenceSolution: `#include <iostream>
using namespace std;

int main() {
    int a, b, c;
    cin >> a >> b >> c;
    if (a > 0 && b > 0 && c > 0 && a + b > c && a + c > b && b + c > a) {
        if (a == b && b == c) {
            cout << "EQUILATERAL" << endl;
        } else if (a == b || b == c || a == c) {
            cout << "ISOSCELES" << endl;
        } else {
            cout << "SCALENE" << endl;
        }
    } else {
        cout << "INVALID" << endl;
    }
    return 0;
}`,
    testCases: [
      { id: 'tc-1', stdin: '5 5 8', expectedOutput: 'ISOSCELES' },
      { id: 'tc-2', stdin: '4 4 4', expectedOutput: 'EQUILATERAL' },
      { id: 'tc-3', stdin: '1 2 3', expectedOutput: 'INVALID', isHidden: true },
      { id: 'tc-4', stdin: '3 4 5', expectedOutput: 'SCALENE', isHidden: true },
    ],
    explanation:
      'Use an outer condition to verify the triangle inequality (and positive lengths) before nesting the equality checks.',
  },

  // =========================================================================
  // 6. SWITCH STATEMENTS
  // =========================================================================
  {
    id: 'q-sw-1',
    format: 'guess_output',
    topicId: 'switch_statements',
    difficulty: 'Intermediate',
    marks: 4,
    title: 'Switch Fall-Through Execution',
    prompt: 'Trace the switch statement when `break` is omitted from some cases.',
    code: `#include <iostream>
using namespace std;

int main() {
    int code = 2;
    int total = 0;
    switch (code) {
        case 1: total += 10;
        case 2: total += 20;
        case 3: total += 30; break;
        default: total += 5;
    }
    cout << total;
    return 0;
}`,
    expectedOutput: '50',
    dryRunSteps: [
      { step: 1, line: '5-6', statement: 'int code = 2, total = 0;', variables: 'code=2, total=0', output: '' },
      { step: 2, line: '9', statement: 'case 2: total += 20;', variables: 'total=20 (no break -> fall through)', output: '' },
      { step: 3, line: '10', statement: 'case 3: total += 30; break;', variables: 'total=50, then break exits switch', output: '' },
      { step: 4, line: '13', statement: 'cout << total;', variables: 'total=50', output: '50' },
    ],
    explanation:
      'Execution jumps to `case 2`, adds 20, falls through into `case 3` (adding 30), and stops at `break` before reaching `default`.',
  },
  {
    id: 'q-sw-2',
    format: 'true_false',
    topicId: 'switch_statements',
    difficulty: 'Beginner',
    marks: 3,
    title: 'Switch Expression Data Types',
    prompt: 'Evaluate the statement and provide a concise justification.',
    statement:
      'In C++, a `switch` statement can directly switch on a `double` variable such as `switch (gpa) { case 3.5: ... }`.',
    correctAnswer: false,
    justificationKeywords: ['integral', 'integer', 'char', 'enum', 'float', 'double', 'not allowed'],
    modelJustification:
      'False. C++ switch statements only accept integral, char, or enum types; floating-point types like double and float are not permitted.',
    explanation:
      'switch requires an integral or enumeration type because case labels are matched using exact integral jump values, not floating-point approximations.',
  },
  {
    id: 'q-sw-3',
    format: 'fill_blanks',
    topicId: 'switch_statements',
    difficulty: 'Beginner',
    marks: 3,
    title: 'Complete Grade Dispatcher',
    prompt: 'Fill in the missing keywords in this switch statement.',
    codeTemplate: `#include <iostream>
using namespace std;

int main() {
    char g = 'B';
    ___0___ (g) {
        ___1___ 'A': cout << "Excellent"; break;
        case 'B': cout << "Good"; ___2___;
        ___3___: cout << "Review";
    }
    return 0;
}`,
    blanks: [
      { id: 'b0', hint: 'dispatch keyword', acceptedAnswers: ['switch'] },
      { id: 'b1', hint: 'branch label keyword', acceptedAnswers: ['case'] },
      { id: 'b2', hint: 'prevent fall-through', acceptedAnswers: ['break'] },
      { id: 'b3', hint: 'fallback branch keyword', acceptedAnswers: ['default'] },
    ],
    explanation:
      'A standard switch block uses switch(expr), case labels, break to prevent fall-through, and default for unmatched values.',
  },

  // =========================================================================
  // 7. TERNARY OPERATORS
  // =========================================================================
  {
    id: 'q-tern-1',
    format: 'guess_output',
    topicId: 'ternary_operators',
    difficulty: 'Advanced',
    marks: 4,
    title: 'Nested Right-Associative Ternary',
    prompt: 'Evaluate the nested ternary expression carefully and predict the output.',
    code: `#include <iostream>
using namespace std;

int main() {
    int x = 10, y = 20;
    int res = (x > 15) ? 100 : (y < 25 ? 200 : 300);
    cout << res;
    return 0;
}`,
    expectedOutput: '200',
    dryRunSteps: [
      { step: 1, line: '5', statement: 'int x = 10, y = 20;', variables: 'x=10, y=20', output: '' },
      { step: 2, line: '6', statement: 'x > 15 -> false', variables: 'evaluates else branch (y < 25 ? 200 : 300)', output: '' },
      { step: 3, line: '6', statement: 'y < 25 -> true', variables: 'res=200', output: '' },
      { step: 4, line: '7', statement: 'cout << res;', variables: 'res=200', output: '200' },
    ],
    explanation:
      'Since x > 15 is false, the outer ternary selects its third operand: `(y < 25 ? 200 : 300)`. Because 20 < 25 is true, it yields 200.',
  },
  {
    id: 'q-tern-2',
    format: 'mcq',
    topicId: 'ternary_operators',
    difficulty: 'Intermediate',
    marks: 2,
    title: 'Ternary Inside Output Streams',
    prompt: 'Why should `(a > b ? a : b)` be parenthesized inside `cout << (a > b ? a : b);`?',
    options: [
      'Ternary expressions cannot return integers without parentheses',
      'The stream insertion operator << has higher precedence than ?:',
      'cout rejects expressions containing colons',
      'Parentheses force pass-by-reference',
    ],
    correctIndex: 1,
    optionExplanations: [
      'Ternary expressions return values directly.',
      'Correct. << has higher precedence than ?:, so without parentheses `cout << a > b ? ...` fails to compile.',
      'Colons are valid inside ternary expressions.',
      'Parentheses only group precedence, not reference semantics.',
    ],
    explanation:
      'Because operator << binds tighter than ?:, `cout << a > b ? a : b` is parsed as `(cout << a) > b`, causing a type error.',
  },
  {
    id: 'q-tern-3',
    format: 'coding_challenge',
    topicId: 'ternary_operators',
    difficulty: 'Beginner',
    marks: 5,
    title: 'Absolute Difference Using Conditional Logic',
    prompt:
      'Read two integers a and b and print their non-negative absolute difference |a - b|.',
    starterCode: `#include <iostream>
using namespace std;

int main() {
    int a, b;
    cin >> a >> b;
    int diff = (a > b) ? (a - b) : (b - a);
    cout << diff << endl;
    return 0;
}`,
    sampleInput: '12 19',
    sampleOutput: '7',
    constraints: '-10000 <= a, b <= 10000',
    referenceSolution: `#include <iostream>
using namespace std;

int main() {
    int a, b;
    cin >> a >> b;
    int diff = (a > b) ? (a - b) : (b - a);
    cout << diff << endl;
    return 0;
}`,
    testCases: [
      { id: 'tc-1', stdin: '12 19', expectedOutput: '7' },
      { id: 'tc-2', stdin: '25 10', expectedOutput: '15' },
      { id: 'tc-3', stdin: '-4 5', expectedOutput: '9', isHidden: true },
    ],
    explanation:
      'The ternary expression `(a > b) ? (a - b) : (b - a)` guarantees the smaller value is always subtracted from the larger value.',
  },

  // =========================================================================
  // 8. FOR LOOPS
  // =========================================================================
  {
    id: 'q-for-1',
    format: 'predict_output',
    topicId: 'for_loops',
    difficulty: 'Beginner',
    marks: 3,
    title: 'Step-by-Two For Loop Trace',
    prompt: 'Predict the exact output printed by this for loop.',
    code: `#include <iostream>
using namespace std;

int main() {
    int sum = 0;
    for (int i = 2; i <= 8; i += 2) {
        sum += i;
    }
    cout << sum;
    return 0;
}`,
    expectedOutput: '20',
    dryRunSteps: [
      { step: 1, line: '6', statement: 'i = 2 (2 <= 8 true)', variables: 'i=2, sum=2', output: '' },
      { step: 2, line: '6', statement: 'i = 4 (4 <= 8 true)', variables: 'i=4, sum=6', output: '' },
      { step: 3, line: '6', statement: 'i = 6 (6 <= 8 true)', variables: 'i=6, sum=12', output: '' },
      { step: 4, line: '6', statement: 'i = 8 (8 <= 8 true)', variables: 'i=8, sum=20', output: '' },
      { step: 5, line: '6', statement: 'i = 10 (10 <= 8 false -> exit)', variables: 'sum=20', output: '20' },
    ],
    explanation: 'The loop adds even integers 2 + 4 + 6 + 8 = 20.',
  },
  {
    id: 'q-for-2',
    format: 'debug_code',
    topicId: 'for_loops',
    difficulty: 'Intermediate',
    marks: 4,
    title: 'Fix Semicolon Trap on For Loop',
    prompt:
      'This program should compute and print the factorial of n (n!). Right now it produces an incorrect value for n > 1. Find and fix the bug.',
    buggyCode: `#include <iostream>
using namespace std;

int main() {
    int n;
    cin >> n;
    int fact = 1;
    int i;
    for (i = 1; i <= n; i++); {
        fact *= i;
    }
    cout << fact << endl;
    return 0;
}`,
    bugLineNumber: 9,
    bugSummary: 'Stray semicolon immediately after the for(...) header creates an empty loop body, causing fact *= i to run only once with i = n + 1.',
    correctedCode: `#include <iostream>
using namespace std;

int main() {
    int n;
    cin >> n;
    int fact = 1;
    int i;
    for (i = 1; i <= n; i++) {
        fact *= i;
    }
    cout << fact << endl;
    return 0;
}`,
    testCases: [
      { id: 'tc-1', stdin: '5', expectedOutput: '120' },
      { id: 'tc-2', stdin: '1', expectedOutput: '1' },
      { id: 'tc-3', stdin: '0', expectedOutput: '1', isHidden: true },
      { id: 'tc-4', stdin: '6', expectedOutput: '720', isHidden: true },
    ],
    explanation:
      'A trailing semicolon after `for (...)` terminates the loop body with an empty statement. Removing it connects the `{ fact *= i; }` block to the loop.',
  },
  {
    id: 'q-for-3',
    format: 'fill_blanks',
    topicId: 'for_loops',
    difficulty: 'Intermediate',
    marks: 3,
    title: 'Reverse Countdown Loop',
    prompt: 'Fill in the loop header blanks so it prints `5 4 3 2 1 `.',
    codeTemplate: `#include <iostream>
using namespace std;

int main() {
    for (int i = ___0___; ___1___; ___2___) {
        cout << i << " ";
    }
    return 0;
}`,
    blanks: [
      { id: 'b0', hint: 'starting value', acceptedAnswers: ['5'] },
      { id: 'b1', hint: 'continuation condition', acceptedAnswers: ['i >= 1', 'i>=1', 'i > 0', 'i>0'] },
      { id: 'b2', hint: 'decrement step', acceptedAnswers: ['i--', '--i', 'i -= 1', 'i-=1', 'i = i - 1'] },
    ],
    explanation: 'Initialize i at 5, loop while i >= 1 (or i > 0), and decrement i on each iteration.',
  },

  // =========================================================================
  // 9. WHILE AND DO-WHILE LOOPS
  // =========================================================================
  {
    id: 'q-while-1',
    format: 'true_false',
    topicId: 'while_do_while',
    difficulty: 'Beginner',
    marks: 3,
    title: 'Minimum Executions of Do-While',
    prompt: 'Evaluate this statement and explain your reasoning.',
    statement:
      'A `do-while` loop always executes its body at least once, even if the loop condition is initially false.',
    correctAnswer: true,
    justificationKeywords: ['post-test', 'exit', 'after', 'once', 'condition', 'body'],
    modelJustification:
      'True. A do-while loop is exit-controlled: the body executes first and the condition is evaluated afterward, guaranteeing at least one execution.',
    explanation:
      'Unlike while (entry-controlled), do-while checks its boolean expression at the bottom of the loop after the first pass completes.',
  },
  {
    id: 'q-while-2',
    format: 'predict_output',
    topicId: 'while_do_while',
    difficulty: 'Intermediate',
    marks: 3,
    title: 'Digit Sum Extraction Loop',
    prompt: 'Trace the integer division and modulo operations to predict the output.',
    code: `#include <iostream>
using namespace std;

int main() {
    int n = 4729;
    int sum = 0;
    while (n > 0) {
        sum += n % 10;
        n /= 10;
    }
    cout << sum;
    return 0;
}`,
    expectedOutput: '22',
    dryRunSteps: [
      { step: 1, line: '8-9', statement: 'n=4729 -> 4729%10=9, n=472', variables: 'sum=9, n=472', output: '' },
      { step: 2, line: '8-9', statement: 'n=472 -> 472%10=2, n=47', variables: 'sum=11, n=47', output: '' },
      { step: 3, line: '8-9', statement: 'n=47 -> 47%10=7, n=4', variables: 'sum=18, n=4', output: '' },
      { step: 4, line: '8-9', statement: 'n=4 -> 4%10=4, n=0', variables: 'sum=22, n=0', output: '' },
      { step: 5, line: '11', statement: 'cout << sum;', variables: 'sum=22', output: '22' },
    ],
    explanation: '9 + 2 + 7 + 4 = 22. Each pass extracts the units digit with % 10 and drops it with /= 10.',
  },
  {
    id: 'q-while-3',
    format: 'coding_challenge',
    topicId: 'while_do_while',
    difficulty: 'Intermediate',
    marks: 6,
    title: 'Reverse an Integer',
    prompt:
      'Read a non-negative integer n and print its digits in reverse order as an integer (e.g., 1230 becomes 321, 504 becomes 405, 0 becomes 0).',
    starterCode: `#include <iostream>
using namespace std;

int main() {
    int n;
    cin >> n;
    // Reverse digits

    return 0;
}`,
    sampleInput: '1234',
    sampleOutput: '4321',
    constraints: '0 <= n <= 1000000',
    referenceSolution: `#include <iostream>
using namespace std;

int main() {
    int n;
    cin >> n;
    int rev = 0;
    do {
        rev = rev * 10 + (n % 10);
        n /= 10;
    } while (n > 0);
    cout << rev << endl;
    return 0;
}`,
    testCases: [
      { id: 'tc-1', stdin: '1234', expectedOutput: '4321' },
      { id: 'tc-2', stdin: '1200', expectedOutput: '21' },
      { id: 'tc-3', stdin: '0', expectedOutput: '0', isHidden: true },
      { id: 'tc-4', stdin: '509', expectedOutput: '905', isHidden: true },
    ],
    explanation: 'Multiply `rev` by 10 and add `n % 10` in a loop while stripping the last digit of `n`.',
  },

  // =========================================================================
  // 10. NESTED LOOPS
  // =========================================================================
  {
    id: 'q-nestloop-1',
    format: 'predict_output',
    topicId: 'nested_loops',
    difficulty: 'Intermediate',
    marks: 4,
    title: 'Numeric Right Triangle Pattern',
    prompt: 'Predict the multiline output of this nested loop.',
    code: `#include <iostream>
using namespace std;

int main() {
    for (int i = 1; i <= 3; i++) {
        for (int j = 1; j <= i; j++) {
            cout << j;
        }
        cout << endl;
    }
    return 0;
}`,
    expectedOutput: `1\n12\n123`,
    dryRunSteps: [
      { step: 1, line: '5-8', statement: 'i=1 -> j runs 1..1', variables: 'i=1, j=1', output: '1\\n' },
      { step: 2, line: '5-8', statement: 'i=2 -> j runs 1..2', variables: 'i=2, j=1,2', output: '12\\n' },
      { step: 3, line: '5-8', statement: 'i=3 -> j runs 1..3', variables: 'i=3, j=1,2,3', output: '123\\n' },
    ],
    explanation: 'The outer loop controls row number i (1..3), and the inner loop prints digits from 1 up to i on each line.',
  },
  {
    id: 'q-nestloop-2',
    format: 'guess_output',
    topicId: 'nested_loops',
    difficulty: 'Advanced',
    marks: 4,
    title: 'Dependent Inner Bound Counter',
    prompt: 'Count carefully how many times `count++` executes.',
    code: `#include <iostream>
using namespace std;

int main() {
    int count = 0;
    for (int i = 0; i < 4; i++) {
        for (int j = i; j < 4; j++) {
            count++;
        }
    }
    cout << count;
    return 0;
}`,
    expectedOutput: '10',
    dryRunSteps: [
      { step: 1, line: '6-8', statement: 'i=0 -> j=0,1,2,3 (4 iterations)', variables: 'count=4', output: '' },
      { step: 2, line: '6-8', statement: 'i=1 -> j=1,2,3 (3 iterations)', variables: 'count=7', output: '' },
      { step: 3, line: '6-8', statement: 'i=2 -> j=2,3 (2 iterations)', variables: 'count=9', output: '' },
      { step: 4, line: '6-8', statement: 'i=3 -> j=3 (1 iteration)', variables: 'count=10', output: '' },
      { step: 5, line: '11', statement: 'cout << count;', variables: 'count=10', output: '10' },
    ],
    explanation: 'Total iterations = 4 + 3 + 2 + 1 = 10.',
  },
  {
    id: 'q-nestloop-3',
    format: 'code_arrangement',
    topicId: 'nested_loops',
    difficulty: 'Intermediate',
    marks: 4,
    title: 'Arrange 3x3 Grid Printer',
    prompt: 'Order the statements to print a 3x3 grid of `#` characters separated by newlines.',
    orderedLines: [
      'for (int r = 0; r < 3; r++) {',
      '    for (int c = 0; c < 3; c++) {',
      '        cout << "#";',
      '    }',
      '    cout << endl;',
      '}',
    ],
    initialOrder: [4, 1, 0, 3, 2, 5],
    explanation:
      'The outer loop iterates over rows, the inner loop prints 3 `#` characters, and `cout << endl;` runs once per row after the inner loop closes.',
  },

  // =========================================================================
  // 11. BREAK AND CONTINUE
  // =========================================================================
  {
    id: 'q-bc-1',
    format: 'guess_output',
    topicId: 'break_continue',
    difficulty: 'Intermediate',
    marks: 4,
    title: 'Break Inside Inner Loop Only',
    prompt: 'Predict the output when `break` triggers inside a nested loop.',
    code: `#include <iostream>
using namespace std;

int main() {
    for (int i = 1; i <= 3; i++) {
        for (int j = 1; j <= 3; j++) {
            if (j == 2) break;
            cout << i << j << " ";
        }
    }
    return 0;
}`,
    expectedOutput: '11 21 31',
    dryRunSteps: [
      { step: 1, line: '6-9', statement: 'i=1, j=1 -> prints 11; j=2 -> breaks inner loop', variables: 'i=1', output: '11 ' },
      { step: 2, line: '6-9', statement: 'i=2, j=1 -> prints 21; j=2 -> breaks inner loop', variables: 'i=2', output: '11 21 ' },
      { step: 3, line: '6-9', statement: 'i=3, j=1 -> prints 31; j=2 -> breaks inner loop', variables: 'i=3', output: '11 21 31 ' },
    ],
    explanation:
      '`break` exits only the innermost enclosing loop (`for j`), so the outer loop continues for i = 1, 2, and 3.',
  },
  {
    id: 'q-bc-2',
    format: 'debug_code',
    topicId: 'break_continue',
    difficulty: 'Advanced',
    marks: 5,
    title: 'Fix Infinite Continue Loop',
    prompt:
      'This program intends to print odd numbers from 1 up to n using a while loop, but enters an infinite loop whenever an even number is encountered. Fix the bug.',
    buggyCode: `#include <iostream>
using namespace std;

int main() {
    int n;
    cin >> n;
    int i = 1;
    while (i <= n) {
        if (i % 2 == 0) {
            continue;
        }
        cout << i << " ";
        i++;
    }
    return 0;
}`,
    bugLineNumber: 10,
    bugSummary: '`continue` jumps back to `while (i <= n)` before `i++` executes, causing `i = 2` to loop forever.',
    correctedCode: `#include <iostream>
using namespace std;

int main() {
    int n;
    cin >> n;
    int i = 1;
    while (i <= n) {
        if (i % 2 == 0) {
            i++;
            continue;
        }
        cout << i << " ";
        i++;
    }
    return 0;
}`,
    testCases: [
      { id: 'tc-1', stdin: '6', expectedOutput: '1 3 5' },
      { id: 'tc-2', stdin: '1', expectedOutput: '1' },
      { id: 'tc-3', stdin: '8', expectedOutput: '1 3 5 7', isHidden: true },
    ],
    explanation:
      'In a while loop, `continue` skips directly to the condition check. Incrementing `i++` before `continue` prevents stalling on the even value.',
  },
  {
    id: 'q-bc-3',
    format: 'mcq',
    topicId: 'break_continue',
    difficulty: 'Beginner',
    marks: 2,
    title: 'Continue Target in For Loops',
    prompt: 'In a C++ `for (init; cond; update)` loop, where does `continue;` transfer control?',
    options: [
      'Back to the init statement',
      'Directly to the update expression, then to cond',
      'Out of the entire for loop',
      'To the line immediately following the loop',
    ],
    correctIndex: 1,
    optionExplanations: [
      'init runs only once before the loop starts.',
      'Correct. In a for loop, continue runs the update clause first and then re-evaluates cond.',
      'Exiting the loop is done by break, not continue.',
      'That describes break, not continue.',
    ],
    explanation:
      'Unlike while loops, for loops always execute their update expression after `continue` before testing the loop condition again.',
  },

  // =========================================================================
  // 12. PREFIX AND POSTFIX INCREMENT
  // =========================================================================
  {
    id: 'q-inc-1',
    format: 'guess_output',
    topicId: 'prefix_postfix',
    difficulty: 'Intermediate',
    marks: 4,
    title: 'Prefix vs Postfix Evaluation Order',
    prompt: 'Determine the exact values printed for x, y, and z.',
    code: `#include <iostream>
using namespace std;

int main() {
    int x = 4;
    int y = ++x * 2;
    int z = x++ * 2;
    cout << x << " " << y << " " << z;
    return 0;
}`,
    expectedOutput: '6 10 10',
    dryRunSteps: [
      { step: 1, line: '5', statement: 'int x = 4;', variables: 'x=4', output: '' },
      { step: 2, line: '6', statement: 'int y = ++x * 2;', variables: 'x becomes 5 first, y = 5*2 = 10', output: '' },
      { step: 3, line: '7', statement: 'int z = x++ * 2;', variables: 'uses x=5 (z = 5*2 = 10), then x becomes 6', output: '' },
      { step: 4, line: '8', statement: 'cout << x << " " << y << " " << z;', variables: 'x=6, y=10, z=10', output: '6 10 10' },
    ],
    explanation: '++x increments before multiplying (5*2=10). x++ multiplies with 5 (5*2=10) and then increments x to 6.',
  },
  {
    id: 'q-inc-2',
    format: 'mcq',
    topicId: 'prefix_postfix',
    difficulty: 'Intermediate',
    marks: 2,
    title: 'Postfix While Loop Condition',
    prompt: 'What does this loop print?',
    code: `#include <iostream>
using namespace std;

int main() {
    int i = 0;
    while (i++ < 3) {
        cout << i;
    }
    return 0;
}`,
    options: ['012', '123', '0123', '1234'],
    correctIndex: 1,
    optionExplanations: [
      'i++ increments i immediately after comparing, so inside the body i is already 1, 2, 3.',
      'Correct. Checks 0<3 (prints 1), 1<3 (prints 2), 2<3 (prints 3), then 3<3 fails.',
      'Only 3 iterations pass the < 3 check.',
      'When i is 3, 3 < 3 is false so the body does not run.',
    ],
    explanation:
      'Postfix `i++ < 3` compares the old value of i against 3, and then increments i before entering the loop body.',
  },
  {
    id: 'q-inc-3',
    format: 'true_false',
    topicId: 'prefix_postfix',
    difficulty: 'Advanced',
    marks: 3,
    title: 'Lvalue Result of Prefix vs Postfix',
    prompt: 'Evaluate the statement and provide a clear technical justification.',
    statement:
      'In C++, `(++x) = 10;` is valid syntax because prefix increment returns a modifiable lvalue reference, whereas `(x++) = 10;` is invalid.',
    correctAnswer: true,
    justificationKeywords: ['lvalue', 'rvalue', 'temporary', 'copy', 'reference', 'prefix'],
    modelJustification:
      'True. Prefix ++x modifies x and returns a reference to x (an lvalue), whereas postfix x++ returns a temporary copy of the old value (an rvalue) that cannot be assigned to.',
    explanation:
      'Prefix increment yields the incremented object itself (lvalue); postfix increment yields a temporary prvalue representing the previous state.',
  },

  // =========================================================================
  // 13. FUNCTIONS
  // =========================================================================
  {
    id: 'q-fn-1',
    format: 'predict_output',
    topicId: 'functions',
    difficulty: 'Intermediate',
    marks: 4,
    title: 'Pass-by-Value vs Pass-by-Reference',
    prompt: 'Trace how pass-by-value and pass-by-reference affect variables in main().',
    code: `#include <iostream>
using namespace std;

void update(int a, int& b) {
    a += 10;
    b += 10;
}

int main() {
    int x = 5, y = 5;
    update(x, y);
    cout << x << " " << y;
    return 0;
}`,
    expectedOutput: '5 15',
    dryRunSteps: [
      { step: 1, line: '10', statement: 'int x = 5, y = 5;', variables: 'main: x=5, y=5', output: '' },
      { step: 2, line: '11', statement: 'update(x, y);', variables: 'a=5 (copy of x), b aliases main::y', output: '' },
      { step: 3, line: '5-6', statement: 'a += 10; b += 10;', variables: 'a=15 (local), main::y=15', output: '' },
      { step: 4, line: '12', statement: 'cout << x << " " << y;', variables: 'x=5, y=15', output: '5 15' },
    ],
    explanation:
      'Parameter `a` is passed by value, so changes stay local. Parameter `b` is a reference (`int&`), modifying `y` directly in main().',
  },
  {
    id: 'q-fn-2',
    format: 'debug_code',
    topicId: 'functions',
    difficulty: 'Intermediate',
    marks: 4,
    title: 'Fix Swap Function Using References',
    prompt:
      'The `swapValues` function below fails to swap the two integers in `main()`. Fix the function signature so the input numbers are printed in swapped order.',
    buggyCode: `#include <iostream>
using namespace std;

void swapValues(int a, int b) {
    int temp = a;
    a = b;
    b = temp;
}

int main() {
    int x, y;
    cin >> x >> y;
    swapValues(x, y);
    cout << x << " " << y << endl;
    return 0;
}`,
    bugLineNumber: 4,
    bugSummary: 'Parameters `a` and `b` are passed by value, so only local copies are swapped.',
    correctedCode: `#include <iostream>
using namespace std;

void swapValues(int& a, int& b) {
    int temp = a;
    a = b;
    b = temp;
}

int main() {
    int x, y;
    cin >> x >> y;
    swapValues(x, y);
    cout << x << " " << y << endl;
    return 0;
}`,
    testCases: [
      { id: 'tc-1', stdin: '10 25', expectedOutput: '25 10' },
      { id: 'tc-2', stdin: '-3 7', expectedOutput: '7 -3' },
      { id: 'tc-3', stdin: '99 0', expectedOutput: '0 99', isHidden: true },
    ],
    explanation: 'Adding `&` (`int& a, int& b`) passes both arguments by reference so `main` variables are swapped.',
  },
  {
    id: 'q-fn-3',
    format: 'coding_challenge',
    topicId: 'functions',
    difficulty: 'Intermediate',
    marks: 6,
    title: 'Prime Number Checker Function',
    prompt:
      'Implement a function `bool isPrime(int n)` and call it from `main()` after reading an integer `n`. Print "PRIME" if `n` is prime, or "NOT PRIME" otherwise.',
    starterCode: `#include <iostream>
using namespace std;

bool isPrime(int n) {
    // Return true if n is prime, false otherwise

}

int main() {
    int n;
    cin >> n;
    if (isPrime(n)) {
        cout << "PRIME" << endl;
    } else {
        cout << "NOT PRIME" << endl;
    }
    return 0;
}`,
    sampleInput: '17',
    sampleOutput: 'PRIME',
    constraints: '0 <= n <= 100000',
    referenceSolution: `#include <iostream>
using namespace std;

bool isPrime(int n) {
    if (n <= 1) return false;
    for (int i = 2; i * i <= n; i++) {
        if (n % i == 0) return false;
    }
    return true;
}

int main() {
    int n;
    cin >> n;
    if (isPrime(n)) {
        cout << "PRIME" << endl;
    } else {
        cout << "NOT PRIME" << endl;
    }
    return 0;
}`,
    testCases: [
      { id: 'tc-1', stdin: '17', expectedOutput: 'PRIME' },
      { id: 'tc-2', stdin: '1', expectedOutput: 'NOT PRIME' },
      { id: 'tc-3', stdin: '2', expectedOutput: 'PRIME', isHidden: true },
      { id: 'tc-4', stdin: '49', expectedOutput: 'NOT PRIME', isHidden: true },
    ],
    explanation: 'Numbers <= 1 are not prime. Checking divisors from 2 up to sqrt(n) (`i * i <= n`) efficiently detects composite numbers.',
  },

  // =========================================================================
  // 14. ARRAYS
  // =========================================================================
  {
    id: 'q-arr-1',
    format: 'debug_code',
    topicId: 'arrays',
    difficulty: 'Intermediate',
    marks: 4,
    title: 'Fix Off-by-One Array Bounds Bug',
    prompt:
      'This program reads 5 integers into an array and prints their sum. Currently it causes an out-of-bounds runtime error on index 5. Fix the loop bounds.',
    buggyCode: `#include <iostream>
using namespace std;

int main() {
    int arr[5];
    int sum = 0;
    for (int i = 0; i <= 5; i++) {
        cin >> arr[i];
        sum += arr[i];
    }
    cout << sum << endl;
    return 0;
}`,
    bugLineNumber: 7,
    bugSummary: 'Loop condition `i <= 5` attempts to access `arr[5]`, which is out of bounds for a 5-element array (valid indices 0..4).',
    correctedCode: `#include <iostream>
using namespace std;

int main() {
    int arr[5];
    int sum = 0;
    for (int i = 0; i < 5; i++) {
        cin >> arr[i];
        sum += arr[i];
    }
    cout << sum << endl;
    return 0;
}`,
    testCases: [
      { id: 'tc-1', stdin: '1 2 3 4 5', expectedOutput: '15' },
      { id: 'tc-2', stdin: '10 -2 8 4 0', expectedOutput: '20' },
      { id: 'tc-3', stdin: '7 7 7 7 7', expectedOutput: '35', isHidden: true },
    ],
    explanation: 'Because C++ arrays are 0-indexed, an array of length 5 spans indices 0 to 4 (`i < 5`).',
  },
  {
    id: 'q-arr-2',
    format: 'predict_output',
    topicId: 'arrays',
    difficulty: 'Intermediate',
    marks: 3,
    title: 'Partial Array Initialization',
    prompt: 'Predict the output when fewer initializers than the array size are provided.',
    code: `#include <iostream>
using namespace std;

int main() {
    int a[5] = {3, 7};
    int s = 0;
    for (int i = 0; i < 5; i++) {
        s += a[i];
    }
    cout << a[3] << " " << s;
    return 0;
}`,
    expectedOutput: '0 10',
    dryRunSteps: [
      { step: 1, line: '5', statement: 'int a[5] = {3, 7};', variables: 'a = {3, 7, 0, 0, 0}', output: '' },
      { step: 2, line: '7-9', statement: 'sum all 5 elements', variables: 's = 3+7+0+0+0 = 10', output: '' },
      { step: 3, line: '10', statement: 'cout << a[3] << " " << s;', variables: 'a[3]=0, s=10', output: '0 10' },
    ],
    explanation:
      'When an array has an explicit brace initializer list, any remaining unspecified elements are automatically zero-initialized.',
  },
  {
    id: 'q-arr-3',
    format: 'coding_challenge',
    topicId: 'arrays',
    difficulty: 'Intermediate',
    marks: 6,
    title: 'Second Largest Element in Array',
    prompt:
      'Read an integer N (2 <= N <= 50), followed by N distinct integers. Print the second largest integer among them.',
    starterCode: `#include <iostream>
using namespace std;

int main() {
    int n;
    cin >> n;
    int arr[50];
    for (int i = 0; i < n; i++) {
        cin >> arr[i];
    }
    // Find and print second largest

    return 0;
}`,
    sampleInput: '5\n12 35 1 10 34',
    sampleOutput: '34',
    constraints: '2 <= N <= 50, all elements distinct',
    referenceSolution: `#include <iostream>
using namespace std;

int main() {
    int n;
    cin >> n;
    int arr[50];
    for (int i = 0; i < n; i++) {
        cin >> arr[i];
    }
    int first = arr[0], second = arr[1];
    if (second > first) {
        int t = first;
        first = second;
        second = t;
    }
    for (int i = 2; i < n; i++) {
        if (arr[i] > first) {
            second = first;
            first = arr[i];
        } else if (arr[i] > second) {
            second = arr[i];
        }
    }
    cout << second << endl;
    return 0;
}`,
    testCases: [
      { id: 'tc-1', stdin: '5\n12 35 1 10 34', expectedOutput: '34' },
      { id: 'tc-2', stdin: '2\n9 4', expectedOutput: '4' },
      { id: 'tc-3', stdin: '4\n-10 -5 -2 -20', expectedOutput: '-5', isHidden: true },
    ],
    explanation:
      'Track both `first` (maximum) and `second` (runner-up) in a single linear scan without assuming positive numbers.',
  },

  // =========================================================================
  // 15. CHARACTER AND ASCII OPERATIONS
  // =========================================================================
  {
    id: 'q-ascii-1',
    format: 'guess_output',
    topicId: 'char_ascii',
    difficulty: 'Intermediate',
    marks: 4,
    title: 'ASCII Offset Arithmetic',
    prompt: 'Evaluate the character arithmetic and predict the exact printed output.',
    code: `#include <iostream>
using namespace std;

int main() {
    char c = 'C';
    char next = c + 2;
    int pos = c - 'A' + 1;
    cout << next << " " << pos;
    return 0;
}`,
    expectedOutput: 'E 3',
    dryRunSteps: [
      { step: 1, line: '5', statement: "char c = 'C';", variables: "c = 'C' (ASCII 67)", output: '' },
      { step: 2, line: '6', statement: 'char next = c + 2;', variables: "67 + 2 = 69 -> 'E'", output: '' },
      { step: 3, line: '7', statement: "int pos = c - 'A' + 1;", variables: '67 - 65 + 1 = 3', output: '' },
      { step: 4, line: '8', statement: 'cout << next << " " << pos;', variables: "next='E', pos=3", output: 'E 3' },
    ],
    explanation:
      "Because next is declared as char, 69 prints as 'E'. Because pos is an int, 67 - 65 + 1 prints as the integer 3.",
  },
  {
    id: 'q-ascii-2',
    format: 'fill_blanks',
    topicId: 'char_ascii',
    difficulty: 'Beginner',
    marks: 3,
    title: 'Convert Lowercase to Uppercase & Digit Char to Int',
    prompt: 'Complete the expressions using standard ASCII offsets.',
    codeTemplate: `#include <iostream>
using namespace std;

int main() {
    char lower = 'm';
    char upper = lower - ('a' - ___0___);
    char digitChar = '6';
    int num = digitChar - ___1___;
    cout << upper << " " << num + 4;
    return 0;
}`,
    blanks: [
      { id: 'b0', hint: 'uppercase anchor char', acceptedAnswers: ["'A'"] },
      { id: 'b1', hint: 'digit zero char literal', acceptedAnswers: ["'0'"] },
    ],
    explanation:
      "Subtracting ('a' - 'A') shifts any lowercase ASCII letter to uppercase. Subtracting '0' converts a digit char ('0'..'9') to 0..9.",
  },
  {
    id: 'q-ascii-3',
    format: 'code_arrangement',
    topicId: 'char_ascii',
    difficulty: 'Beginner',
    marks: 3,
    title: 'Arrange Uppercase Character Validator',
    prompt: 'Arrange the lines to read a character and check if it is an uppercase ASCII letter.',
    orderedLines: [
      'char ch;',
      'cin >> ch;',
      "if (ch >= 'A' && ch <= 'Z') {",
      '    cout << "UPPER";',
      '} else {',
      '    cout << "OTHER";',
      '}',
    ],
    initialOrder: [2, 1, 0, 5, 3, 4, 6],
    explanation: "Uppercase ASCII letters span the contiguous range 'A' (65) through 'Z' (90).",
  },

  // =========================================================================
  // 16. NUMBER SYSTEMS AND BASIC PROGRAMMING CONCEPTS
  // =========================================================================
  {
    id: 'q-num-1',
    format: 'mcq',
    topicId: 'number_systems',
    difficulty: 'Beginner',
    marks: 2,
    title: 'Decimal to Binary Representation',
    prompt: 'What is the 8-bit unsigned binary representation of decimal 45?',
    options: ['00101101', '00110101', '00101011', '01011010'],
    correctIndex: 0,
    optionExplanations: [
      'Correct. 32 + 8 + 4 + 1 = 45 -> 00101101.',
      '00110101 equals 32 + 16 + 4 + 1 = 53.',
      '00101011 equals 32 + 8 + 2 + 1 = 43.',
      '01011010 equals 64 + 16 + 8 + 2 = 90.',
    ],
    explanation:
      'Decompose 45 into powers of 2: 45 = 32 + 8 + 4 + 1 = 2^5 + 2^3 + 2^2 + 2^0, yielding 00101101.',
  },
  {
    id: 'q-num-2',
    format: 'code_arrangement',
    topicId: 'number_systems',
    difficulty: 'Intermediate',
    marks: 4,
    title: 'Arrange Decimal-to-Binary Bit Counter',
    prompt: 'Arrange these C++ statements to count the number of 1-bits in a positive integer `n`.',
    orderedLines: [
      'int n, ones = 0;',
      'cin >> n;',
      'while (n > 0) {',
      '    ones += (n % 2);',
      '    n /= 2;',
      '}',
      'cout << ones;',
    ],
    initialOrder: [3, 0, 2, 1, 4, 6, 5],
    explanation: 'Repeatedly checking `n % 2` extracts the least significant bit, and `n /= 2` shifts right by one binary position.',
  },
  {
    id: 'q-num-3',
    format: 'coding_challenge',
    topicId: 'number_systems',
    difficulty: 'Advanced',
    marks: 6,
    title: 'Binary to Decimal Converter',
    prompt:
      'Read an integer representing a binary number made only of digits 0 and 1 (for example, 10110) and print its equivalent decimal value (22).',
    starterCode: `#include <iostream>
using namespace std;

int main() {
    int bin;
    cin >> bin;
    // Convert binary digits in bin to decimal

    return 0;
}`,
    sampleInput: '10110',
    sampleOutput: '22',
    constraints: 'Binary integer has at most 9 digits',
    referenceSolution: `#include <iostream>
using namespace std;

int main() {
    int bin;
    cin >> bin;
    int dec = 0, power = 1;
    while (bin > 0) {
        int bit = bin % 10;
        dec += bit * power;
        power *= 2;
        bin /= 10;
    }
    cout << dec << endl;
    return 0;
}`,
    testCases: [
      { id: 'tc-1', stdin: '10110', expectedOutput: '22' },
      { id: 'tc-2', stdin: '1111', expectedOutput: '15' },
      { id: 'tc-3', stdin: '0', expectedOutput: '0', isHidden: true },
      { id: 'tc-4', stdin: '100001', expectedOutput: '33', isHidden: true },
    ],
    explanation:
      'Extract each rightmost digit with `bin % 10`, multiply by the current power of 2 (`1, 2, 4, 8, ...`), and accumulate into `dec`.',
  },

  // =========================================================================
  // ADDITIONAL CROSS-TOPIC DEPTH (TO REACH 48+ QUESTIONS WITH EVEN COVERAGE)
  // =========================================================================
  {
    id: 'q-extra-1',
    format: 'predict_output',
    topicId: 'variables_data_types',
    difficulty: 'Intermediate',
    marks: 3,
    title: 'Variable Shadowing in Inner Block',
    prompt: 'Predict the output when an inner block redeclares a variable with the same name.',
    code: `#include <iostream>
using namespace std;

int main() {
    int x = 10;
    {
        int x = 25;
        cout << x << " ";
    }
    cout << x;
    return 0;
}`,
    expectedOutput: '25 10',
    dryRunSteps: [
      { step: 1, line: '5', statement: 'int x = 10;', variables: 'outer x=10', output: '' },
      { step: 2, line: '7-8', statement: 'int x = 25; cout << x << " ";', variables: 'inner x=25 shadows outer x', output: '25 ' },
      { step: 3, line: '10', statement: 'cout << x;', variables: 'inner block ended; outer x=10', output: '25 10' },
    ],
    explanation: 'The inner `int x = 25;` creates a separate local variable that shadows outer `x` only until the closing brace `}`.',
  },
  {
    id: 'q-extra-2',
    format: 'fill_blanks',
    topicId: 'operators_expressions',
    difficulty: 'Intermediate',
    marks: 3,
    title: 'Divisibility Check with Modulo',
    prompt: 'Complete the condition to check whether `num` is divisible by both 3 and 5.',
    codeTemplate: `#include <iostream>
using namespace std;

int main() {
    int num = 30;
    if (num ___0___ 3 == 0 ___1___ num % 5 == 0) {
        cout << "FizzBuzz";
    }
    return 0;
}`,
    blanks: [
      { id: 'b0', hint: 'modulo operator', acceptedAnswers: ['%'] },
      { id: 'b1', hint: 'logical AND', acceptedAnswers: ['&&'] },
    ],
    explanation: '`num % 3 == 0 && num % 5 == 0` tests zero remainder for both divisors simultaneously.',
  },
  {
    id: 'q-extra-3',
    format: 'mcq',
    topicId: 'for_loops',
    difficulty: 'Advanced',
    marks: 3,
    title: 'Zero-Iteration For Loop',
    prompt: 'What is printed by this code?',
    code: `#include <iostream>
using namespace std;

int main() {
    int i = 10;
    for (; i < 5; i++) {
        cout << i << " ";
    }
    cout << i;
    return 0;
}`,
    options: ['10 11', '10', '0 1 2 3 4 5', 'Compilation error'],
    correctIndex: 1,
    optionExplanations: [
      'The loop body never executes because 10 < 5 is false initially.',
      'Correct. The condition fails immediately, i remains 10, and `cout << i` prints 10.',
      'i starts at 10, not 0.',
      'An empty initialization clause `for (; ...)` is completely valid C++.',
    ],
    explanation: 'A for loop tests its condition before the first iteration. Because 10 < 5 is false, neither the body nor `i++` runs.',
  },
  {
    id: 'q-extra-4',
    format: 'code_arrangement',
    topicId: 'functions',
    difficulty: 'Intermediate',
    marks: 4,
    title: 'Arrange Recursive Factorial Function',
    prompt: 'Order the lines to form a valid recursive factorial function.',
    orderedLines: [
      'int factorial(int n) {',
      '    if (n <= 1) {',
      '        return 1;',
      '    }',
      '    return n * factorial(n - 1);',
      '}',
    ],
    initialOrder: [4, 0, 2, 1, 5, 3],
    explanation: 'A recursive function always checks its base case (`n <= 1`) before making the smaller recursive call `factorial(n - 1)`.',
  },
  {
    id: 'q-extra-5',
    format: 'true_false',
    topicId: 'arrays',
    difficulty: 'Intermediate',
    marks: 3,
    title: 'Arrays Passed to Functions',
    prompt: 'Assess this statement and explain your answer.',
    statement:
      'When an array `int a[10]` is passed to a function `void fill(int arr[], int n)`, modifying `arr[0] = 99;` inside `fill` modifies the caller’s original array.',
    correctAnswer: true,
    justificationKeywords: ['pointer', 'address', 'reference', 'original', 'decay', 'memory'],
    modelJustification:
      'True. Arrays decay to a pointer to their first element when passed to a function, so elements are accessed in the caller’s original memory rather than copied.',
    explanation:
      'Unlike scalar primitives, C++ does not copy entire raw arrays by value when passed to functions; the parameter points to the caller’s array buffer.',
  },
  {
    id: 'q-extra-6',
    format: 'mcq',
    topicId: 'char_ascii',
    difficulty: 'Intermediate',
    marks: 2,
    title: 'Digit vs Character Literal',
    prompt: 'What does `cout << (\'5\' - \'2\');` output?',
    options: ['3', '51', "'3'", 'Compilation error'],
    correctIndex: 0,
    optionExplanations: [
      "Correct. ASCII('5') - ASCII('2') = 53 - 50 = 3 (an int).",
      "ASCII('3') is 51, which only prints if you added '0'.",
      'Subtracting two chars promotes them to int, so 3 prints without quotes.',
      'Character subtraction is valid arithmetic in C++.',
    ],
    explanation:
      'Subtracting two `char` operands performs integer arithmetic on their ASCII codes: 53 - 50 = 3.',
  },
  {
    id: 'q-extra-7',
    format: 'fill_blanks',
    topicId: 'ternary_operators',
    difficulty: 'Intermediate',
    marks: 3,
    title: 'Pass/Fail Ternary Expression',
    prompt: 'Complete the ternary expression to assign "PASS" when score >= 50 and "FAIL" otherwise.',
    codeTemplate: `#include <iostream>
#include <string>
using namespace std;

int main() {
    int score = 62;
    string status = (score >= 50) ___0___ "PASS" ___1___ "FAIL";
    cout << status;
    return 0;
}`,
    blanks: [
      { id: 'b0', hint: 'ternary question mark', acceptedAnswers: ['?'] },
      { id: 'b1', hint: 'ternary colon separator', acceptedAnswers: [':'] },
    ],
    explanation: 'The ternary conditional syntax is `condition ? true_value : false_value`.',
  },
  {
    id: 'q-extra-8',
    format: 'guess_output',
    topicId: 'while_do_while',
    difficulty: 'Advanced',
    marks: 4,
    title: 'Do-While with False Initial Condition',
    prompt: 'Trace `x` through the do-while loop carefully.',
    code: `#include <iostream>
using namespace std;

int main() {
    int x = 10;
    do {
        x -= 3;
    } while (x < 5);
    cout << x;
    return 0;
}`,
    expectedOutput: '7',
    dryRunSteps: [
      { step: 1, line: '5', statement: 'int x = 10;', variables: 'x=10', output: '' },
      { step: 2, line: '7', statement: 'x -= 3;', variables: 'x=7', output: '' },
      { step: 3, line: '8', statement: 'while (x < 5); -> 7 < 5 is false', variables: 'loop exits with x=7', output: '' },
      { step: 4, line: '9', statement: 'cout << x;', variables: 'x=7', output: '7' },
    ],
    explanation: 'Even though `x < 5` is false at the start and after the first iteration, the do-while body executes once, reducing x from 10 to 7.',
  },
  {
    id: 'q-find-1',
    format: 'find_error',
    topicId: 'if_else',
    difficulty: 'Beginner',
    marks: 3,
    title: 'Locate Missing Semicolon / Invalid Else',
    prompt: 'Inspect the program below, select the line number containing the error, and identify why it fails.',
    buggyCode: `#include <iostream>
using namespace std;

int main() {
    int score = 75;
    if (score >= 60);
        cout << "Pass" << endl;
    else
        cout << "Fail" << endl;
    return 0;
}`,
    errorLineNumber: 6,
    errorType: 'Syntax Error',
    errorOptions: [
      'Line 6 has a trailing semicolon after if(...), detaching the else clause and causing a compile error',
      'Line 5 cannot assign an integer literal 75 to score',
      'Line 7 requires parentheses around "Pass"',
      'Line 10 must return 1 instead of 0',
    ],
    correctErrorOptionIndex: 0,
    explanation:
      'Putting a semicolon immediately after `if (score >= 60);` terminates the if statement with an empty body. The `else` on line 8 then has no matching `if`, triggering a syntax error.',
  },
  {
    id: 'q-find-2',
    format: 'find_error',
    topicId: 'type_conversion',
    difficulty: 'Intermediate',
    marks: 3,
    title: 'Spot Integer Truncation in Percentage Formula',
    prompt: 'Identify the line causing the percentage calculation to always output 0 and select the exact reason.',
    buggyCode: `#include <iostream>
using namespace std;

int main() {
    int obtained = 42;
    int total = 50;
    double percent = (obtained / total) * 100;
    cout << percent << endl;
    return 0;
}`,
    errorLineNumber: 7,
    errorType: 'Logic Error',
    errorOptions: [
      'Line 5 cannot initialize obtained with 42',
      'Line 7 performs integer division (42 / 50 = 0) before multiplying by 100',
      'Line 8 uses endl which clears percent',
      'Line 6 must declare total as char',
    ],
    correctErrorOptionIndex: 1,
    explanation:
      'Both `obtained` and `total` are `int`, so `42 / 50` evaluates to `0` via integer division before multiplying by `100`. Casting one operand to `double` fixes the logic error.',
  },
  {
    id: 'q-find-3',
    format: 'find_error',
    topicId: 'switch_statements',
    difficulty: 'Intermediate',
    marks: 3,
    title: 'Identify Invalid Non-Constant Case Label',
    prompt: 'Select the line that fails C++ compilation and explain why.',
    buggyCode: `#include <iostream>
using namespace std;

int main() {
    int choice = 2;
    int target = 2;
    switch (choice) {
        case target:
            cout << "Matched" << endl;
            break;
        default:
            cout << "No match" << endl;
    }
    return 0;
}`,
    errorLineNumber: 8,
    errorType: 'Syntax Error',
    errorOptions: [
      'Line 5 cannot assign 2 to choice',
      'Line 8 uses a mutable runtime variable `target` in a case label instead of a constant expression',
      'Line 10 cannot use break inside switch',
      'Line 11 default must come before case',
    ],
    correctErrorOptionIndex: 1,
    explanation:
      'C++ `case` labels require compile-time constant expressions (such as literals or `const int` initialized with a constant). A non-const variable `target` fails compilation.',
  },
  {
    id: 'q-find-4',
    format: 'find_error',
    topicId: 'functions',
    difficulty: 'Advanced',
    marks: 3,
    title: 'Detect Missing Return Value on Non-Void Path',
    prompt: 'Find the line with the faulty function design and identify the error.',
    buggyCode: `#include <iostream>
using namespace std;

int maxOfTwo(int a, int b) {
    if (a > b) {
        return a;
    }
    // Missing return when a <= b
}

int main() {
    cout << maxOfTwo(3, 9) << endl;
    return 0;
}`,
    errorLineNumber: 8,
    errorType: 'Logic Error',
    errorOptions: [
      'Line 4 cannot take two int parameters',
      'Line 8 reaches the end of a non-void `int` function without returning a value when a <= b',
      'Line 12 cannot call maxOfTwo inside cout',
      'Line 6 must use break instead of return',
    ],
    correctErrorOptionIndex: 1,
    explanation:
      'Every control path in a non-void function must execute a `return` statement. When `a <= b`, `maxOfTwo` falls off the end without returning an integer, causing undefined behavior.',
  },
];

export const QUESTION_MAP = new Map(QUESTIONS.map((q) => [q.id, q]));
