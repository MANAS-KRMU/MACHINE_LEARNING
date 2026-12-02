/**
 * Linear Regression Interactive Lab (Gradient Descent & Exact OLS)
 */
(function () {
  const canvas = document.getElementById("linear-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");

  // Points stored in normalized [0..1, 0..1] math coordinates (origin bottom-left)
  let points = [];
  let m = 0.2;
  let b = 0.2;
  let solver = "gd"; // "gd" | "ols"
  let lr = 0.05;
  let epoch = 0;
  let showResiduals = true;
  let animId = null;

  const eqEl = document.getElementById("lr-eq");
  const mseEl = document.getElementById("lr-mse");
  const r2El = document.getElementById("lr-r2");
  const epochEl = document.getElementById("lr-epoch");
  const rateSlider = document.getElementById("lr-rate");
  const rateVal = document.getElementById("lr-rate-val");
  const gdControls = document.getElementById("lr-gd-controls");
  const runBtn = document.getElementById("lr-run");
  const residualsChk = document.getElementById("lr-residuals");

  function toNorm(e) {
    const rect = canvas.getBoundingClientRect();
    const cx = ((e.clientX - rect.left) / rect.width) * canvas.width;
    const cy = ((e.clientY - rect.top) / rect.height) * canvas.height;
    return {
      x: Math.max(0.02, Math.min(0.98, cx / canvas.width)),
      y: Math.max(0.02, Math.min(0.98, 1 - cy / canvas.height))
    };
  }

  function toCanvas(pt) {
    return {
      x: pt.x * canvas.width,
      y: (1 - pt.y) * canvas.height
    };
  }

  function solveOLS() {
    if (points.length < 2) return;
    const n = points.length;
    const meanX = points.reduce((s, p) => s + p.x, 0) / n;
    const meanY = points.reduce((s, p) => s + p.y, 0) / n;
    let num = 0;
    let den = 0;
    for (const p of points) {
      num += (p.x - meanX) * (p.y - meanY);
      den += (p.x - meanX) * (p.x - meanX);
    }
    m = den > 1e-8 ? num / den : 0;
    b = meanY - m * meanX;
  }

  function stepGD() {
    if (points.length === 0) return;
    const n = points.length;
    let dm = 0;
    let db = 0;
    for (const p of points) {
      const pred = m * p.x + b;
      const err = pred - p.y;
      dm += (2 / n) * err * p.x;
      db += (2 / n) * err;
    }
    m -= lr * dm;
    b -= lr * db;
    epoch++;
  }

  function computeMetrics() {
    if (points.length === 0) return { mse: null, r2: null };
    const n = points.length;
    const meanY = points.reduce((s, p) => s + p.y, 0) / n;
    let ssRes = 0;
    let ssTot = 0;
    for (const p of points) {
      const pred = m * p.x + b;
      ssRes += (p.y - pred) ** 2;
      ssTot += (p.y - meanY) ** 2;
    }
    const mse = ssRes / n;
    const r2 = ssTot > 1e-8 ? 1 - ssRes / ssTot : 1;
    return { mse, r2 };
  }

  function drawGrid() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const gridColor = getComputedStyle(document.documentElement).getPropertyValue("--canvas-grid").trim() || "rgba(148,163,184,0.1)";
    ctx.strokeStyle = gridColor;
    ctx.lineWidth = 1;
    for (let x = 40; x < canvas.width; x += 40) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, canvas.height);
      ctx.stroke();
    }
    for (let y = 40; y < canvas.height; y += 40) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(canvas.width, y);
      ctx.stroke();
    }
  }

  function draw() {
    drawGrid();

    if (solver === "ols") {
      solveOLS();
    }

    // Draw residual lines
    if (showResiduals && points.length > 0) {
      ctx.strokeStyle = "rgba(251, 113, 133, 0.55)";
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 3]);
      for (const p of points) {
        const cPt = toCanvas(p);
        const cPred = toCanvas({ x: p.x, y: m * p.x + b });
        ctx.beginPath();
        ctx.moveTo(cPt.x, cPt.y);
        ctx.lineTo(cPred.x, cPred.y);
        ctx.stroke();
      }
      ctx.setLineDash([]);
    }

    // Draw regression line
    if (points.length > 0) {
      const p0 = toCanvas({ x: 0, y: b });
      const p1 = toCanvas({ x: 1, y: m + b });
      ctx.strokeStyle = "#fbbf24";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.stroke();
    }

    // Draw data points
    for (const p of points) {
      const c = toCanvas(p);
      ctx.beginPath();
      ctx.arc(c.x, c.y, 6, 0, Math.PI * 2);
      ctx.fillStyle = "#38bdf8";
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = "#0f172a";
      ctx.stroke();
    }

    // Update metrics
    const sign = b >= 0 ? "+" : "−";
    eqEl.textContent = `y = ${m.toFixed(2)}x ${sign} ${Math.abs(b).toFixed(2)}`;
    epochEl.textContent = solver === "ols" ? "Exact" : epoch;
    const { mse, r2 } = computeMetrics();
    mseEl.textContent = mse !== null ? mse.toFixed(4) : "—";
    r2El.textContent = r2 !== null ? r2.toFixed(3) : "—";
  }

  function stopAnim() {
    if (animId) {
      cancelAnimationFrame(animId);
      animId = null;
      runBtn.textContent = "Play / Pause";
    }
  }

  function toggleAnim() {
    if (animId) {
      stopAnim();
      return;
    }
    if (solver !== "gd" || points.length === 0) return;
    runBtn.textContent = "Pause";
    let frame = 0;
    function loop() {
      frame++;
      if (frame % 2 === 0) {
        stepGD();
        draw();
      }
      animId = requestAnimationFrame(loop);
    }
    animId = requestAnimationFrame(loop);
  }

  function preset(type) {
    stopAnim();
    points = [];
    epoch = 0;
    m = 0.1;
    b = 0.2;
    const count = 28;
    for (let i = 0; i < count; i++) {
      const x = 0.08 + (i / (count - 1)) * 0.84;
      const noise = type === "linear" ? (Math.random() - 0.5) * 0.06 : (Math.random() - 0.5) * 0.24;
      const y = Math.max(0.05, Math.min(0.95, 0.15 + 0.7 * x + noise));
      points.push({ x, y });
    }
    if (type === "outlier") {
      points.push({ x: 0.88, y: 0.12 });
      points.push({ x: 0.82, y: 0.16 });
    }
    draw();
  }

  canvas.addEventListener("click", (e) => {
    points.push(toNorm(e));
    draw();
  });

  rateSlider.addEventListener("input", () => {
    lr = parseFloat(rateSlider.value);
    rateVal.textContent = lr.toFixed(3);
  });

  residualsChk.addEventListener("change", () => {
    showResiduals = residualsChk.checked;
    draw();
  });

  document.querySelectorAll("#lr-solver-group .seg-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      stopAnim();
      document.querySelectorAll("#lr-solver-group .seg-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      solver = btn.dataset.solver;
      gdControls.style.display = solver === "gd" ? "block" : "none";
      draw();
    });
  });

  document.getElementById("lr-step").addEventListener("click", () => {
    stepGD();
    draw();
  });
  runBtn.addEventListener("click", toggleAnim);
  document.getElementById("lr-reset-line").addEventListener("click", () => {
    stopAnim();
    m = 0;
    b = 0.5;
    epoch = 0;
    draw();
  });

  document.getElementById("lr-preset-linear").addEventListener("click", () => preset("linear"));
  document.getElementById("lr-preset-noisy").addEventListener("click", () => preset("noisy"));
  document.getElementById("lr-preset-outlier").addEventListener("click", () => preset("outlier"));
  document.getElementById("lr-clear").addEventListener("click", () => {
    stopAnim();
    points = [];
    epoch = 0;
    draw();
  });

  window.addEventListener("ml-theme-change", draw);

  preset("linear");
})();
