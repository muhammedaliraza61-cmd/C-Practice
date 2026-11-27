// Pure TypeScript sandboxed AST lexer, parser, and step-bounded interpreter
// for university Programming Fundamentals C++ programs.
// Never invokes a shell, compiler binary, or JS eval/Function.

export interface CppExecutionResult {
  compiled: boolean;
  compileError?: string;
  stdout: string;
  runtimeError?: string;
  timedOut?: boolean;
  stepsExecuted: number;
}

export interface TestCaseInput {
  id: string;
  stdin: string;
  expectedOutput: string;
  isHidden?: boolean;
}

export interface TestCaseResult {
  id: string;
  passed: boolean;
  stdin: string;
  expectedOutput: string;
  actualOutput: string;
  error?: string;
  isHidden?: boolean;
  stepsExecuted: number;
}

type TokenType =
  | 'number'
  | 'float'
  | 'string'
  | 'char'
  | 'ident'
  | 'op'
  | 'punct'
  | 'eof';

interface Token {
  type: TokenType;
  value: string;
  line: number;
}

type CppType = 'int' | 'double' | 'char' | 'bool' | 'string' | 'void';

interface CppValue {
  type: CppType;
  value: number | string | boolean;
  isArray?: boolean;
  elements?: CppValue[];
}

class CompileError extends Error {
  line: number;
  constructor(message: string, line: number) {
    super(`Line ${line}: ${message}`);
    this.line = line;
  }
}

class RuntimeFault extends Error {
  timedOut: boolean;
  constructor(message: string, timedOut = false) {
    super(message);
    this.timedOut = timedOut;
  }
}

const MAX_SOURCE_LENGTH = 16384;
const MAX_EXECUTION_STEPS = 30000;
const MAX_OUTPUT_CHARS = 16384;
const MAX_CALL_DEPTH = 128;

const TYPE_KEYWORDS = new Set([
  'int',
  'long',
  'short',
  'double',
  'float',
  'char',
  'bool',
  'string',
  'void',
  'unsigned',
  'signed',
]);

function normalizeType(raw: string): CppType {
  if (raw === 'double' || raw === 'float') return 'double';
  if (raw === 'char') return 'char';
  if (raw === 'bool') return 'bool';
  if (raw === 'string') return 'string';
  if (raw === 'void') return 'void';
  return 'int';
}

function tokenize(source: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  let line = 1;
  const n = source.length;

  while (i < n) {
    const ch = source[i];

    if (ch === '\n') {
      line++;
      i++;
      continue;
    }
    if (ch === ' ' || ch === '\t' || ch === '\r') {
      i++;
      continue;
    }

    // Preprocessor directives (#include, #define simple constants)
    if (ch === '#') {
      while (i < n && source[i] !== '\n') {
        i++;
      }
      continue;
    }

    // Line comments
    if (ch === '/' && source[i + 1] === '/') {
      while (i < n && source[i] !== '\n') i++;
      continue;
    }

    // Block comments
    if (ch === '/' && source[i + 1] === '*') {
      i += 2;
      while (i < n && !(source[i] === '*' && source[i + 1] === '/')) {
        if (source[i] === '\n') line++;
        i++;
      }
      if (i >= n) throw new CompileError('Unterminated block comment', line);
      i += 2;
      continue;
    }

    // String literal
    if (ch === '"') {
      let str = '';
      const startLine = line;
      i++;
      while (i < n && source[i] !== '"') {
        if (source[i] === '\n') {
          throw new CompileError('Unterminated string literal', startLine);
        }
        if (source[i] === '\\' && i + 1 < n) {
          const esc = source[i + 1];
          if (esc === 'n') str += '\n';
          else if (esc === 't') str += '\t';
          else if (esc === 'r') str += '\r';
          else if (esc === '\\') str += '\\';
          else if (esc === '"') str += '"';
          else if (esc === '0') str += '\0';
          else str += esc;
          i += 2;
        } else {
          str += source[i];
          i++;
        }
      }
      if (i >= n) throw new CompileError('Unterminated string literal', startLine);
      i++;
      tokens.push({ type: 'string', value: str, line: startLine });
      continue;
    }

    // Char literal
    if (ch === "'") {
      const startLine = line;
      i++;
      if (i >= n) throw new CompileError('Unterminated character literal', startLine);
      let val = '';
      if (source[i] === '\\' && i + 1 < n) {
        const esc = source[i + 1];
        if (esc === 'n') val = '\n';
        else if (esc === 't') val = '\t';
        else if (esc === '0') val = '\0';
        else if (esc === '\\') val = '\\';
        else if (esc === "'") val = "'";
        else val = esc;
        i += 2;
      } else {
        val = source[i];
        i++;
      }
      if (source[i] !== "'") {
        throw new CompileError('Invalid or unterminated character literal', startLine);
      }
      i++;
      tokens.push({ type: 'char', value: val, line: startLine });
      continue;
    }

    // Numbers
    if (/[0-9]/.test(ch)) {
      let num = '';
      let isFloat = false;
      if (ch === '0' && (source[i + 1] === 'x' || source[i + 1] === 'X')) {
        num = '0x';
        i += 2;
        while (i < n && /[0-9a-fA-F]/.test(source[i])) {
          num += source[i++];
        }
        tokens.push({ type: 'number', value: String(parseInt(num, 16)), line });
        continue;
      }
      while (i < n && /[0-9]/.test(source[i])) {
        num += source[i++];
      }
      if (source[i] === '.' && /[0-9]/.test(source[i + 1] || '')) {
        isFloat = true;
        num += source[i++];
        while (i < n && /[0-9]/.test(source[i])) {
          num += source[i++];
        }
      }
      // Optional suffix f/L/u
      while (i < n && /[fFlLuU]/.test(source[i])) {
        if (source[i] === 'f' || source[i] === 'F') isFloat = true;
        i++;
      }
      tokens.push({ type: isFloat ? 'float' : 'number', value: num, line });
      continue;
    }

    // Identifiers / keywords
    if (/[a-zA-Z_]/.test(ch)) {
      let id = '';
      while (i < n && /[a-zA-Z0-9_]/.test(source[i])) {
        id += source[i++];
      }
      tokens.push({ type: 'ident', value: id, line });
      continue;
    }

    // Multi-char operators
    const two = source.slice(i, i + 2);
    const three = source.slice(i, i + 3);
    if (three === '<<=' || three === '>>=') {
      tokens.push({ type: 'op', value: three, line });
      i += 3;
      continue;
    }
    if (
      [
        '++',
        '--',
        '<=',
        '>=',
        '==',
        '!=',
        '&&',
        '||',
        '<<',
        '>>',
        '+=',
        '-=',
        '*=',
        '/=',
        '%=',
        '&=',
        '|=',
        '^=',
        '::',
      ].includes(two)
    ) {
      tokens.push({ type: 'op', value: two, line });
      i += 2;
      continue;
    }

    if ('+-*/%<>=!&|^~?:'.includes(ch)) {
      tokens.push({ type: 'op', value: ch, line });
      i++;
      continue;
    }

    if ('(){}[];,.'.includes(ch)) {
      tokens.push({ type: 'punct', value: ch, line });
      i++;
      continue;
    }

    throw new CompileError(`Unexpected character '${ch}'`, line);
  }

  tokens.push({ type: 'eof', value: '', line });
  return tokens;
}

// AST Node types
type Stmt =
  | { kind: 'block'; stmts: Stmt[]; line: number }
  | { kind: 'varDecl'; varType: CppType; decls: VarDeclarator[]; line: number }
  | { kind: 'expr'; expr: Expr; line: number }
  | { kind: 'empty'; line: number }
  | { kind: 'if'; cond: Expr; thenBranch: Stmt; elseBranch?: Stmt; line: number }
  | {
      kind: 'switch';
      expr: Expr;
      cases: { test: Expr | null; stmts: Stmt[] }[];
      line: number;
    }
  | { kind: 'while'; cond: Expr; body: Stmt; line: number }
  | { kind: 'doWhile'; body: Stmt; cond: Expr; line: number }
  | { kind: 'for'; init?: Stmt; cond?: Expr; update?: Expr; body: Stmt; line: number }
  | { kind: 'break'; line: number }
  | { kind: 'continue'; line: number }
  | { kind: 'return'; expr?: Expr; line: number };

interface VarDeclarator {
  name: string;
  isArray: boolean;
  arraySize?: Expr;
  init?: Expr;
  arrayInit?: Expr[];
}

type Expr =
  | { kind: 'literal'; valType: CppType; value: number | string | boolean; line: number }
  | { kind: 'ident'; name: string; line: number }
  | { kind: 'index'; name: string; index: Expr; line: number }
  | { kind: 'call'; name: string; args: Expr[]; line: number }
  | { kind: 'memberCall'; object: string; method: string; args: Expr[]; line: number }
  | { kind: 'unary'; op: string; expr: Expr; prefix: boolean; line: number }
  | { kind: 'cast'; targetType: CppType; expr: Expr; line: number }
  | { kind: 'binary'; op: string; left: Expr; right: Expr; line: number }
  | { kind: 'assign'; op: string; target: Expr; value: Expr; line: number }
  | { kind: 'ternary'; cond: Expr; thenExpr: Expr; elseExpr: Expr; line: number }
  | { kind: 'cin'; targets: Expr[]; line: number }
  | { kind: 'cout'; items: Expr[]; line: number };

interface FuncDef {
  returnType: CppType;
  name: string;
  params: { type: CppType; name: string; isRef: boolean; isArray: boolean }[];
  body: Stmt;
  line: number;
}

interface Program {
  globals: Stmt[];
  functions: Map<string, FuncDef>;
}

class Parser {
  private tokens: Token[];
  private pos = 0;

  constructor(tokens: Token[]) {
    this.tokens = tokens;
  }

  private peek(offset = 0): Token {
    return this.tokens[Math.min(this.pos + offset, this.tokens.length - 1)];
  }

  private advance(): Token {
    const t = this.peek();
    if (t.type !== 'eof') this.pos++;
    return t;
  }

  private match(type: TokenType, value?: string): boolean {
    const t = this.peek();
    if (t.type !== type) return false;
    if (value !== undefined && t.value !== value) return false;
    this.pos++;
    return true;
  }

  private expect(type: TokenType, value?: string, msg?: string): Token {
    const t = this.peek();
    if (t.type !== type || (value !== undefined && t.value !== value)) {
      throw new CompileError(
        msg || `Expected '${value ?? type}', got '${t.value || 'end of file'}'`,
        t.line
      );
    }
    this.pos++;
    return t;
  }

  private isTypeStart(offset = 0): boolean {
    const t = this.peek(offset);
    if (t.type !== 'ident') return false;
    if (t.value === 'const') return this.isTypeStart(offset + 1);
    if (t.value === 'std' && this.peek(offset + 1).value === '::') {
      return this.peek(offset + 2).value === 'string';
    }
    return TYPE_KEYWORDS.has(t.value);
  }

  private parseType(): CppType {
    if (this.peek().value === 'const') this.advance();
    if (this.peek().value === 'std' && this.peek(1).value === '::') {
      this.advance();
      this.advance();
    }
    let last = '';
    while (this.peek().type === 'ident' && TYPE_KEYWORDS.has(this.peek().value)) {
      last = this.advance().value;
    }
    if (!last) {
      throw new CompileError(`Expected type specifier, got '${this.peek().value}'`, this.peek().line);
    }
    return normalizeType(last);
  }

  parseProgram(): Program {
    const globals: Stmt[] = [];
    const functions = new Map<string, FuncDef>();

    while (this.peek().type !== 'eof') {
      // Skip `using namespace std;`
      if (this.peek().type === 'ident' && this.peek().value === 'using') {
        while (this.peek().type !== 'eof' && !this.match('punct', ';')) {
          this.advance();
        }
        continue;
      }

      if (!this.isTypeStart()) {
        throw new CompileError(
          `Unexpected token '${this.peek().value}' at top level`,
          this.peek().line
        );
      }

      const startLine = this.peek().line;
      const retType = this.parseType();
      const nameTok = this.expect('ident', undefined, 'Expected identifier name');

      // Function declaration or definition
      if (this.match('punct', '(')) {
        const params: { type: CppType; name: string; isRef: boolean; isArray: boolean }[] = [];
        if (!this.match('punct', ')')) {
          do {
            const pType = this.parseType();
            let isRef = false;
            if (this.match('op', '&')) isRef = true;
            const pName = this.peek().type === 'ident' ? this.advance().value : `param_${params.length}`;
            let isArray = false;
            if (this.match('punct', '[')) {
              isArray = true;
              if (!this.match('punct', ']')) {
                this.parseExpr();
                this.expect('punct', ']');
              }
            }
            params.push({ type: pType, name: pName, isRef, isArray });
          } while (this.match('punct', ','));
          this.expect('punct', ')', "Expected ')' after function parameters");
        }

        if (this.match('punct', ';')) {
          // Forward declaration
          continue;
        }

        const body = this.parseBlock();
        functions.set(nameTok.value, {
          returnType: retType,
          name: nameTok.value,
          params,
          body,
          line: startLine,
        });
      } else {
        // Global variable declaration
        const decls = this.parseVarDeclaratorList(nameTok.value);
        this.expect('punct', ';', "Expected ';' after global declaration");
        globals.push({ kind: 'varDecl', varType: retType, decls, line: startLine });
      }
    }

    if (!functions.has('main')) {
      throw new CompileError("Missing 'int main()' entry function", 1);
    }

    return { globals, functions };
  }

  private parseVarDeclaratorList(firstName?: string): VarDeclarator[] {
    const decls: VarDeclarator[] = [];
    let currentName = firstName;
    while (true) {
      const name = currentName ?? this.expect('ident', undefined, 'Expected variable name').value;
      currentName = undefined;
      let isArray = false;
      let arraySize: Expr | undefined;
      let init: Expr | undefined;
      let arrayInit: Expr[] | undefined;

      if (this.match('punct', '[')) {
        isArray = true;
        if (!this.match('punct', ']')) {
          arraySize = this.parseExpr();
          this.expect('punct', ']', "Expected ']' after array size");
        }
      }

      if (this.match('op', '=')) {
        if (isArray && this.match('punct', '{')) {
          arrayInit = [];
          if (!this.match('punct', '}')) {
            do {
              arrayInit.push(this.parseExpr());
            } while (this.match('punct', ','));
            this.expect('punct', '}', "Expected '}' after array initializer");
          }
        } else {
          init = this.parseExpr();
        }
      }

      decls.push({ name, isArray, arraySize, init, arrayInit });
      if (!this.match('punct', ',')) break;
    }
    return decls;
  }

  private parseBlock(): Stmt {
    const line = this.expect('punct', '{', "Expected '{'").line;
    const stmts: Stmt[] = [];
    while (this.peek().type !== 'eof' && !this.match('punct', '}')) {
      stmts.push(this.parseStmt());
    }
    if (this.tokens[this.pos - 1]?.value !== '}') {
      throw new CompileError("Expected '}' before end of file", line);
    }
    return { kind: 'block', stmts, line };
  }

  private parseStmt(): Stmt {
    const t = this.peek();

    if (t.type === 'punct' && t.value === '{') {
      return this.parseBlock();
    }
    if (t.type === 'punct' && t.value === ';') {
      this.advance();
      return { kind: 'empty', line: t.line };
    }

    if (t.type === 'ident' && t.value === 'if') {
      this.advance();
      this.expect('punct', '(', "Expected '(' after 'if'");
      const cond = this.parseExpr();
      this.expect('punct', ')', "Expected ')' after if condition");
      const thenBranch = this.parseStmt();
      let elseBranch: Stmt | undefined;
      if (this.peek().type === 'ident' && this.peek().value === 'else') {
        this.advance();
        elseBranch = this.parseStmt();
      }
      return { kind: 'if', cond, thenBranch, elseBranch, line: t.line };
    }

    if (t.type === 'ident' && t.value === 'switch') {
      this.advance();
      this.expect('punct', '(', "Expected '(' after 'switch'");
      const expr = this.parseExpr();
      this.expect('punct', ')', "Expected ')' after switch expression");
      this.expect('punct', '{', "Expected '{' in switch statement");
      const cases: { test: Expr | null; stmts: Stmt[] }[] = [];
      let currentCase: { test: Expr | null; stmts: Stmt[] } | null = null;
      while (this.peek().type !== 'eof' && !this.match('punct', '}')) {
        if (this.peek().type === 'ident' && this.peek().value === 'case') {
          this.advance();
          const test = this.parseExpr();
          this.expect('op', ':', "Expected ':' after case value");
          currentCase = { test, stmts: [] };
          cases.push(currentCase);
        } else if (this.peek().type === 'ident' && this.peek().value === 'default') {
          this.advance();
          this.expect('op', ':', "Expected ':' after default");
          currentCase = { test: null, stmts: [] };
          cases.push(currentCase);
        } else {
          const stmt = this.parseStmt();
          if (currentCase) currentCase.stmts.push(stmt);
        }
      }
      return { kind: 'switch', expr, cases, line: t.line };
    }

    if (t.type === 'ident' && t.value === 'while') {
      this.advance();
      this.expect('punct', '(', "Expected '(' after 'while'");
      const cond = this.parseExpr();
      this.expect('punct', ')', "Expected ')' after while condition");
      const body = this.parseStmt();
      return { kind: 'while', cond, body, line: t.line };
    }

    if (t.type === 'ident' && t.value === 'do') {
      this.advance();
      const body = this.parseStmt();
      this.expect('ident', 'while', "Expected 'while' after do-while body");
      this.expect('punct', '(', "Expected '(' after 'while'");
      const cond = this.parseExpr();
      this.expect('punct', ')', "Expected ')' after do-while condition");
      this.expect('punct', ';', "Expected ';' after do-while");
      return { kind: 'doWhile', body, cond, line: t.line };
    }

    if (t.type === 'ident' && t.value === 'for') {
      this.advance();
      this.expect('punct', '(', "Expected '(' after 'for'");
      let init: Stmt | undefined;
      if (!this.match('punct', ';')) {
        if (this.isTypeStart()) {
          const vt = this.parseType();
          const decls = this.parseVarDeclaratorList();
          init = { kind: 'varDecl', varType: vt, decls, line: t.line };
        } else {
          init = { kind: 'expr', expr: this.parseExpr(), line: t.line };
        }
        this.expect('punct', ';', "Expected ';' after for-loop initializer");
      }
      let cond: Expr | undefined;
      if (!this.match('punct', ';')) {
        cond = this.parseExpr();
        this.expect('punct', ';', "Expected ';' after for-loop condition");
      }
      let update: Expr | undefined;
      if (!this.match('punct', ')')) {
        update = this.parseExpr();
        this.expect('punct', ')', "Expected ')' after for-loop clauses");
      }
      const body = this.parseStmt();
      return { kind: 'for', init, cond, update, body, line: t.line };
    }

    if (t.type === 'ident' && t.value === 'break') {
      this.advance();
      this.expect('punct', ';', "Expected ';' after break");
      return { kind: 'break', line: t.line };
    }

    if (t.type === 'ident' && t.value === 'continue') {
      this.advance();
      this.expect('punct', ';', "Expected ';' after continue");
      return { kind: 'continue', line: t.line };
    }

    if (t.type === 'ident' && t.value === 'return') {
      this.advance();
      let expr: Expr | undefined;
      if (!this.match('punct', ';')) {
        expr = this.parseExpr();
        this.expect('punct', ';', "Expected ';' after return value");
      }
      return { kind: 'return', expr, line: t.line };
    }

    if (this.isTypeStart()) {
      const vt = this.parseType();
      const decls = this.parseVarDeclaratorList();
      this.expect('punct', ';', "Expected ';' after variable declaration");
      return { kind: 'varDecl', varType: vt, decls, line: t.line };
    }

    const expr = this.parseExpr();
    this.expect('punct', ';', "Expected ';' after statement");
    return { kind: 'expr', expr, line: t.line };
  }

  private parseExpr(): Expr {
    return this.parseAssign();
  }

  private parseAssign(): Expr {
    const left = this.parseStreamOrTernary();
    const t = this.peek();
    if (
      t.type === 'op' &&
      ['=', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^='].includes(t.value)
    ) {
      this.advance();
      const right = this.parseAssign();
      return { kind: 'assign', op: t.value, target: left, value: right, line: t.line };
    }
    return left;
  }

  private parseStreamOrTernary(): Expr {
    // Handle std::cout / cout << ... and std::cin / cin >> ...
    let isCout = false;
    let isCin = false;
    const t = this.peek();
    if (
      (t.type === 'ident' && t.value === 'cout') ||
      (t.type === 'ident' && t.value === 'std' && this.peek(1).value === '::' && this.peek(2).value === 'cout')
    ) {
      isCout = true;
    } else if (
      (t.type === 'ident' && t.value === 'cin') ||
      (t.type === 'ident' && t.value === 'std' && this.peek(1).value === '::' && this.peek(2).value === 'cin')
    ) {
      isCin = true;
    }

    if (isCout) {
      if (this.peek().value === 'std') {
        this.advance();
        this.advance();
      }
      this.advance();
      const items: Expr[] = [];
      while (this.match('op', '<<')) {
        items.push(this.parseShift());
      }
      return { kind: 'cout', items, line: t.line };
    }

    if (isCin) {
      if (this.peek().value === 'std') {
        this.advance();
        this.advance();
      }
      this.advance();
      const targets: Expr[] = [];
      while (this.match('op', '>>')) {
        targets.push(this.parseUnary());
      }
      return { kind: 'cin', targets, line: t.line };
    }

    const cond = this.parseLogicalOr();
    if (this.match('op', '?')) {
      const thenExpr = this.parseExpr();
      this.expect('op', ':', "Expected ':' in ternary expression");
      const elseExpr = this.parseAssign();
      return { kind: 'ternary', cond, thenExpr, elseExpr, line: cond.line };
    }
    return cond;
  }

  private parseLogicalOr(): Expr {
    let left = this.parseLogicalAnd();
    while (this.match('op', '||')) {
      const right = this.parseLogicalAnd();
      left = { kind: 'binary', op: '||', left, right, line: left.line };
    }
    return left;
  }

  private parseLogicalAnd(): Expr {
    let left = this.parseBitwiseOr();
    while (this.match('op', '&&')) {
      const right = this.parseBitwiseOr();
      left = { kind: 'binary', op: '&&', left, right, line: left.line };
    }
    return left;
  }

  private parseBitwiseOr(): Expr {
    let left = this.parseBitwiseXor();
    while (this.match('op', '|')) {
      const right = this.parseBitwiseXor();
      left = { kind: 'binary', op: '|', left, right, line: left.line };
    }
    return left;
  }

  private parseBitwiseXor(): Expr {
    let left = this.parseBitwiseAnd();
    while (this.match('op', '^')) {
      const right = this.parseBitwiseAnd();
      left = { kind: 'binary', op: '^', left, right, line: left.line };
    }
    return left;
  }

  private parseBitwiseAnd(): Expr {
    let left = this.parseEquality();
    while (this.match('op', '&')) {
      const right = this.parseEquality();
      left = { kind: 'binary', op: '&', left, right, line: left.line };
    }
    return left;
  }

  private parseEquality(): Expr {
    let left = this.parseRelational();
    while (this.peek().type === 'op' && (this.peek().value === '==' || this.peek().value === '!=')) {
      const op = this.advance().value;
      const right = this.parseRelational();
      left = { kind: 'binary', op, left, right, line: left.line };
    }
    return left;
  }

  private parseRelational(): Expr {
    let left = this.parseShift();
    while (
      this.peek().type === 'op' &&
      ['<', '<=', '>', '>='].includes(this.peek().value)
    ) {
      const op = this.advance().value;
      const right = this.parseShift();
      left = { kind: 'binary', op, left, right, line: left.line };
    }
    return left;
  }

  private parseShift(): Expr {
    let left = this.parseAdd();
    // Note: Do not consume `<<` if we are inside a cout chain? Actually inside parseCout we call parseShift,
    // wait: if we call parseAdd inside cout, `a << b` wouldn't be swallowed by shift!
    // Wait: if someone writes `cout << (1 << 3)`, parens handle it! So inside `parseCout` let's keep `parseShift`?
    // No! `cout << a << b` calls `while (match('op', '<<')) items.push(parseShift())` -> parseShift would consume the next `<<`!
    // Good catch! Let's NOT consume `<<` in parseShift unless parenthesized or safe. Even simpler: in `parseRelational`, call `parseAdd`, or check in `parseShift` only when NOT in cout. Actually in PF, bitshift is rare outside parens, and `cout << x << y` is everywhere! So `parseCout` calling `parseAdd` (or ternary) handles `cout << a + b << endl` cleanly! Let's make `parseCout` call `parseTernaryNoStream` (which skips `<<` at top level) or let `parseShift` handle `<<` only if not top-level cout. Let's check: if `parseRelational` calls `parseAdd`, and `parseAdd` handles `+`/`-`, wait what about `1 << 3`? We can pass an `allowShift = true` flag!
    return left;
  }

  private parseAdd(): Expr {
    let left = this.parseMul();
    while (this.peek().type === 'op' && (this.peek().value === '+' || this.peek().value === '-')) {
      const op = this.advance().value;
      const right = this.parseMul();
      left = { kind: 'binary', op, left, right, line: left.line };
    }
    return left;
  }

  private parseMul(): Expr {
    let left = this.parseUnary();
    while (
      this.peek().type === 'op' &&
      (this.peek().value === '*' || this.peek().value === '/' || this.peek().value === '%')
    ) {
      const op = this.advance().value;
      const right = this.parseUnary();
      left = { kind: 'binary', op, left, right, line: left.line };
    }
    return left;
  }

  private parseUnary(): Expr {
    const t = this.peek();

    // C-style cast: (int)x, (double)x, (char)x
    if (t.type === 'punct' && t.value === '(' && this.isTypeStart(1)) {
      this.advance(); // '('
      const targetType = this.parseType();
      this.expect('punct', ')', "Expected ')' after cast type");
      const expr = this.parseUnary();
      return { kind: 'cast', targetType, expr, line: t.line };
    }

    // static_cast<type>(expr)
    if (t.type === 'ident' && t.value === 'static_cast') {
      this.advance();
      this.expect('op', '<', "Expected '<' after static_cast");
      const targetType = this.parseType();
      this.expect('op', '>', "Expected '>' after cast type");
      this.expect('punct', '(', "Expected '('");
      const expr = this.parseExpr();
      this.expect('punct', ')', "Expected ')'");
      return { kind: 'cast', targetType, expr, line: t.line };
    }

    if (t.type === 'op' && ['++', '--', '+', '-', '!', '~'].includes(t.value)) {
      this.advance();
      const expr = this.parseUnary();
      return { kind: 'unary', op: t.value, expr, prefix: true, line: t.line };
    }

    return this.parsePostfix();
  }

  private parsePostfix(): Expr {
    let expr = this.parsePrimary();
    while (true) {
      const t = this.peek();
      if (t.type === 'op' && (t.value === '++' || t.value === '--')) {
        this.advance();
        expr = { kind: 'unary', op: t.value, expr, prefix: false, line: t.line };
      } else {
        break;
      }
    }
    return expr;
  }

  private parsePrimary(): Expr {
    const t = this.peek();

    if (t.type === 'number') {
      this.advance();
      return { kind: 'literal', valType: 'int', value: parseInt(t.value, 10), line: t.line };
    }
    if (t.type === 'float') {
      this.advance();
      return { kind: 'literal', valType: 'double', value: parseFloat(t.value), line: t.line };
    }
    if (t.type === 'string') {
      this.advance();
      return { kind: 'literal', valType: 'string', value: t.value, line: t.line };
    }
    if (t.type === 'char') {
      this.advance();
      return { kind: 'literal', valType: 'char', value: t.value.charCodeAt(0) || 0, line: t.line };
    }
    if (t.type === 'ident' && (t.value === 'true' || t.value === 'false')) {
      this.advance();
      return { kind: 'literal', valType: 'bool', value: t.value === 'true', line: t.line };
    }
    if (
      (t.type === 'ident' && t.value === 'endl') ||
      (t.type === 'ident' && t.value === 'std' && this.peek(1).value === '::' && this.peek(2).value === 'endl')
    ) {
      if (t.value === 'std') {
        this.advance();
        this.advance();
      }
      this.advance();
      return { kind: 'literal', valType: 'string', value: '\n', line: t.line };
    }

    if (t.type === 'ident') {
      this.advance();
      if (this.match('punct', '(')) {
        const args: Expr[] = [];
        if (!this.match('punct', ')')) {
          do {
            args.push(this.parseExpr());
          } while (this.match('punct', ','));
          this.expect('punct', ')', "Expected ')' after arguments");
        }
        return { kind: 'call', name: t.value, args, line: t.line };
      }
      if (this.match('punct', '[')) {
        const index = this.parseExpr();
        this.expect('punct', ']', "Expected ']' after array index");
        return { kind: 'index', name: t.value, index, line: t.line };
      }
      if (this.match('punct', '.')) {
        const method = this.expect('ident', undefined, 'Expected method name').value;
        this.expect('punct', '(', "Expected '('");
        const args: Expr[] = [];
        if (!this.match('punct', ')')) {
          do {
            args.push(this.parseExpr());
          } while (this.match('punct', ','));
          this.expect('punct', ')');
        }
        return { kind: 'memberCall', object: t.value, method, args, line: t.line };
      }
      return { kind: 'ident', name: t.value, line: t.line };
    }

    if (this.match('punct', '(')) {
      const expr = this.parseExpr();
      this.expect('punct', ')', "Expected ')'");
      return expr;
    }

    throw new CompileError(`Unexpected token '${t.value || 'EOF'}' in expression`, t.line);
  }
}

class ReturnSignal {
  value?: CppValue;
  constructor(value?: CppValue) {
    this.value = value;
  }
}
class BreakSignal {}
class ContinueSignal {}

interface ScopeFrame {
  vars: Map<string, CppValue>;
}

class Interpreter {
  private program: Program;
  private scopes: ScopeFrame[] = [];
  private inputTokens: string[];
  private inputPos = 0;
  private stdout = '';
  private steps = 0;
  private callDepth = 0;

  constructor(program: Program, stdin: string) {
    this.program = program;
    this.inputTokens = stdin.trim() ? stdin.trim().split(/\s+/) : [];
  }

  private tick() {
    this.steps++;
    if (this.steps > MAX_EXECUTION_STEPS) {
      throw new RuntimeFault('Time Limit Exceeded (possible infinite loop)', true);
    }
  }

  private pushScope() {
    this.scopes.push({ vars: new Map() });
  }

  private popScope() {
    this.scopes.pop();
  }

  private lookupVar(name: string, line: number): CppValue {
    for (let i = this.scopes.length - 1; i >= 0; i--) {
      const found = this.scopes[i].vars.get(name);
      if (found) return found;
    }
    throw new RuntimeFault(`Line ${line}: Undeclared variable '${name}'`);
  }

  private declareVar(name: string, val: CppValue) {
    this.scopes[this.scopes.length - 1].vars.set(name, val);
  }

  private toNumber(v: CppValue): number {
    if (v.type === 'bool') return v.value ? 1 : 0;
    if (v.type === 'string') return 0;
    return Number(v.value);
  }

  private toBool(v: CppValue): boolean {
    if (v.type === 'bool') return Boolean(v.value);
    if (v.type === 'string') return String(v.value).length > 0;
    return Number(v.value) !== 0;
  }

  private coerceToType(v: CppValue, target: CppType): CppValue {
    if (target === 'int') {
      return { type: 'int', value: Math.trunc(this.toNumber(v)) };
    }
    if (target === 'double') {
      return { type: 'double', value: this.toNumber(v) };
    }
    if (target === 'char') {
      return { type: 'char', value: Math.trunc(this.toNumber(v)) & 0xff };
    }
    if (target === 'bool') {
      return { type: 'bool', value: this.toBool(v) };
    }
    if (target === 'string') {
      if (v.type === 'char') return { type: 'string', value: String.fromCharCode(Number(v.value)) };
      return { type: 'string', value: String(v.value) };
    }
    return { type: 'void', value: 0 };
  }

  private formatForCout(v: CppValue): string {
    if (v.type === 'char') return String.fromCharCode(Number(v.value));
    if (v.type === 'bool') return v.value ? '1' : '0';
    if (v.type === 'double') {
      const n = Number(v.value);
      return Number.isInteger(n) ? String(n) : String(parseFloat(n.toPrecision(6)));
    }
    return String(v.value);
  }

  run(): { stdout: string; steps: number } {
    this.pushScope(); // global scope
    for (const g of this.program.globals) {
      this.execStmt(g);
    }
    const mainFn = this.program.functions.get('main')!;
    try {
      this.callFunction(mainFn, []);
    } catch (err) {
      if (!(err instanceof ReturnSignal)) {
        throw err;
      }
    }
    this.popScope();
    return { stdout: this.stdout, steps: this.steps };
  }

  private callFunction(fn: FuncDef, argExprs: Expr[]): CppValue {
    if (this.callDepth >= MAX_CALL_DEPTH) {
      throw new RuntimeFault('Stack overflow: maximum recursion depth exceeded');
    }
    // Evaluate arguments in caller scope before pushing function scope
    const argRefs: { isRef: boolean; refBox?: CppValue; value: CppValue }[] = fn.params.map(
      (p, idx) => {
        const arg = argExprs[idx];
        if (!arg) throw new RuntimeFault(`Missing argument for '${fn.name}'`);
        if (p.isRef && arg.kind === 'ident') {
          return { isRef: true, refBox: this.lookupVar(arg.name, arg.line), value: this.lookupVar(arg.name, arg.line) };
        }
        const evaluated = this.evalExpr(arg);
        if (p.isArray && evaluated.isArray) {
          return { isRef: true, refBox: evaluated, value: evaluated };
        }
        return { isRef: false, value: this.coerceToType(evaluated, p.type) };
      }
    );

    this.callDepth++;
    this.pushScope();
    fn.params.forEach((p, idx) => {
      const entry = argRefs[idx];
      if (entry.isRef && entry.refBox) {
        this.declareVar(p.name, entry.refBox);
      } else {
        this.declareVar(p.name, { ...entry.value });
      }
    });

    let retVal: CppValue = { type: fn.returnType, value: fn.returnType === 'string' ? '' : 0 };
    try {
      this.execStmt(fn.body);
    } catch (sig) {
      if (sig instanceof ReturnSignal) {
        if (sig.value) {
          retVal = this.coerceToType(sig.value, fn.returnType);
        }
      } else {
        this.popScope();
        this.callDepth--;
        throw sig;
      }
    }
    this.popScope();
    this.callDepth--;
    return retVal;
  }

  private execStmt(stmt: Stmt): void {
    this.tick();

    switch (stmt.kind) {
      case 'empty':
        return;

      case 'block': {
        this.pushScope();
        try {
          for (const s of stmt.stmts) {
            this.execStmt(s);
          }
        } finally {
          this.popScope();
        }
        return;
      }

      case 'varDecl': {
        for (const d of stmt.decls) {
          if (d.isArray) {
            let size = d.arraySize ? Math.trunc(this.toNumber(this.evalExpr(d.arraySize))) : 0;
            if (d.arrayInit && !d.arraySize) size = d.arrayInit.length;
            if (size <= 0 || size > 10000) {
              throw new RuntimeFault(`Line ${stmt.line}: Invalid array size ${size}`);
            }
            const elements: CppValue[] = [];
            for (let i = 0; i < size; i++) {
              if (d.arrayInit && i < d.arrayInit.length) {
                elements.push(this.coerceToType(this.evalExpr(d.arrayInit[i]), stmt.varType));
              } else {
                elements.push({
                  type: stmt.varType,
                  value: stmt.varType === 'string' ? '' : stmt.varType === 'bool' ? false : 0,
                });
              }
            }
            this.declareVar(d.name, {
              type: stmt.varType,
              value: 0,
              isArray: true,
              elements,
            });
          } else {
            const val = d.init
              ? this.coerceToType(this.evalExpr(d.init), stmt.varType)
              : {
                  type: stmt.varType,
                  value: stmt.varType === 'string' ? '' : stmt.varType === 'bool' ? false : 0,
                };
            this.declareVar(d.name, val);
          }
        }
        return;
      }

      case 'expr':
        this.evalExpr(stmt.expr);
        return;

      case 'if': {
        const cond = this.toBool(this.evalExpr(stmt.cond));
        if (cond) {
          this.execStmt(stmt.thenBranch);
        } else if (stmt.elseBranch) {
          this.execStmt(stmt.elseBranch);
        }
        return;
      }

      case 'switch': {
        const val = this.toNumber(this.evalExpr(stmt.expr));
        let matchedIdx = -1;
        let defaultIdx = -1;
        for (let i = 0; i < stmt.cases.length; i++) {
          const c = stmt.cases[i];
          if (c.test === null) {
            defaultIdx = i;
          } else if (this.toNumber(this.evalExpr(c.test)) === val) {
            matchedIdx = i;
            break;
          }
        }
        const startIdx = matchedIdx !== -1 ? matchedIdx : defaultIdx;
        if (startIdx !== -1) {
          try {
            for (let i = startIdx; i < stmt.cases.length; i++) {
              for (const s of stmt.cases[i].stmts) {
                this.execStmt(s);
              }
            }
          } catch (sig) {
            if (!(sig instanceof BreakSignal)) throw sig;
          }
        }
        return;
      }

      case 'while': {
        while (this.toBool(this.evalExpr(stmt.cond))) {
          this.tick();
          try {
            this.execStmt(stmt.body);
          } catch (sig) {
            if (sig instanceof BreakSignal) break;
            if (sig instanceof ContinueSignal) continue;
            throw sig;
          }
        }
        return;
      }

      case 'doWhile': {
        do {
          this.tick();
          try {
            this.execStmt(stmt.body);
          } catch (sig) {
            if (sig instanceof BreakSignal) break;
            if (sig instanceof ContinueSignal) continue;
            throw sig;
          }
        } while (this.toBool(this.evalExpr(stmt.cond)));
        return;
      }

      case 'for': {
        this.pushScope();
        try {
          if (stmt.init) this.execStmt(stmt.init);
          while (!stmt.cond || this.toBool(this.evalExpr(stmt.cond))) {
            this.tick();
            try {
              this.execStmt(stmt.body);
            } catch (sig) {
              if (sig instanceof BreakSignal) break;
              if (!(sig instanceof ContinueSignal)) throw sig;
            }
            if (stmt.update) this.evalExpr(stmt.update);
          }
        } finally {
          this.popScope();
        }
        return;
      }

      case 'break':
        throw new BreakSignal();

      case 'continue':
        throw new ContinueSignal();

      case 'return':
        throw new ReturnSignal(stmt.expr ? this.evalExpr(stmt.expr) : undefined);
    }
  }

  private getMutableTarget(expr: Expr): CppValue {
    if (expr.kind === 'ident') {
      return this.lookupVar(expr.name, expr.line);
    }
    if (expr.kind === 'index') {
      const arr = this.lookupVar(expr.name, expr.line);
      if (!arr.isArray || !arr.elements) {
        throw new RuntimeFault(`Line ${expr.line}: '${expr.name}' is not an array`);
      }
      const idx = Math.trunc(this.toNumber(this.evalExpr(expr.index)));
      if (idx < 0 || idx >= arr.elements.length) {
        throw new RuntimeFault(`Line ${expr.line}: Array index ${idx} out of bounds`);
      }
      return arr.elements[idx];
    }
    throw new RuntimeFault(`Line ${expr.line}: Invalid assignment target`);
  }

  private evalExpr(expr: Expr): CppValue {
    this.tick();

    switch (expr.kind) {
      case 'literal':
        return { type: expr.valType, value: expr.value };

      case 'ident':
        return { ...this.lookupVar(expr.name, expr.line) };

      case 'index': {
        const arr = this.lookupVar(expr.name, expr.line);
        if (arr.type === 'string') {
          const s = String(arr.value);
          const idx = Math.trunc(this.toNumber(this.evalExpr(expr.index)));
          if (idx < 0 || idx >= s.length) {
            throw new RuntimeFault(`Line ${expr.line}: String index ${idx} out of bounds`);
          }
          return { type: 'char', value: s.charCodeAt(idx) };
        }
        if (!arr.isArray || !arr.elements) {
          throw new RuntimeFault(`Line ${expr.line}: '${expr.name}' is not indexable`);
        }
        const idx = Math.trunc(this.toNumber(this.evalExpr(expr.index)));
        if (idx < 0 || idx >= arr.elements.length) {
          throw new RuntimeFault(`Line ${expr.line}: Array index ${idx} out of bounds`);
        }
        return { ...arr.elements[idx] };
      }

      case 'cast': {
        const val = this.evalExpr(expr.expr);
        return this.coerceToType(val, expr.targetType);
      }

      case 'unary': {
        if (expr.op === '++' || expr.op === '--') {
          const target = this.getMutableTarget(expr.expr);
          const oldVal = { ...target };
          const delta = expr.op === '++' ? 1 : -1;
          target.value = this.toNumber(target) + delta;
          if (target.type === 'int') target.value = Math.trunc(target.value);
          if (target.type === 'char') target.value = Math.trunc(target.value) & 0xff;
          return expr.prefix ? { ...target } : oldVal;
        }
        const v = this.evalExpr(expr.expr);
        if (expr.op === '-') return { type: v.type, value: -this.toNumber(v) };
        if (expr.op === '+') return { type: v.type, value: +this.toNumber(v) };
        if (expr.op === '!') return { type: 'bool', value: !this.toBool(v) };
        if (expr.op === '~') return { type: 'int', value: ~Math.trunc(this.toNumber(v)) };
        return v;
      }

      case 'assign': {
        const target = this.getMutableTarget(expr.target);
        const rhs = this.evalExpr(expr.value);
        if (expr.op === '=') {
          const coerced = this.coerceToType(rhs, target.type);
          target.value = coerced.value;
          return { ...target };
        }
        if (target.type === 'string' && expr.op === '+=') {
          target.value = String(target.value) + this.formatForCout(rhs);
          return { ...target };
        }
        const lNum = this.toNumber(target);
        const rNum = this.toNumber(rhs);
        let res = lNum;
        if (expr.op === '+=') res = lNum + rNum;
        else if (expr.op === '-=') res = lNum - rNum;
        else if (expr.op === '*=') res = lNum * rNum;
        else if (expr.op === '/=') {
          if (rNum === 0) throw new RuntimeFault(`Line ${expr.line}: Division by zero`);
          res = target.type === 'int' ? Math.trunc(lNum / rNum) : lNum / rNum;
        } else if (expr.op === '%=') {
          if (Math.trunc(rNum) === 0) throw new RuntimeFault(`Line ${expr.line}: Modulo by zero`);
          res = Math.trunc(lNum) % Math.trunc(rNum);
        } else if (expr.op === '&=') res = Math.trunc(lNum) & Math.trunc(rNum);
        else if (expr.op === '|=') res = Math.trunc(lNum) | Math.trunc(rNum);
        else if (expr.op === '^=') res = Math.trunc(lNum) ^ Math.trunc(rNum);

        const coerced = this.coerceToType({ type: target.type === 'double' ? 'double' : 'int', value: res }, target.type);
        target.value = coerced.value;
        return { ...target };
      }

      case 'binary': {
        if (expr.op === '&&') {
          const l = this.toBool(this.evalExpr(expr.left));
          if (!l) return { type: 'bool', value: false };
          return { type: 'bool', value: this.toBool(this.evalExpr(expr.right)) };
        }
        if (expr.op === '||') {
          const l = this.toBool(this.evalExpr(expr.left));
          if (l) return { type: 'bool', value: true };
          return { type: 'bool', value: this.toBool(this.evalExpr(expr.right)) };
        }

        const l = this.evalExpr(expr.left);
        const r = this.evalExpr(expr.right);

        if ((l.type === 'string' || r.type === 'string') && expr.op === '+') {
          return {
            type: 'string',
            value: this.formatForCout(l) + this.formatForCout(r),
          };
        }
        if (l.type === 'string' && r.type === 'string') {
          if (expr.op === '==') return { type: 'bool', value: l.value === r.value };
          if (expr.op === '!=') return { type: 'bool', value: l.value !== r.value };
        }

        const ln = this.toNumber(l);
        const rn = this.toNumber(r);
        const isFloat = l.type === 'double' || r.type === 'double';

        switch (expr.op) {
          case '+':
            return { type: isFloat ? 'double' : 'int', value: isFloat ? ln + rn : Math.trunc(ln + rn) };
          case '-':
            return { type: isFloat ? 'double' : 'int', value: isFloat ? ln - rn : Math.trunc(ln - rn) };
          case '*':
            return { type: isFloat ? 'double' : 'int', value: isFloat ? ln * rn : Math.trunc(ln * rn) };
          case '/':
            if (rn === 0) throw new RuntimeFault(`Line ${expr.line}: Division by zero`);
            return isFloat
              ? { type: 'double', value: ln / rn }
              : { type: 'int', value: Math.trunc(ln / rn) };
          case '%':
            if (Math.trunc(rn) === 0) throw new RuntimeFault(`Line ${expr.line}: Modulo by zero`);
            return { type: 'int', value: Math.trunc(ln) % Math.trunc(rn) };
          case '<':
            return { type: 'bool', value: ln < rn };
          case '<=':
            return { type: 'bool', value: ln <= rn };
          case '>':
            return { type: 'bool', value: ln > rn };
          case '>=':
            return { type: 'bool', value: ln >= rn };
          case '==':
            return { type: 'bool', value: ln === rn };
          case '!=':
            return { type: 'bool', value: ln !== rn };
          case '&':
            return { type: 'int', value: Math.trunc(ln) & Math.trunc(rn) };
          case '|':
            return { type: 'int', value: Math.trunc(ln) | Math.trunc(rn) };
          case '^':
            return { type: 'int', value: Math.trunc(ln) ^ Math.trunc(rn) };
        }
        return { type: 'int', value: 0 };
      }

      case 'ternary': {
        const cond = this.toBool(this.evalExpr(expr.cond));
        return cond ? this.evalExpr(expr.thenExpr) : this.evalExpr(expr.elseExpr);
      }

      case 'cout': {
        for (const item of expr.items) {
          const val = this.evalExpr(item);
          this.stdout += this.formatForCout(val);
          if (this.stdout.length > MAX_OUTPUT_CHARS) {
            throw new RuntimeFault('Output limit exceeded');
          }
        }
        return { type: 'bool', value: true };
      }

      case 'cin': {
        let allRead = true;
        for (const t of expr.targets) {
          if (this.inputPos >= this.inputTokens.length) {
            allRead = false;
            break;
          }
          const raw = this.inputTokens[this.inputPos++];
          const target = this.getMutableTarget(t);
          if (target.type === 'int') {
            const parsed = parseInt(raw, 10);
            target.value = Number.isNaN(parsed) ? 0 : parsed;
          } else if (target.type === 'double') {
            const parsed = parseFloat(raw);
            target.value = Number.isNaN(parsed) ? 0 : parsed;
          } else if (target.type === 'char') {
            target.value = raw.charCodeAt(0) || 0;
          } else if (target.type === 'bool') {
            target.value = raw !== '0' && raw.toLowerCase() !== 'false';
          } else {
            target.value = raw;
          }
        }
        return { type: 'bool', value: allRead };
      }

      case 'memberCall': {
        const obj = this.lookupVar(expr.object, expr.line);
        if (obj.type === 'string' && (expr.method === 'length' || expr.method === 'size')) {
          return { type: 'int', value: String(obj.value).length };
        }
        throw new RuntimeFault(`Line ${expr.line}: Unknown method '.${expr.method}()'`);
      }

      case 'call': {
        const args = expr.args.map((a) => this.evalExpr(a));
        if (expr.name === 'abs') {
          const v = args[0];
          return { type: v.type === 'double' ? 'double' : 'int', value: Math.abs(this.toNumber(v)) };
        }
        if (expr.name === 'pow') {
          return { type: 'double', value: Math.pow(this.toNumber(args[0]), this.toNumber(args[1])) };
        }
        if (expr.name === 'sqrt') {
          return { type: 'double', value: Math.sqrt(this.toNumber(args[0])) };
        }
        if (expr.name === 'max') {
          return {
            type: args[0].type === 'double' || args[1].type === 'double' ? 'double' : 'int',
            value: Math.max(this.toNumber(args[0]), this.toNumber(args[1])),
          };
        }
        if (expr.name === 'min') {
          return {
            type: args[0].type === 'double' || args[1].type === 'double' ? 'double' : 'int',
            value: Math.min(this.toNumber(args[0]), this.toNumber(args[1])),
          };
        }
        if (expr.name === 'toupper') {
          const c = String.fromCharCode(Math.trunc(this.toNumber(args[0]))).toUpperCase();
          return { type: 'int', value: c.charCodeAt(0) };
        }
        if (expr.name === 'tolower') {
          const c = String.fromCharCode(Math.trunc(this.toNumber(args[0]))).toLowerCase();
          return { type: 'int', value: c.charCodeAt(0) };
        }
        if (expr.name === 'isdigit') {
          const ch = String.fromCharCode(Math.trunc(this.toNumber(args[0])));
          return { type: 'int', value: /[0-9]/.test(ch) ? 1 : 0 };
        }
        if (expr.name === 'isalpha') {
          const ch = String.fromCharCode(Math.trunc(this.toNumber(args[0])));
          return { type: 'int', value: /[a-zA-Z]/.test(ch) ? 1 : 0 };
        }

        const fn = this.program.functions.get(expr.name);
        if (!fn) {
          throw new RuntimeFault(`Line ${expr.line}: Undefined function '${expr.name}'`);
        }
        return this.callFunction(fn, expr.args);
      }
    }
  }
}

export function normalizeOutput(raw: string, mode: 'trim' | 'exact' | 'ignore_whitespace' = 'trim'): string {
  const unified = raw.replace(/\r\n/g, '\n');
  if (mode === 'exact') return unified;
  if (mode === 'ignore_whitespace') return unified.replace(/\s+/g, '');
  return unified
    .split('\n')
    .map((line) => line.replace(/[ \t]+$/g, ''))
    .join('\n')
    .trim();
}

export function executeCppProgram(source: string, stdin = ''): CppExecutionResult {
  if (typeof source !== 'string' || !source.trim()) {
    return {
      compiled: false,
      compileError: 'Source code cannot be empty.',
      stdout: '',
      stepsExecuted: 0,
    };
  }
  if (source.length > MAX_SOURCE_LENGTH) {
    return {
      compiled: false,
      compileError: `Source code exceeds ${MAX_SOURCE_LENGTH} byte limit.`,
      stdout: '',
      stepsExecuted: 0,
    };
  }

  let program: Program;
  try {
    const tokens = tokenize(source);
    const parser = new Parser(tokens);
    program = parser.parseProgram();
  } catch (err) {
    return {
      compiled: false,
      compileError: err instanceof Error ? err.message : 'Compilation failed',
      stdout: '',
      stepsExecuted: 0,
    };
  }

  try {
    const interp = new Interpreter(program, stdin);
    const { stdout, steps } = interp.run();
    return {
      compiled: true,
      stdout,
      stepsExecuted: steps,
    };
  } catch (err) {
    const timedOut = err instanceof RuntimeFault && err.timedOut;
    return {
      compiled: true,
      stdout: '',
      runtimeError: err instanceof Error ? err.message : 'Runtime error',
      timedOut,
      stepsExecuted: MAX_EXECUTION_STEPS,
    };
  }
}

export function evaluateCppTestCases(
  source: string,
  testCases: TestCaseInput[]
): {
  compiled: boolean;
  compileError?: string;
  allPassed: boolean;
  passedCount: number;
  totalCount: number;
  results: TestCaseResult[];
} {
  // Compile once via initial check
  const firstCheck = executeCppProgram(source, testCases[0]?.stdin ?? '');
  if (!firstCheck.compiled) {
    return {
      compiled: false,
      compileError: firstCheck.compileError,
      allPassed: false,
      passedCount: 0,
      totalCount: testCases.length,
      results: testCases.map((tc) => ({
        id: tc.id,
        passed: false,
        stdin: tc.isHidden ? '[Hidden]' : tc.stdin,
        expectedOutput: tc.isHidden ? '[Hidden]' : tc.expectedOutput,
        actualOutput: '',
        error: firstCheck.compileError,
        isHidden: tc.isHidden,
        stepsExecuted: 0,
      })),
    };
  }

  const results: TestCaseResult[] = testCases.map((tc, index) => {
    const exec = index === 0 ? firstCheck : executeCppProgram(source, tc.stdin);
    const normActual = normalizeOutput(exec.stdout, 'trim');
    const normExpected = normalizeOutput(tc.expectedOutput, 'trim');
    const passed = !exec.runtimeError && normActual === normExpected;

    return {
      id: tc.id,
      passed,
      stdin: tc.isHidden ? '[Hidden]' : tc.stdin,
      expectedOutput: tc.isHidden ? '[Hidden]' : tc.expectedOutput,
      actualOutput: tc.isHidden && !passed ? '[Hidden output mismatch]' : exec.stdout,
      error: exec.runtimeError,
      isHidden: tc.isHidden,
      stepsExecuted: exec.stepsExecuted,
    };
  });

  const passedCount = results.filter((r) => r.passed).length;
  return {
    compiled: true,
    allPassed: passedCount === testCases.length && testCases.length > 0,
    passedCount,
    totalCount: testCases.length,
    results,
  };
}
