/**
 * Polynomial Representation & Operations Using Linked Lists
 * struct PolynomialNode { int coefficient; int exponent; struct PolynomialNode *next; };
 * Maintains terms in descending exponent order with safe overflow checking.
 */
(function (global) {
  'use strict';

  const LLV = global.LLV || {};
  const MAX_SAFE_COEFF = 1e9;
  const MAX_SAFE_EXP = 50;

  class PolynomialEngine {
    static parseExpression(expr) {
      let s = String(expr || '').trim();
      if (!s) return { ok: true, terms: [] };

      // Normalize unicode superscripts to ^digits
      const supMap = { '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9' };
      s = s.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, (m) => '^' + m.split('').map((c) => supMap[c]).join(''));
      s = s.replace(/\s+/g, '').replace(/-/g, '+-');
      if (s.startsWith('+')) s = s.slice(1);
      const tokens = s.split('+').filter(Boolean);
      const map = new Map(); // exp -> coeff

      for (const tok of tokens) {
        const match = tok.match(/^([+-]?\d+)?(?:x(?:\^([+-]?\d+))?)?$/i);
        if (!match || tok === '-' || tok === '+') {
          return { ok: false, error: `Invalid polynomial term "${tok}". Example format: 5x^3 + 4x^2 + 2` };
        }
        const hasX = /x/i.test(tok);
        let coeff;
        if (match[1] !== undefined) coeff = Number(match[1]);
        else coeff = tok.startsWith('-') ? -1 : 1;
        let exp = 0;
        if (hasX) {
          exp = match[2] !== undefined ? Number(match[2]) : 1;
        }
        if (!Number.isInteger(coeff) || !Number.isInteger(exp) || exp < 0 || exp > MAX_SAFE_EXP) {
          return { ok: false, error: `Term "${tok}" exponent must be an integer in [0, ${MAX_SAFE_EXP}].` };
        }
        if (Math.abs(coeff) > MAX_SAFE_COEFF) {
          return { ok: false, error: `Coefficient in "${tok}" exceeds safe range (±${MAX_SAFE_COEFF}).` };
        }
        map.set(exp, (map.get(exp) || 0) + coeff);
      }

      const terms = Array.from(map.entries())
        .filter(([, c]) => c !== 0)
        .sort((a, b) => b[0] - a[0])
        .map(([exponent, coefficient]) => ({ coefficient, exponent }));
      return { ok: true, terms };
    }

    static formatPolynomial(terms) {
      if (!terms || terms.length === 0) return '0';
      return terms.map((t, idx) => {
        const absC = Math.abs(t.coefficient);
        const sign = idx === 0 ? (t.coefficient < 0 ? '-' : '') : (t.coefficient < 0 ? ' - ' : ' + ');
        if (t.exponent === 0) return `${sign}${absC}`;
        const cStr = absC === 1 ? '' : String(absC);
        const eStr = t.exponent === 1 ? 'x' : `x^${t.exponent}`;
        return `${sign}${cStr}${eStr}`;
      }).join('');
    }

    static addOrSubtract(termsP, termsQ, isSub = false) {
      const steps = [];
      const result = [];
      let i = 0, j = 0;

      while (i < termsP.length && j < termsQ.length) {
        const p = termsP[i];
        const q = termsQ[j];
        const qCoeff = isSub ? -q.coefficient : q.coefficient;

        if (p.exponent > q.exponent) {
          result.push({ coefficient: p.coefficient, exponent: p.exponent });
          steps.push(`exp ${p.exponent} > ${q.exponent}: copied ${p.coefficient}x^${p.exponent} from P(x).`);
          i += 1;
        } else if (q.exponent > p.exponent) {
          result.push({ coefficient: qCoeff, exponent: q.exponent });
          steps.push(`exp ${q.exponent} > ${p.exponent}: copied ${qCoeff}x^${q.exponent} from ${isSub ? '-Q(x)' : 'Q(x)'}.`);
          j += 1;
        } else {
          const sum = p.coefficient + qCoeff;
          if (Math.abs(sum) > MAX_SAFE_COEFF) {
            return { ok: false, error: 'Arithmetic overflow: resulting coefficient exceeds safe range.' };
          }
          if (sum !== 0) {
            result.push({ coefficient: sum, exponent: p.exponent });
            steps.push(`exp == ${p.exponent}: combined ${p.coefficient} ${isSub ? '-' : '+'} ${q.coefficient} = ${sum}x^${p.exponent}.`);
          } else {
            steps.push(`exp == ${p.exponent}: terms cancelled out (0 coefficient removed).`);
          }
          i += 1;
          j += 1;
        }
      }
      while (i < termsP.length) {
        result.push({ ...termsP[i] });
        steps.push(`Copied remaining P(x) term ${termsP[i].coefficient}x^${termsP[i].exponent}.`);
        i += 1;
      }
      while (j < termsQ.length) {
        const c = isSub ? -termsQ[j].coefficient : termsQ[j].coefficient;
        result.push({ coefficient: c, exponent: termsQ[j].exponent });
        steps.push(`Copied remaining Q(x) term ${c}x^${termsQ[j].exponent}.`);
        j += 1;
      }
      return { ok: true, terms: result, formatted: PolynomialEngine.formatPolynomial(result), steps };
    }

    static multiply(termsP, termsQ) {
      const steps = [];
      const acc = new Map();
      for (const p of termsP) {
        for (const q of termsQ) {
          const c = p.coefficient * q.coefficient;
          const e = p.exponent + q.exponent;
          if (!Number.isSafeInteger(c) || Math.abs(c) > MAX_SAFE_COEFF * 1000) {
            return { ok: false, error: 'Multiplication overflow: coefficient exceeds safe range.' };
          }
          if (e > MAX_SAFE_EXP * 2) {
            return { ok: false, error: 'Multiplication overflow: exponent exceeds safe range.' };
          }
          acc.set(e, (acc.get(e) || 0) + c);
          steps.push(`(${p.coefficient}x^${p.exponent}) * (${q.coefficient}x^${q.exponent}) = ${c}x^${e}`);
        }
      }
      const terms = Array.from(acc.entries())
        .filter(([, c]) => c !== 0)
        .sort((a, b) => b[0] - a[0])
        .map(([exponent, coefficient]) => ({ coefficient, exponent }));
      steps.push(`Combined like exponents -> ${PolynomialEngine.formatPolynomial(terms)}`);
      return { ok: true, terms, formatted: PolynomialEngine.formatPolynomial(terms), steps };
    }

    static evaluate(terms, xVal) {
      const x = Number(xVal);
      if (!Number.isFinite(x) || Math.abs(x) > 1000) {
        return { ok: false, error: 'x must be a finite number in [-1000, 1000].' };
      }
      let total = 0;
      const parts = [];
      for (const t of terms) {
        const termVal = t.coefficient * Math.pow(x, t.exponent);
        if (!Number.isFinite(termVal) || Math.abs(total + termVal) > Number.MAX_SAFE_INTEGER) {
          return { ok: false, error: 'Evaluation overflow for given x.' };
        }
        total += termVal;
        parts.push(`${t.coefficient}*(${x}^${t.exponent}) = ${termVal}`);
      }
      return { ok: true, value: total, breakdown: parts };
    }
  }

  class PolynomialStudio {
    constructor(opts) {
      this.controlsEl = opts.controlsEl;
      this.visualEl = opts.visualEl;
      this.codeEl = opts.codeEl;
      this.statusEl = opts.statusEl;
      this._initUI();
      this.compute('add');
    }

    _initUI() {
      this.controlsEl.innerHTML = `
        <div class="llv-studio-toolbar">
          <div class="llv-field-group">
            <label>P(x) Expression</label>
            <input id="llv-poly-p" class="llv-input" value="5x^3 + 4x^2 + 2" />
          </div>
          <div class="llv-field-group">
            <label>Q(x) Expression</label>
            <input id="llv-poly-q" class="llv-input" value="3x^3 + 2x^2 + 7x + 1" />
          </div>
          <div class="llv-field-group">
            <label>Evaluate P(x) at x =</label>
            <input id="llv-poly-x" class="llv-input llv-input-sm" type="number" value="2" />
          </div>
          <div class="llv-btn-row">
            <button type="button" id="llv-poly-add" class="llv-btn llv-btn-primary">P(x) + Q(x)</button>
            <button type="button" id="llv-poly-sub" class="llv-btn llv-btn-secondary">P(x) - Q(x)</button>
            <button type="button" id="llv-poly-mul" class="llv-btn llv-btn-secondary">P(x) × Q(x)</button>
            <button type="button" id="llv-poly-eval" class="llv-btn llv-btn-secondary">Evaluate P(x)</button>
          </div>
        </div>
      `;

      this.controlsEl.querySelector('#llv-poly-add').addEventListener('click', () => this.compute('add'));
      this.controlsEl.querySelector('#llv-poly-sub').addEventListener('click', () => this.compute('sub'));
      this.controlsEl.querySelector('#llv-poly-mul').addEventListener('click', () => this.compute('mul'));
      this.controlsEl.querySelector('#llv-poly-eval').addEventListener('click', () => this.compute('eval'));

      if (this.codeEl) {
        const prog = LLV.CCode.DOWNLOADABLE_PROGRAMS['polynomial_linked_list.c'];
        this.codeEl.innerHTML = `
          <div class="llv-code-header">
            <strong>Polynomial Linked List C Implementation</strong>
            <button type="button" class="llv-btn llv-btn-xs" id="llv-dl-poly-c">Download .c</button>
          </div>
          <div class="llv-code-body">${prog.split('\n').slice(0, 48).map((ln, idx) => `<div class="llv-code-line"><span class="llv-line-no">${idx + 1}</span><span class="llv-line-src">${LLV.CCode.highlightC(ln)}</span></div>`).join('')}</div>
        `;
        const dlBtn = this.codeEl.querySelector('#llv-dl-poly-c');
        if (dlBtn) dlBtn.addEventListener('click', () => LLV.CCode.downloadCProgram('polynomial_linked_list.c'));
      }
    }

    _renderTermChain(label, terms, addrBase = 0x2000) {
      if (!terms || terms.length === 0) {
        return `<div class="llv-poly-row"><strong>${label}:</strong> <span class="llv-null-chip">NULL (0)</span></div>`;
      }
      const nodes = terms.map((t, i) => {
        const addr = '0x' + (addrBase + i * 0x40).toString(16).toUpperCase();
        const nxt = i + 1 < terms.length ? '0x' + (addrBase + (i + 1) * 0x40).toString(16).toUpperCase() : 'NULL';
        return `
          <div class="llv-poly-node">
            <div class="llv-poly-cells">
              <div><small>COEFF</small><strong>${t.coefficient}</strong></div>
              <div><small>EXP</small><strong>${t.exponent}</strong></div>
              <div><small>NEXT</small><code>${nxt}</code></div>
            </div>
            <div class="llv-poly-addr">${addr}</div>
          </div>
          ${i + 1 < terms.length ? '<span class="llv-poly-arrow">→</span>' : '<span class="llv-poly-arrow">→</span><span class="llv-null-chip">NULL</span>'}
        `;
      }).join('');
      return `
        <div class="llv-poly-row">
          <div class="llv-poly-label">
            <strong>${label}</strong>
            <span class="llv-poly-math">${PolynomialEngine.formatPolynomial(terms)}</span>
          </div>
          <div class="llv-poly-chain">${nodes}</div>
        </div>
      `;
    }

    compute(mode) {
      const pRes = PolynomialEngine.parseExpression(this.controlsEl.querySelector('#llv-poly-p').value);
      const qRes = PolynomialEngine.parseExpression(this.controlsEl.querySelector('#llv-poly-q').value);
      if (!pRes.ok) { this.statusEl.textContent = 'P(x): ' + pRes.error; return; }
      if (!qRes.ok) { this.statusEl.textContent = 'Q(x): ' + qRes.error; return; }

      let outHtml = '';
      outHtml += this._renderTermChain('P(x)', pRes.terms, 0x2000);
      outHtml += this._renderTermChain('Q(x)', qRes.terms, 0x3000);

      if (mode === 'add' || mode === 'sub') {
        const res = PolynomialEngine.addOrSubtract(pRes.terms, qRes.terms, mode === 'sub');
        if (!res.ok) { this.statusEl.textContent = res.error; return; }
        outHtml += this._renderTermChain(mode === 'add' ? 'P(x) + Q(x)' : 'P(x) - Q(x)', res.terms, 0x4000);
        outHtml += `<div class="llv-poly-steps"><strong>Execution Trace:</strong><ul>${res.steps.map((s) => `<li>${s}</li>`).join('')}</ul></div>`;
        this.statusEl.textContent = `Result: ${res.formatted}`;
      } else if (mode === 'mul') {
        const res = PolynomialEngine.multiply(pRes.terms, qRes.terms);
        if (!res.ok) { this.statusEl.textContent = res.error; return; }
        outHtml += this._renderTermChain('P(x) × Q(x)', res.terms, 0x4000);
        outHtml += `<div class="llv-poly-steps"><strong>Term Products:</strong><ul>${res.steps.map((s) => `<li>${s}</li>`).join('')}</ul></div>`;
        this.statusEl.textContent = `Product: ${res.formatted}`;
      } else if (mode === 'eval') {
        const xVal = this.controlsEl.querySelector('#llv-poly-x').value;
        const ev = PolynomialEngine.evaluate(pRes.terms, xVal);
        if (!ev.ok) { this.statusEl.textContent = ev.error; return; }
        outHtml += `<div class="llv-poly-eval-box"><strong>P(${xVal}) = ${ev.value}</strong><div>${ev.breakdown.join(' + ')}</div></div>`;
        this.statusEl.textContent = `Evaluated P(${xVal}) = ${ev.value}`;
      }

      this.visualEl.innerHTML = outHtml;
    }
  }

  LLV.PolynomialEngine = PolynomialEngine;
  LLV.PolynomialStudio = PolynomialStudio;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { PolynomialEngine, PolynomialStudio };
  }
})(typeof window !== 'undefined' ? window : globalThis);
