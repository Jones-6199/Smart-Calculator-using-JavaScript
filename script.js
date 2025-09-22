(function () {
  
  const expressionEl = document.getElementById("expression");
  const resultEl = document.getElementById("result");
  const pad = document.getElementById("pad");
  const equals = document.getElementById("equals");
  const clearBtn = document.getElementById("clear");
  const bksp = document.getElementById("bksp");
  const historyEl = document.getElementById("history");
  const memValEl = document.getElementById("mem-val");
  const memIndicator = document.getElementById("mem-indicator");
  const ansBtn = document.getElementById("ans");

  let expr = "";
  let lastAns = 0;
  let memory = 0;

  const FUNCTIONS = {
    sin: (x) => Math.sin(x),
    cos: (x) => Math.cos(x),
    tan: (x) => Math.tan(x),
    log: (x) => Math.log10(x),
    ln: (x) => Math.log(x),
    sqrt: (x) => Math.sqrt(x),
    abs: (x) => Math.abs(x),
    floor: (x) => Math.floor(x),
    ceil: (x) => Math.ceil(x),
    round: (x) => Math.round(x),
    max: (...a) => Math.max(...a),
    min: (...a) => Math.min(...a),
  };

  function updateScreen() {
    expressionEl.textContent = expr || "0";
    resultEl.textContent = tryEval(expr);
    memValEl.textContent = "Memory: " + memory;
    memIndicator.textContent = memory !== 0 ? "M" : "";
  }

  function pushToHistory(input, output) {
    const node = document.createElement("div");
    node.className = "entry";
    node.innerHTML = `<div class="e-left">${escapeHtml(
      input
    )}</div><div class="e-right">${escapeHtml(String(output))}</div>`;
    node.addEventListener("click", () => {
      expr = input;
      updateScreen();
    });
    historyEl.appendChild(node);
    historyEl.scrollTop = historyEl.scrollHeight;
  }

  function escapeHtml(s) {
    return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  function tokenize(s) {
    if (!s) return [];
    s = s.replace(/×/g, "*").replace(/÷/g, "/").replace(/\s+/g, "");
    const tokens = [];
    const re =
      /([0-9]+\.?[0-9]*|\.[0-9]+)|([A-Za-z_][A-Za-z0-9_]*)|([+\-*/^(),%])/g;
    let m;
    while ((m = re.exec(s)) !== null) {
      if (m[1]) tokens.push({ type: "number", value: m[1] });
      else if (m[2]) tokens.push({ type: "name", value: m[2] });
      else if (m[3]) tokens.push({ type: "op", value: m[3] });
    }
    return tokens;
  }

  function toRPN(tokens) {
    const output = [];
    const stack = [];
    const prec = { "+": 2, "-": 2, "*": 3, "/": 3, "^": 4 };
    const rightAssoc = { "^": true };

    for (let i = 0; i < tokens.length; i++) {
      const t = tokens[i];
      if (t.type === "number") output.push(t);
      else if (t.type === "name") {
        const next = tokens[i + 1];
        if (next && next.type === "op" && next.value === "(") stack.push(t);
        else output.push(t);
      } else if (t.type === "op") {
        const v = t.value;
        if (v === ",") {
          while (stack.length && stack[stack.length - 1].value !== "(")
            output.push(stack.pop());
        } else if (v === "(") {
          stack.push(t);
        } else if (v === ")") {
          while (stack.length && stack[stack.length - 1].value !== "(")
            output.push(stack.pop());
          if (stack.length && stack[stack.length - 1].value === "(")
            stack.pop();
          if (stack.length && stack[stack.length - 1].type === "name")
            output.push(stack.pop());
        } else {
          while (stack.length) {
            const top = stack[stack.length - 1];
            if (top.type === "op" && top.value !== "(") {
              const tp = top.value;
              const cond =
                (rightAssoc[v] && prec[v] < prec[tp]) ||
                (!rightAssoc[v] && prec[v] <= prec[tp]);
              if (cond) output.push(stack.pop());
              else break;
            } else break;
          }
          stack.push(t);
        }
      }
    }
    while (stack.length) output.push(stack.pop());
    return output;
  }

  function evalRPN(rpn) {
    const st = [];
    for (const t of rpn) {
      if (t.type === "number") st.push(parseFloat(t.value));
      else if (t.type === "name") {
        const name = t.value.toLowerCase();
        if (name === "ans") st.push(lastAns);
        else if (name === "m") st.push(memory);
        else if (name in FUNCTIONS) {
          const a = st.pop();
          st.push(FUNCTIONS[name](a));
        } else {
          throw new Error("Unknown identifier: " + name);
        }
      } else if (t.type === "op") {
        const v = t.value;
        if (v === "%") {
          const a = st.pop();
          st.push(a / 100);
        } else if (v === "+") {
          const b = st.pop(),
            a = st.pop();
          st.push(a + b);
        } else if (v === "-") {
          const b = st.pop(),
            a = st.pop();
          st.push(a - b);
        } else if (v === "*") {
          const b = st.pop(),
            a = st.pop();
          st.push(a * b);
        } else if (v === "/") {
          const b = st.pop(),
            a = st.pop();
          st.push(a / b);
        } else if (v === "^") {
          const b = st.pop(),
            a = st.pop();
          st.push(Math.pow(a, b));
        } else {
          throw new Error("Unknown operator: " + v);
        }
      }
    }
    if (st.length === 0) return 0;
    return st[st.length - 1];
  }

  function tryEval(s) {
    try {
      if (!s) return 0;
      const tokens = tokenize(s);
      if (tokens.length === 0) return 0;
      const rpn = toRPN(tokens);
      const val = evalRPN(rpn);
      if (Number.isFinite(val)) return formatNumber(val);
      return "Error";
    } catch (e) {
      return "Error";
    }
  }

  function formatNumber(n) {
    if (Math.abs(n) < 1e-6) return "0";
    if (Math.abs(n) > 1e12) return n.toExponential(6);
    return +parseFloat(String(n)).toPrecision(12);
  }

  pad.addEventListener("click", (ev) => {
    const btn = ev.target.closest("button");
    if (!btn) return;
    const insert = btn.dataset.insert;
    if (insert) {
      expr += insert;
      updateScreen();
      return;
    }
    if (btn.id === "bksp") {
      expr = expr.slice(0, -1);
      updateScreen();
    }
    if (btn.id === "equals") {
      compute();
    }
    if (btn.id === "clear") {
      expr = "";
      lastAns = 0;
      updateScreen();
    }
    if (btn.id === "percent") {
      expr += "%";
      updateScreen();
    }
    if (btn.id === "ans") {
      expr += "Ans";
      updateScreen();
    }
  });

  equals.addEventListener("click", compute);

  function compute() {
    try {
      const res = tryEval(expr);
      if (res === "Error") {
        resultEl.textContent = "Error";
        return;
      }
      const tokens = tokenize(expr);
      const rpn = toRPN(tokens);
      const numeric = evalRPN(rpn);
      lastAns = numeric;
      resultEl.textContent = formatNumber(numeric);
      pushToHistory(expr || "0", formatNumber(numeric));
      expr = String(formatNumber(numeric));
    } catch (e) {
      resultEl.textContent = "Error";
    }
  }

  bksp.addEventListener("click", () => {
    expr = expr.slice(0, -1);
    updateScreen();
  });

  document.getElementById("m-plus").addEventListener("click", () => {
    const v = parseFloat(tryEval(expr)) || 0;
    memory += v;
    updateScreen();
  });
  document.getElementById("m-minus").addEventListener("click", () => {
    const v = parseFloat(tryEval(expr)) || 0;
    memory -= v;
    updateScreen();
  });
  document.getElementById("m-r").addEventListener("click", () => {
    expr += String(memory);
    updateScreen();
  });
  document.getElementById("m-c").addEventListener("click", () => {
    memory = 0;
    updateScreen();
  });

  document.getElementById("copy").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(resultEl.textContent);
      alert("Result copied");
    } catch (e) {
      alert("Copy failed");
    }
  });

  document.getElementById("toggle-theme").addEventListener("click", () => {
    document.body.style.filter = document.body.style.filter
      ? ""
      : "invert(.03) hue-rotate(180deg)";
  });

  window.addEventListener("keydown", (e) => {
    if (e.key.match(/[0-9]/)) {
      expr += e.key;
      updateScreen();
      e.preventDefault();
    } else if (e.key === ".") {
      expr += ".";
      updateScreen();
      e.preventDefault();
    } else if (e.key === "Enter") {
      compute();
      e.preventDefault();
    } else if (e.key === "Backspace") {
      expr = expr.slice(0, -1);
      updateScreen();
      e.preventDefault();
    } else if (["+", "-", "/", "*", "^", "(", ")", ","].includes(e.key)) {
      expr += e.key;
      updateScreen();
      e.preventDefault();
    } else if (e.key === "%") {
      expr += "%";
      updateScreen();
      e.preventDefault();
    } else if (e.key.toLowerCase() === "s" && e.ctrlKey) {
      e.preventDefault();
      expr += "sin(";
      updateScreen();
    }
  });

  updateScreen();
})();
