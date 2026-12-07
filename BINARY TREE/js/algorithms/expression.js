/**
 * Expression Tree Engine:
 * - Tokenizes Infix, Prefix, and Postfix expressions (multi-digit numbers, decimals, variables, + - * / ^, parens)
 * - Validates syntax and rejects malformed expressions
 * - Animated Stack-based Construction steps
 * - Reconstructs Prefix (Preorder), Postfix (Postorder), and Infix (Inorder with parens)
 * - Evaluates bottom-up from leaves to root, handling variables and division by zero
 */

import { cloneTree, createTreeNode, updateHeights } from '../tree-core.js';

const PRECEDENCE = { '+': 1, '-': 1, '*': 2, '/': 2, '^': 3 };
const RIGHT_ASSOC = new Set(['^']);

export function isOperatorToken(tok) {
  return Object.prototype.hasOwnProperty.call(PRECEDENCE, tok);
}

export function tokenizeExpression(expr) {
  const s = String(expr || '').trim();
  if (!s) return { error: 'Please enter a mathematical expression.' };

  const tokens = [];
  let i = 0;
  while (i < s.length) {
    const ch = s[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if ('()+-*/^'.includes(ch)) {
      // Support unary minus in infix/postfix? Check if unary minus precedes a number when at start or after ( or operator
      if (
        ch === '-' &&
        (tokens.length === 0 || tokens[tokens.length - 1] === '(' || isOperatorToken(tokens[tokens.length - 1])) &&
        i + 1 < s.length &&
        /[0-9.]/.test(s[i + 1])
      ) {
        let num = '-';
        i++;
        let dotCount = 0;
        while (i < s.length && /[0-9.]/.test(s[i])) {
          if (s[i] === '.') dotCount++;
          if (dotCount > 1) return { error: `Malformed number near "${num}."` };
          num += s[i++];
        }
        tokens.push(num);
        continue;
      }
      tokens.push(ch);
      i++;
      continue;
    }
    if (/[0-9.]/.test(ch)) {
      let num = '';
      let dotCount = 0;
      while (i < s.length && /[0-9.]/.test(s[i])) {
        if (s[i] === '.') dotCount++;
        if (dotCount > 1) return { error: `Malformed decimal number near "${num}."` };
        num += s[i++];
      }
      if (num === '.') return { error: 'Standalone "." is not a valid number.' };
      tokens.push(num);
      continue;
    }
    if (/[a-zA-Z_]/.test(ch)) {
      let id = '';
      while (i < s.length && /[a-zA-Z0-9_]/.test(s[i])) {
        id += s[i++];
      }
      tokens.push(id);
      continue;
    }
    return { error: `Unsupported character "${ch}" in expression.` };
  }
  return { tokens };
}

export function infixToPostfix(tokens) {
  const output = [];
  const opStack = [];
  let expectOperand = true;
  let parenDepth = 0;

  for (const tok of tokens) {
    if (tok === '(') {
      if (!expectOperand) return { error: 'Missing operator before "(".' };
      parenDepth++;
      opStack.push(tok);
    } else if (tok === ')') {
      if (expectOperand) return { error: 'Empty parentheses or missing operand before ")".' };
      parenDepth--;
      if (parenDepth < 0) return { error: 'Unmatched closing parenthesis ")".' };
      while (opStack.length && opStack[opStack.length - 1] !== '(') {
        output.push(opStack.pop());
      }
      opStack.pop();
      expectOperand = false;
    } else if (isOperatorToken(tok)) {
      if (expectOperand) return { error: `Unexpected operator "${tok}" without a left operand.` };
      while (
        opStack.length &&
        opStack[opStack.length - 1] !== '(' &&
        (PRECEDENCE[opStack[opStack.length - 1]] > PRECEDENCE[tok] ||
          (PRECEDENCE[opStack[opStack.length - 1]] === PRECEDENCE[tok] && !RIGHT_ASSOC.has(tok)))
      ) {
        output.push(opStack.pop());
      }
      opStack.push(tok);
      expectOperand = true;
    } else {
      if (!expectOperand) return { error: `Unexpected operand "${tok}" without an operator before it.` };
      output.push(tok);
      expectOperand = false;
    }
  }

  if (parenDepth !== 0) return { error: 'Unclosed "(" parenthesis in expression.' };
  if (expectOperand) return { error: 'Expression cannot end with an operator.' };

  while (opStack.length) {
    output.push(opStack.pop());
  }
  return { postfix: output };
}

export function buildExpressionTreeSteps(expr, notation = 'infix', allocator) {
  const tokRes = tokenizeExpression(expr);
  if (tokRes.error) return { error: tokRes.error, root: null, steps: [] };
  let tokens = tokRes.tokens;

  if (notation === 'infix') {
    const conv = infixToPostfix(tokens);
    if (conv.error) return { error: conv.error, root: null, steps: [] };
    tokens = conv.postfix;
  } else {
    if (tokens.includes('(') || tokens.includes(')')) {
      return { error: `Parentheses are not used in ${notation} notation.`, root: null, steps: [] };
    }
  }

  const steps = [];
  const stack = [];
  const order = notation === 'prefix' ? [...tokens].reverse() : tokens;

  const emit = (currentRoot, hl = {}, msg = '', codeLine = '', vars = {}) => {
    steps.push({
      tree: currentRoot ? cloneTree(currentRoot) : null,
      highlights: hl,
      auxStructure: {
        label: 'Expression Node Stack (Bottom -> Top)',
        mode: 'stack',
        items: stack.map((n) => String(n.data)),
      },
      message: msg,
      codeLine,
      variables: vars,
      comparisons: 0,
      rotations: 0,
    });
  };

  for (let idx = 0; idx < order.length; idx++) {
    const tok = order[idx];
    if (!isOperatorToken(tok)) {
      const node = createTreeNode(allocator, tok, { isOp: false });
      stack.push(node);
      emit(
        stack[stack.length - 1],
        { [node.id]: 'found' },
        `Token "${tok}" is an operand -> allocated leaf node and pushed onto stack.`,
        'push_operand',
        { token: tok, stackSize: stack.length }
      );
    } else {
      if (stack.length < 2) {
        return { error: `Malformed ${notation} expression: operator "${tok}" requires 2 operands.`, root: null, steps: [] };
      }
      const node = createTreeNode(allocator, tok, { isOp: true });
      if (notation === 'prefix') {
        node.left = stack.pop();
        node.right = stack.pop();
      } else {
        node.right = stack.pop();
        node.left = stack.pop();
      }
      updateHeights(node);
      stack.push(node);
      emit(
        node,
        { [node.id]: 'active', [node.left.id]: 'visited', [node.right.id]: 'visited' },
        `Token "${tok}" is an operator -> popped (${node.left.data}) and (${node.right.data}), linked as children, and pushed subtree "${tok}" onto stack.`,
        'build_operator',
        { op: tok, left: node.left.data, right: node.right.data, stackSize: stack.length }
      );
    }
  }

  if (stack.length !== 1) {
    return { error: `Malformed ${notation} expression: leftover operands remain on stack.`, root: null, steps: [] };
  }

  const root = stack[0];
  updateHeights(root);
  const notations = getExpressionNotations(root);
  emit(
    root,
    { [root.id]: 'found' },
    `Expression Tree complete! Infix: ${notations.infix} | Prefix: ${notations.prefix} | Postfix: ${notations.postfix}`,
    'done',
    { root: root.data }
  );

  return { root, notations, variablesUsed: extractExpressionVariables(root), steps };
}

export function extractExpressionVariables(root) {
  const vars = new Set();
  function walk(n) {
    if (!n) return;
    if (!n.isOp && isNaN(Number(n.data))) vars.add(String(n.data));
    walk(n.left);
    walk(n.right);
  }
  walk(root);
  return Array.from(vars);
}

export function getExpressionNotations(root) {
  if (!root) return { infix: '', prefix: '', postfix: '' };

  function pre(n) {
    if (!n) return [];
    return [n.data, ...pre(n.left), ...pre(n.right)];
  }
  function post(n) {
    if (!n) return [];
    return [...post(n.left), ...post(n.right), n.data];
  }
  function inf(n) {
    if (!n) return '';
    if (!n.left && !n.right) return String(n.data);
    return `(${inf(n.left)} ${n.data} ${inf(n.right)})`;
  }
  return {
    infix: inf(root),
    prefix: pre(root).join(' '),
    postfix: post(root).join(' '),
  };
}

export function evaluateExpressionSteps(root, varValues = {}) {
  if (!root) return { error: 'Build an Expression Tree first.', steps: [] };
  const steps = [];
  const working = cloneTree(root);

  function evalRec(node) {
    if (!node) return { ok: true, val: 0 };
    if (!node.left && !node.right) {
      const raw = String(node.data);
      let num = Number(raw);
      if (Number.isNaN(num)) {
        if (Object.prototype.hasOwnProperty.call(varValues, raw) && Number.isFinite(Number(varValues[raw]))) {
          num = Number(varValues[raw]);
        } else {
          return { error: `Missing numeric value for variable "${raw}". Enter a value in Variable Bindings.` };
        }
      }
      node.evaluatedVal = num;
      steps.push({
        tree: cloneTree(working),
        highlights: { [node.id]: 'visited' },
        message: `Leaf operand "${raw}" evaluates to ${num}.`,
        codeLine: 'eval_leaf',
        variables: { node: raw, value: num },
        comparisons: 0,
        rotations: 0,
      });
      return { ok: true, val: num };
    }

    const lRes = evalRec(node.left);
    if (lRes.error) return lRes;
    const rRes = evalRec(node.right);
    if (rRes.error) return rRes;

    const a = lRes.val;
    const b = rRes.val;
    let res = 0;
    if (node.data === '+') res = a + b;
    else if (node.data === '-') res = a - b;
    else if (node.data === '*') res = a * b;
    else if (node.data === '/') {
      if (b === 0) {
        steps.push({
          tree: cloneTree(working),
          highlights: { [node.id]: 'delete', [node.right.id]: 'delete' },
          message: `Division by zero error at operator "/" (${a} / 0)!`,
          codeLine: 'div_zero',
          variables: { left: a, right: b },
          comparisons: 0,
          rotations: 0,
        });
        return { error: `Division by zero detected (${a} / 0).` };
      }
      res = a / b;
    } else if (node.data === '^') {
      res = Math.pow(a, b);
    }
    res = Number.isInteger(res) ? res : Number(res.toFixed(4));
    node.evaluatedVal = res;

    steps.push({
      tree: cloneTree(working),
      highlights: { [node.id]: 'found', [node.left.id]: 'visited', [node.right.id]: 'visited' },
      message: `Evaluated subtree "${node.data}": ${a} ${node.data} ${b} = ${res}.`,
      codeLine: 'eval_op',
      variables: { op: node.data, left: a, right: b, result: res },
      comparisons: 0,
      rotations: 0,
    });
    return { ok: true, val: res };
  }

  const out = evalRec(working);
  if (out.error) return { error: out.error, steps };
  return { result: out.val, root: working, steps };
}
