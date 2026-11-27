import { TopicInfo } from '../types';

export const TOPICS: TopicInfo[] = [
  {
    id: 'variables_data_types',
    order: 1,
    title: 'Variables and Data Types',
    summary: 'Memory allocation, fundamental types (int, double, char, bool), initialization, and const qualifiers.',
    keyConcept:
      'Every variable in C++ has a static type determined at compile time, governing its memory footprint, value range, and valid operations. Initializing variables at declaration prevents undefined garbage values.',
    exampleCode: `#include <iostream>
using namespace std;

int main() {
    const int MAX_CREDITS = 18;
    int enrolled = 15;
    double gpa = 3.85;
    char grade = 'A';
    bool honors = (gpa >= 3.5);
    cout << enrolled << " " << grade << " " << honors << endl;
    return 0;
}`,
    exampleNote: 'booleans print as 1 (true) or 0 (false) by default with cout.',
  },
  {
    id: 'operators_expressions',
    order: 2,
    title: 'Operators and Expressions',
    summary: 'Arithmetic, integer division, modulo, relational, logical short-circuiting, and operator precedence.',
    keyConcept:
      'Binary arithmetic between two int operands performs truncating integer division. Logical && and || use short-circuit evaluation from left to right, skipping the right operand when the outcome is already determined.',
    exampleCode: `#include <iostream>
using namespace std;

int main() {
    int a = 17, b = 5;
    cout << a / b << " " << a % b << endl; // 3 2
    bool ok = (b != 0) && (a / b > 2);
    cout << ok << endl; // 1
    return 0;
}`,
    exampleNote: '17 / 5 evaluates to 3 (remainder discarded), while 17 % 5 yields remainder 2.',
  },
  {
    id: 'type_conversion',
    order: 3,
    title: 'Type Conversion',
    summary: 'Implicit numeric promotion, narrowing conversions, C-style casts, and static_cast.',
    keyConcept:
      'When mixing int and double in an expression, C++ implicitly promotes the int to double before computing. Assigning a floating-point value back to an int truncates the fractional part toward zero.',
    exampleCode: `#include <iostream>
using namespace std;

int main() {
    int sum = 7, count = 2;
    double wrongAvg = sum / count;               // 3.0
    double rightAvg = static_cast<double>(sum) / count; // 3.5
    cout << wrongAvg << " " << rightAvg << endl;
    return 0;
}`,
    exampleNote: 'Casting at least one operand to double forces floating-point division.',
  },
  {
    id: 'if_else',
    order: 4,
    title: 'If and Else Statements',
    summary: 'Conditional branching, else-if chains, dangling else binding, and block scoping.',
    keyConcept:
      'An else clause always pairs with the nearest preceding unmatched if statement unless braces {} explicitly establish a different block scope.',
    exampleCode: `#include <iostream>
using namespace std;

int main() {
    int score = 84;
    if (score >= 90) {
        cout << "A";
    } else if (score >= 80) {
        cout << "B";
    } else {
        cout << "C";
    }
    return 0;
}`,
    exampleNote: 'Always wrap multi-line or nested branches in braces {} to avoid dangling-else bugs.',
  },
  {
    id: 'nested_conditions',
    order: 5,
    title: 'Nested Conditions',
    summary: 'Multi-level decision trees, compound predicates vs nested ifs, and boundary validation.',
    keyConcept:
      'Nested conditions let an inner check run only after an outer prerequisite holds—essential when the inner condition guards against division by zero or invalid array indices.',
    exampleCode: `#include <iostream>
using namespace std;

int main() {
    int age = 20;
    bool hasID = true;
    if (age >= 18) {
        if (hasID) {
            cout << "Access Granted";
        } else {
            cout << "ID Required";
        }
    } else {
        cout << "Underage";
    }
    return 0;
}`,
    exampleNote: 'Outer check filters age before verifying secondary credentials.',
  },
  {
    id: 'switch_statements',
    order: 6,
    title: 'Switch Statements',
    summary: 'Integral/char dispatch, case labels, fall-through behavior, break, and default branches.',
    keyConcept:
      'A switch statement evaluates an integral or char expression once and jumps to the matching case. Without a break statement, execution falls through into subsequent cases.',
    exampleCode: `#include <iostream>
using namespace std;

int main() {
    char op = '+';
    int x = 8, y = 3;
    switch (op) {
        case '+': cout << x + y; break;
        case '-': cout << x - y; break;
        default:  cout << 0;
    }
    return 0;
}`,
    exampleNote: 'Case labels must be compile-time integral or character constants.',
  },
  {
    id: 'ternary_operators',
    order: 7,
    title: 'Ternary Operators',
    summary: 'Conditional expressions (cond ? a : b), type alignment, and right-associative chaining.',
    keyConcept:
      'The conditional operator ?: is an expression that returns a value, unlike an if-else statement. Both result branches must share compatible types, and nested ternaries associate right-to-left.',
    exampleCode: `#include <iostream>
using namespace std;

int main() {
    int a = 12, b = 19;
    int larger = (a > b) ? a : b;
    cout << larger << endl; // 19
    return 0;
}`,
    exampleNote: 'Wrap ternary expressions in parentheses when used inside cout << chains.',
  },
  {
    id: 'for_loops',
    order: 8,
    title: 'For Loops',
    summary: 'Counter initialization, loop condition, update expression, off-by-one bounds, and scope.',
    keyConcept:
      'A for loop executes initialization once, tests the condition before every iteration, runs the body, and executes the update clause before re-testing the condition.',
    exampleCode: `#include <iostream>
using namespace std;

int main() {
    int sum = 0;
    for (int i = 1; i <= 5; i++) {
        sum += i;
    }
    cout << sum << endl; // 15
    return 0;
}`,
    exampleNote: 'A loop variable declared inside for(int i = ...) goes out of scope after the loop ends.',
  },
  {
    id: 'while_do_while',
    order: 9,
    title: 'While and Do-While Loops',
    summary: 'Entry-controlled vs exit-controlled repetition, sentinel loops, and digit processing.',
    keyConcept:
      'A while loop checks its condition before the first iteration (0 or more runs), whereas a do-while loop checks after the body (always runs at least once and ends with a semicolon).',
    exampleCode: `#include <iostream>
using namespace std;

int main() {
    int n = 452, digits = 0;
    do {
        digits++;
        n /= 10;
    } while (n > 0);
    cout << digits << endl; // 3
    return 0;
}`,
    exampleNote: 'do-while naturally handles n = 0 as having 1 digit.',
  },
  {
    id: 'nested_loops',
    order: 10,
    title: 'Nested Loops',
    summary: '2D iteration, triangle/grid patterns, multiplication tables, and total iteration counts.',
    keyConcept:
      'For every single iteration of the outer loop, the inner loop completes its entire cycle from initialization to termination.',
    exampleCode: `#include <iostream>
using namespace std;

int main() {
    for (int row = 1; row <= 3; row++) {
        for (int col = 1; col <= row; col++) {
            cout << "*";
        }
        cout << endl;
    }
    return 0;
}`,
    exampleNote: 'Prints 1, 2, then 3 asterisks across three lines.',
  },
  {
    id: 'break_continue',
    order: 11,
    title: 'Break and Continue',
    summary: 'Immediate loop exit with break vs skipping to the next iteration with continue.',
    keyConcept:
      'break terminates only the innermost enclosing loop or switch. continue skips the rest of the current loop body—jumping to the update step in a for loop or the condition in a while loop.',
    exampleCode: `#include <iostream>
using namespace std;

int main() {
    for (int i = 1; i <= 6; i++) {
        if (i % 2 == 0) continue;
        if (i == 5) break;
        cout << i << " "; // 1 3
    }
    return 0;
}`,
    exampleNote: 'In a while loop, ensure the counter updates before continue to avoid an infinite loop.',
  },
  {
    id: 'prefix_postfix',
    order: 12,
    title: 'Prefix and Postfix Increment',
    summary: 'Evaluation timing of ++x vs x++, side effects in expressions, and precedence.',
    keyConcept:
      'Prefix (++x) increments x first and yields the new value. Postfix (x++) yields the original value of x for the enclosing expression, then increments x.',
    exampleCode: `#include <iostream>
using namespace std;

int main() {
    int x = 5;
    int a = ++x; // x becomes 6, a = 6
    int b = x++; // b = 6, then x becomes 7
    cout << a << " " << b << " " << x << endl;
    return 0;
}`,
    exampleNote: 'Outputs: 6 6 7.',
  },
  {
    id: 'functions',
    order: 13,
    title: 'Functions',
    summary: 'Function prototypes, pass-by-value vs pass-by-reference (&), return values, and recursion.',
    keyConcept:
      'Pass-by-value copies arguments into parameters, leaving caller variables unchanged. Pass-by-reference (int& param) aliases the caller variable directly so modifications persist.',
    exampleCode: `#include <iostream>
using namespace std;

void swapInts(int& a, int& b) {
    int temp = a;
    a = b;
    b = temp;
}

int main() {
    int x = 3, y = 9;
    swapInts(x, y);
    cout << x << " " << y << endl; // 9 3
    return 0;
}`,
    exampleNote: 'Removing & would swap only local copies inside swapInts.',
  },
  {
    id: 'arrays',
    order: 14,
    title: 'Arrays',
    summary: 'Zero-based indexing, fixed contiguous storage, traversal, linear search, and bounds safety.',
    keyConcept:
      'An array of size N has valid indices from 0 through N - 1. Accessing index N causes undefined out-of-bounds behavior.',
    exampleCode: `#include <iostream>
using namespace std;

int main() {
    int nums[5] = {4, 7, 2, 9, 1};
    int best = nums[0];
    for (int i = 1; i < 5; i++) {
        if (nums[i] > best) best = nums[i];
    }
    cout << best << endl; // 9
    return 0;
}`,
    exampleNote: 'Arrays passed to functions decay to pointers and retain access to caller elements.',
  },
  {
    id: 'char_ascii',
    order: 15,
    title: 'Character and ASCII Operations',
    summary: "ASCII numeric codes ('A'=65, 'a'=97, '0'=48), case conversion, and digit arithmetic.",
    keyConcept:
      "Characters in C++ are 1-byte integers encoding ASCII values. Converting a digit char d to its integer value uses (d - '0'), and shifting uppercase to lowercase adds ('a' - 'A'), which is 32.",
    exampleCode: `#include <iostream>
using namespace std;

int main() {
    char ch = 'd';
    char upper = ch - ('a' - 'A');
    int digitVal = '7' - '0';
    cout << upper << " " << digitVal + 3 << endl; // D 10
    return 0;
}`,
    exampleNote: "Never subtract '0' from an integer or confuse '0' (ASCII 48) with integer 0.",
  },
  {
    id: 'number_systems',
    order: 16,
    title: 'Number Systems and Basic Programming Concepts',
    summary: 'Binary, octal, decimal, hexadecimal representations, two’s complement, and compile-run cycle.',
    keyConcept:
      'Computers store all integers in binary (base 2). Repeated division by 2 extracts binary bits from least significant to most significant; hexadecimal (base 16) groups 4 bits per hex digit.',
    exampleCode: `#include <iostream>
using namespace std;

int main() {
    int dec = 13; // Binary 1101
    int ones = 0;
    while (dec > 0) {
        ones += (dec % 2);
        dec /= 2;
    }
    cout << ones << endl; // 3 set bits
    return 0;
}`,
    exampleNote: 'Decimal 13 = 1*8 + 1*4 + 0*2 + 1*1 = 1101 in binary.',
  },
];

export const TOPIC_MAP = new Map(TOPICS.map((t) => [t.id, t]));
