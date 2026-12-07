/**
 * expression-tree.js
 * Interactive Expression Tree Laboratory:
 * - Tokenizer & Shunting-yard / recursive-descent parser with operator precedence
 * - Builds binary expression tree supporting +, -, *, /, (), multi-digit numbers, variables
 * - Generates Preorder (Prefix), Inorder (Infix), Postorder (Postfix) & animated Postorder evaluation
 * - Handles syntax errors, missing variables, and division by zero
 */
(function (global) {
  'use strict';

  var TTV = global.TreeTraversalViz;

  var PRECEDENCE = { '+': 1, '-': 1, '*': 2, '/': 2 };

  function tokenizeExpression(expr) {
    var s = String(expr || '').trim();
    if (!s) return { ok: false, error: 'Expression cannot be empty.' };

    var tokens = [];
    var i = 0;
    while (i < s.length) {
      var ch = s[i];
      if (/\s/.test(ch)) { i++; continue; }

      if (/[0-9]/.test(ch)) {
        var numStr = '';
        while (i < s.length && /[0-9.]/.test(s[i])) {
          numStr += s[i++];
        }
        if (!/^\d+(\.\d+)?$/.test(numStr)) {
          return { ok: false, error: 'Malformed number "' + numStr + '".' };
        }
        tokens.push({ type: 'num', value: parseFloat(numStr), raw: numStr });
        continue;
      }

      if (/[a-zA-Z_]/.test(ch)) {
        var varStr = '';
        while (i < s.length && /[a-zA-Z0-9_]/.test(s[i])) {
          varStr += s[i++];
        }
        tokens.push({ type: 'var', value: varStr, raw: varStr });
        continue;
      }

      if (ch === '+' || ch === '-' || ch === '*' || ch === '/') {
        tokens.push({ type: 'op', value: ch, raw: ch });
        i++;
        continue;
      }

      if (ch === '(' || ch === ')') {
        tokens.push({ type: 'paren', value: ch, raw: ch });
        i++;
        continue;
      }

      return { ok: false, error: 'Unsupported character "' + ch + '" in expression.' };
    }
    return { ok: true, tokens: tokens };
  }

  /**
   * Parse tokens into a binary expression tree using Shunting-Yard.
   */
  function parseExpressionToTree(expr) {
    var tokRes = tokenizeExpression(expr);
    if (!tokRes.ok) return tokRes;
    var tokens = tokRes.tokens;

    var outputStack = [];
    var opStack = [];
    var seq = 1;
    var variables = {};

    function newExprNode(val, kind, left, right) {
      var id = 'ex' + (seq++);
      return {
        id: id,
        value: val,
        kind: kind, // 'op' | 'num' | 'var'
        addr: TTV.formatSimAddress(seq),
        left: left || null,
        right: right || null
      };
    }

    function applyOperator(op) {
      if (outputStack.length < 2) {
        throw new Error('Syntax error: missing operand for operator "' + op + '".');
      }
      var right = outputStack.pop();
      var left = outputStack.pop();
      outputStack.push(newExprNode(op, 'op', left, right));
    }

    try {
      var expectOperand = true;
      for (var i = 0; i < tokens.length; i++) {
        var t = tokens[i];
        if (t.type === 'num' || t.type === 'var') {
          if (!expectOperand) {
            throw new Error('Unexpected operand "' + t.raw + '" — missing operator.');
          }
          if (t.type === 'var') variables[t.value] = true;
          outputStack.push(newExprNode(t.raw, t.type, null, null));
          expectOperand = false;
        } else if (t.type === 'paren' && t.value === '(') {
          if (!expectOperand) {
            throw new Error('Unexpected "(" — missing operator before parenthesis.');
          }
          opStack.push(t);
          expectOperand = true;
        } else if (t.type === 'paren' && t.value === ')') {
          if (expectOperand) {
            throw new Error('Empty parentheses or missing operand before ")".');
          }
          while (opStack.length > 0 && opStack[opStack.length - 1].value !== '(') {
            applyOperator(opStack.pop().value);
          }
          if (opStack.length === 0) {
            throw new Error('Mismatched closing parenthesis ")".');
          }
          opStack.pop(); // pop '('
          expectOperand = false;
        } else if (t.type === 'op') {
          if (expectOperand) {
            throw new Error('Unexpected operator "' + t.value + '" — expected an operand.');
          }
          while (
            opStack.length > 0 &&
            opStack[opStack.length - 1].type === 'op' &&
            PRECEDENCE[opStack[opStack.length - 1].value] >= PRECEDENCE[t.value]
          ) {
            applyOperator(opStack.pop().value);
          }
          opStack.push(t);
          expectOperand = true;
        }
      }

      if (expectOperand) {
        throw new Error('Expression ends unexpectedly with an operator or "(".');
      }

      while (opStack.length > 0) {
        var top = opStack.pop();
        if (top.value === '(') {
          throw new Error('Unclosed opening parenthesis "(".');
        }
        applyOperator(top.value);
      }

      if (outputStack.length !== 1) {
        throw new Error('Invalid expression structure.');
      }

      return {
        ok: true,
        root: outputStack[0],
        variables: Object.keys(variables)
      };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  }

  /**
   * Compute Prefix, Parenthesized Infix, and Postfix strings from expression tree.
   */
  function getNotations(root) {
    if (!root) return { prefix: '', infix: '', postfix: '' };

    function pre(n) {
      if (!n) return [];
      return [n.value].concat(pre(n.left)).concat(pre(n.right));
    }
    function post(n) {
      if (!n) return [];
      return post(n.left).concat(post(n.right)).concat([n.value]);
    }
    function inf(n, isRoot) {
      if (!n) return '';
      if (!n.left && !n.right) return String(n.value);
      var inner = inf(n.left, false) + ' ' + n.value + ' ' + inf(n.right, false);
      return isRoot ? inner : '(' + inner + ')';
    }

    return {
      prefix: pre(root).join(' '),
      infix: inf(root, true),
      postfix: post(root).join(' ')
    };
  }

  /**
   * Evaluate an expression tree using Postorder traversal with step-by-step trace.
   */
  function evaluateExpressionTree(root, varMap) {
    if (!root) return { ok: false, error: 'Empty expression tree.' };
    varMap = varMap || {};
    var trace = [];

    function evalNode(node) {
      if (!node.left && !node.right) {
        var numVal;
        if (node.kind === 'num' || /^-?\d+(\.\d+)?$/.test(String(node.value))) {
          numVal = parseFloat(node.value);
        } else {
          if (!Object.prototype.hasOwnProperty.call(varMap, node.value) || varMap[node.value] === '' || varMap[node.value] === null || varMap[node.value] === undefined) {
            throw new Error('Missing numeric value for variable "' + node.value + '".');
          }
          numVal = Number(varMap[node.value]);
          if (isNaN(numVal) || !isFinite(numVal)) {
            throw new Error('Invalid numeric value for variable "' + node.value + '".');
          }
        }
        trace.push({ nodeId: node.id, label: node.value, result: numVal, msg: 'Operand ' + node.value + ' = ' + numVal });
        return numVal;
      }

      var leftVal = evalNode(node.left);
      var rightVal = evalNode(node.right);
      var res;
      switch (node.value) {
        case '+': res = leftVal + rightVal; break;
        case '-': res = leftVal - rightVal; break;
        case '*': res = leftVal * rightVal; break;
        case '/':
          if (rightVal === 0) {
            throw new Error('Division by zero encountered while evaluating (' + leftVal + ' / 0).');
          }
          res = leftVal / rightVal;
          break;
        default:
          throw new Error('Unknown operator "' + node.value + '".');
      }
      res = Math.round(res * 1e9) / 1e9;
      trace.push({
        nodeId: node.id,
        label: node.value,
        result: res,
        msg: 'Postorder evaluate: ' + leftVal + ' ' + node.value + ' ' + rightVal + ' = ' + res
      });
      return res;
    }

    try {
      var finalValue = evalNode(root);
      return { ok: true, result: finalValue, trace: trace };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  }

  /**
   * UI Studio Component
   */
  function ExpressionStudio(container, getMode3DFn) {
    this.container = typeof container === 'string' ? document.querySelector(container) : container;
    this.getMode3D = getMode3DFn;
    this.expr = '(A + B) * (C - D)';
    this.varValues = { A: 5, B: 3, C: 10, D: 4 };
    this.root = null;
    this.variables = [];
    this.renderer = null;
    this.ctrl = null;
    this.mode = 'postfix'; // 'prefix' | 'infix' | 'postfix'
    this._mount();
  }

  ExpressionStudio.prototype._mount = function () {
    if (!this.container) return;
    var self = this;

    this.container.innerHTML = [
      '<div class="ttv-studio-bar">',
      '  <div class="ttv-expr-input-row">',
      '    <label for="ttv-expr-input"><strong>Arithmetic Expression:</strong></label>',
      '    <input id="ttv-expr-input" class="ttv-input" type="text" value="(A + B) * (C - D)" placeholder="e.g. (A + B) * (C - D) or (12 + 8) / 4">',
      '    <button class="ttv-btn ttv-btn-primary" id="ttv-expr-build">Build Tree</button>',
      '    <button class="ttv-btn" id="ttv-expr-sample1">Default: (A+B)*(C-D)</button>',
      '    <button class="ttv-btn" id="ttv-expr-sample2">Numeric: (12 + 8) * (9 - 4) / 5</button>',
      '  </div>',
      '</div>',
      '<div id="ttv-expr-err" class="ttv-error-banner" style="display:none;"></div>',
      '<div class="ttv-expr-grid">',
      '  <div class="ttv-expr-main">',
      '    <div class="ttv-comp-toolbar">',
      '      <div class="ttv-btn-group">',
      '        <label>Animate Notation:</label>',
      '        <select id="ttv-expr-mode" class="ttv-select">',
      '          <option value="preorder-rec">Preorder -> Prefix Notation</option>',
      '          <option value="inorder-rec">Inorder -> Infix Order</option>',
      '          <option value="postorder-rec" selected>Postorder -> Postfix Notation</option>',
      '        </select>',
      '        <button class="ttv-btn ttv-btn-primary" id="ttv-expr-play">&#9654; Animate</button>',
      '        <button class="ttv-btn" id="ttv-expr-prev">&#9664;</button>',
      '        <button class="ttv-btn" id="ttv-expr-next">&#9654;</button>',
      '        <button class="ttv-btn" id="ttv-expr-finish">&#9197;</button>',
      '      </div>',
      '    </div>',
      '    <div id="ttv-expr-canvas" class="ttv-expr-canvas"></div>',
      '    <div id="ttv-expr-step-msg" class="ttv-step-banner">Build an expression tree to inspect Prefix, Infix, Postfix, and Postorder evaluation.</div>',
      '  </div>',
      '  <div class="ttv-expr-side">',
      '    <div class="ttv-card-box">',
      '      <h4>Generated Notations</h4>',
      '      <div class="ttv-notation-row"><span>Prefix (Preorder):</span> <code id="ttv-expr-prefix"></code></div>',
      '      <div class="ttv-notation-row"><span>Infix (Inorder):</span> <code id="ttv-expr-infix"></code></div>',
      '      <div class="ttv-notation-row"><span>Postfix (Postorder):</span> <code id="ttv-expr-postfix"></code></div>',
      '      <div class="ttv-notation-row"><span>Animated Output:</span> <code id="ttv-expr-anim-out">-</code></div>',
      '    </div>',
      '    <div class="ttv-card-box">',
      '      <h4>Variable Values &amp; Postorder Evaluator</h4>',
      '      <div id="ttv-expr-vars" class="ttv-expr-vars"></div>',
      '      <button class="ttv-btn ttv-btn-primary" id="ttv-expr-eval">Evaluate via Postorder</button>',
      '      <div id="ttv-expr-eval-res" class="ttv-eval-result"></div>',
      '    </div>',
      '  </div>',
      '</div>'
    ].join('\n');

    this.renderer = new TTV.TreeRenderer(this.container.querySelector('#ttv-expr-canvas'), {
      mode3D: this.getMode3D(), nodeRadius: 24, levelGap: 82, minXGap: 62
    });
    this.ctrl = new TTV.AnimationController({
      onStep: function (step, idx, total) { self._onAnimStep(step, idx, total); },
      onStateChange: function (st) {
        var btn = self.container.querySelector('#ttv-expr-play');
        if (btn) btn.innerHTML = st.playing ? '&#10074;&#10074; Pause' : '&#9654; Animate';
      }
    });

    this.container.querySelector('#ttv-expr-build').addEventListener('click', function () {
      self.buildFromInput();
    });
    this.container.querySelector('#ttv-expr-input').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') self.buildFromInput();
    });
    this.container.querySelector('#ttv-expr-sample1').addEventListener('click', function () {
      self.container.querySelector('#ttv-expr-input').value = '(A + B) * (C - D)';
      self.varValues = { A: 5, B: 3, C: 10, D: 4 };
      self.buildFromInput();
    });
    this.container.querySelector('#ttv-expr-sample2').addEventListener('click', function () {
      self.container.querySelector('#ttv-expr-input').value = '(12 + 8) * (9 - 4) / 5';
      self.buildFromInput();
    });
    this.container.querySelector('#ttv-expr-mode').addEventListener('change', function () {
      self._loadAnimSteps();
    });
    this.container.querySelector('#ttv-expr-play').addEventListener('click', function () { self.ctrl.togglePlay(); });
    this.container.querySelector('#ttv-expr-prev').addEventListener('click', function () { self.ctrl.prevStep(); });
    this.container.querySelector('#ttv-expr-next').addEventListener('click', function () { self.ctrl.nextStep(); });
    this.container.querySelector('#ttv-expr-finish').addEventListener('click', function () { self.ctrl.finish(); });
    this.container.querySelector('#ttv-expr-eval').addEventListener('click', function () { self.runEvaluation(); });

    this.buildFromInput();
  };

  ExpressionStudio.prototype.buildFromInput = function () {
    var inputEl = this.container.querySelector('#ttv-expr-input');
    var errEl = this.container.querySelector('#ttv-expr-err');
    var exprStr = inputEl ? inputEl.value : this.expr;
    var res = parseExpressionToTree(exprStr);

    if (!res.ok) {
      errEl.textContent = res.error;
      errEl.style.display = 'block';
      return;
    }

    errEl.style.display = 'none';
    this.expr = exprStr;
    this.root = res.root;
    this.variables = res.variables;

    var notations = getNotations(this.root);
    this.container.querySelector('#ttv-expr-prefix').textContent = notations.prefix;
    this.container.querySelector('#ttv-expr-infix').textContent = notations.infix;
    this.container.querySelector('#ttv-expr-postfix').textContent = notations.postfix;

    this._renderVarInputs();
    this._loadAnimSteps();
    this.runEvaluation();
  };

  ExpressionStudio.prototype._renderVarInputs = function () {
    var self = this;
    var varsEl = this.container.querySelector('#ttv-expr-vars');
    if (this.variables.length === 0) {
      varsEl.innerHTML = '<div class="ttv-small-text">No symbolic variables — pure numeric expression.</div>';
      return;
    }
    varsEl.innerHTML = this.variables.map(function (v) {
      var val = Object.prototype.hasOwnProperty.call(self.varValues, v) ? self.varValues[v] : 2;
      self.varValues[v] = val;
      return '<label class="ttv-var-chip"><span>' + TTV.escapeHtml(v) + ' =</span>' +
        '<input type="number" step="any" class="ttv-var-input" data-var="' + TTV.escapeHtml(v) + '" value="' + TTV.escapeHtml(val) + '"></label>';
    }).join('');

    var inputs = varsEl.querySelectorAll('.ttv-var-input');
    for (var i = 0; i < inputs.length; i++) {
      inputs[i].addEventListener('input', function () {
        var name = this.getAttribute('data-var');
        self.varValues[name] = this.value === '' ? '' : Number(this.value);
      });
    }
  };

  ExpressionStudio.prototype._loadAnimSteps = function () {
    if (!this.root) return;
    this.renderer.setMode3D(this.getMode3D());
    var algoId = this.container.querySelector('#ttv-expr-mode').value || 'postorder-rec';
    var steps = TTV.TraversalEngine.generateSteps(this.root, algoId);
    this.ctrl.loadSteps(steps, false);
  };

  ExpressionStudio.prototype._onAnimStep = function (step, idx, total) {
    this.renderer.render(this.root, step, { preserveView: idx >= 0 });
    var msgEl = this.container.querySelector('#ttv-expr-step-msg');
    var outEl = this.container.querySelector('#ttv-expr-anim-out');
    if (msgEl) msgEl.textContent = step ? ('[Step ' + (idx + 1) + '/' + total + '] ' + step.message) : 'Ready. Press Animate to step through expression notation.';
    if (outEl) outEl.textContent = step && step.output.length ? step.output.map(function (o) { return o.value; }).join(' ') : '-';
  };

  ExpressionStudio.prototype.runEvaluation = function () {
    var resEl = this.container.querySelector('#ttv-expr-eval-res');
    if (!this.root) return;
    var evalRes = evaluateExpressionTree(this.root, this.varValues);
    if (!evalRes.ok) {
      resEl.innerHTML = '<div class="ttv-error-inline">' + TTV.escapeHtml(evalRes.error) + '</div>';
      return;
    }
    var stepsHtml = evalRes.trace.map(function (t) {
      return '<li>' + TTV.escapeHtml(t.msg) + '</li>';
    }).join('');
    resEl.innerHTML =
      '<div class="ttv-eval-total">Result = <strong>' + evalRes.result + '</strong></div>' +
      '<ol class="ttv-eval-trace">' + stepsHtml + '</ol>';
  };

  ExpressionStudio.prototype.refresh = function () {
    if (this.renderer) {
      this.renderer.setMode3D(this.getMode3D());
      this.renderer.render(this.root, this.ctrl ? this.ctrl.getCurrentStep() : null, { preserveView: true });
    }
  };

  TTV.ExpressionTree = {
    tokenizeExpression: tokenizeExpression,
    parseExpressionToTree: parseExpressionToTree,
    getNotations: getNotations,
    evaluateExpressionTree: evaluateExpressionTree,
    ExpressionStudio: ExpressionStudio
  };

})(typeof window !== 'undefined' ? window : globalThis);
