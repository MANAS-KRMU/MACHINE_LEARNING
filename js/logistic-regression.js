/**
 * Logistic Regression Interactive Lab (2D Probability Heatmap + Sigmoid Curve)
 */
(function () {
  const canvas = document.getElementById("logistic-canvas");
  const sigCanvas = document.getElementById("sigmoid-canvas");
  if (!canvas || !sigCanvas) return;
  const ctx = canvas.getContext("2d");
  const sCtx = sigCanvas.getContext("2d");

  // Points stored in normalized [-1..1, -1..1] coordinates
  let points = []; // { x, y, cls: 0 | 1 }
  let w1 = 0.5;
  let w2 = -0.5;
  let b = 0.0;
  let lr = 0.2;
  let threshold = 0.5;
  let activeCls = 0;
  let epoch = 0;
  let animId = null;

  const lossEl = document.getElementById("log-loss");
  const accEl = document.getElementById("log-acc");
  const epochEl = document.getElementById("log-epoch");
  const threshReadEl = document.getElementById("log-thresh-read");
  const rateSlider = document.getElementById("log-rate");
  const rateVal = document.getElementById("log-rate-val");
  const threshSlider = document.getElementById("log-thresh");
  const threshVal = document.getElementById("log-thresh-val");
  const runBtn = document.getElementById("log-run");

  function sigmoid(z) {
    if (z > 30) return 1 - 1e-12;
    if (z < -30) return 1e-12;
    return 1 / (1 + Math.exp(-z));
  }

  function toNorm(e) {
    const rect = canvas.getBoundingClientRect();
    const cx = ((e.clientX - rect.left) / rect.width) * canvas.width;
    const cy = ((e.clientY - rect.top) / rect.height) * canvas.height;
    return {
      x: (cx / canvas.width) * 2 - 1,
      y: (1 - cy / canvas.height) * 2 - 1
    };
  }

  function toCanvas(pt) {
    return {
      x: ((pt.x + 1) / 2) * canvas.width,
      y: (1 - (pt.y + 1) / 2) * canvas.height
    };
  }

  function stepGD() {
    if (points.length === 0) return;
    const n = points.length;
    let dw1 = 0;
    let dw2 = 0;
    let db = 0;
    for (const p of points) {
      const z = w1 * p.x + w2 * p.y + b;
      const pred = sigmoid(z);
      const err = pred - p.cls;
      dw1 += (err * p.x) / n;
      dw2 += (err * p.y) / n;
      db += err / n;
    }
    w1 -= lr * dw1;
    w2 -= lr * dw2;
    b -= lr * db;
    epoch++;
  }

  function computeMetrics() {
    if (points.length === 0) return { loss: null, acc: null };
    let lossSum = 0;
    let correct = 0;
    for (const p of points) {
      const prob = sigmoid(w1 * p.x + w2 * p.y + b);
      const eps = 1e-9;
      lossSum += -(p.cls * Math.log(prob + eps) + (1 - p.cls) * Math.log(1 - prob + eps));
      const predCls = prob >= threshold ? 1 : 0;
      if (predCls === p.cls) correct++;
    }
    return {
      loss: lossSum / points.length,
      acc: (correct / points.length) * 100
    };
  }

  function drawSigmoidMini() {
    const w = sigCanvas.width;
    const h = sigCanvas.height;
    sCtx.clearRect(0, 0, w, h);

    // Axes
    sCtx.strokeStyle = "rgba(148, 163, 184, 0.2)";
    sCtx.lineWidth = 1;
    sCtx.beginPath();
    sCtx.moveTo(0, h / 2);
    sCtx.lineTo(w, h / 2);
    sCtx.moveTo(w / 2, 0);
    sCtx.lineTo(w / 2, h);
    sCtx.stroke();

    // Threshold horizontal line
    const ty = h - threshold * (h - 16) - 8;
    sCtx.strokeStyle = "rgba(251, 191, 36, 0.7)";
    sCtx.setLineDash([4, 3]);
    sCtx.beginPath();
    sCtx.moveTo(0, ty);
    sCtx.lineTo(w, ty);
    sCtx.stroke();
    sCtx.setLineDash([]);

    // Sigmoid curve
    sCtx.strokeStyle = "#34d399";
    sCtx.lineWidth = 2.5;
    sCtx.beginPath();
    for (let px = 0; px <= w; px++) {
      const z = (px / w) * 12 - 6;
      const y = sigmoid(z);
      const py = h - y * (h - 16) - 8;
      if (px === 0) sCtx.moveTo(px, py);
      else sCtx.lineTo(px, py);
    }
    sCtx.stroke();

    sCtx.fillStyle = "#94a3b8";
    sCtx.font = "11px JetBrains Mono, monospace";
    sCtx.fillText("σ(z) = 1 / (1 + e⁻ᶻ)", 8, 16);
  }

  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Probability heatmap
    const step = 14;
    for (let cx = 0; cx < canvas.width; cx += step) {
      for (let cy = 0; cy < canvas.height; cy += step) {
        const nx = ((cx + step / 2) / canvas.width) * 2 - 1;
        const ny = (1 - (cy + step / 2) / canvas.height) * 2 - 1;
        const prob = sigmoid(w1 * nx + w2 * ny + b);
        if (prob >= threshold) {
          const alpha = Math.min(0.32, 0.06 + (prob - threshold) * 0.45);
          ctx.fillStyle = `rgba(251, 113, 133, ${alpha.toFixed(3)})`;
        } else {
          const alpha = Math.min(0.32, 0.06 + (threshold - prob) * 0.45);
          ctx.fillStyle = `rgba(56, 189, 248, ${alpha.toFixed(3)})`;
        }
        ctx.fillRect(cx, cy, step, step);
      }
    }

    // Subtle grid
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

    // Decision boundary line: w1*x + w2*y + b = logit(threshold)
    const logitT = Math.log(threshold / (1 - threshold));
    if (Math.abs(w2) > 1e-4) {
      const yAtLeft = (logitT - b - w1 * -1) / w2;
      const yAtRight = (logitT - b - w1 * 1) / w2;
      const p0 = toCanvas({ x: -1, y: yAtLeft });
      const p1 = toCanvas({ x: 1, y: yAtRight });
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2.5;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.stroke();
      ctx.setLineDash([]);
    } else if (Math.abs(w1) > 1e-4) {
      const xVal = (logitT - b) / w1;
      const p0 = toCanvas({ x: xVal, y: -1 });
      const p1 = toCanvas({ x: xVal, y: 1 });
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2.5;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Draw points
    for (const p of points) {
      const c = toCanvas(p);
      ctx.beginPath();
      ctx.arc(c.x, c.y, 6, 0, Math.PI * 2);
      ctx.fillStyle = p.cls === 0 ? "#38bdf8" : "#fb7185";
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = "#0f172a";
      ctx.stroke();
    }

    const { loss, acc } = computeMetrics();
    lossEl.textContent = loss !== null ? loss.toFixed(4) : "—";
    accEl.textContent = acc !== null ? `${acc.toFixed(1)}%` : "—";
    epochEl.textContent = epoch;
    threshReadEl.textContent = threshold.toFixed(2);
    drawSigmoidMini();
  }

  function stopAnim() {
    if (animId) {
      cancelAnimationFrame(animId);
      animId = null;
      runBtn.textContent = "Train / Pause";
    }
  }

  function toggleAnim() {
    if (animId) {
      stopAnim();
      return;
    }
    if (points.length === 0) return;
    runBtn.textContent = "Pause";
    function loop() {
      for (let i = 0; i < 3; i++) stepGD();
      draw();
      animId = requestAnimationFrame(loop);
    }
    animId = requestAnimationFrame(loop);
  }

  function preset(type) {
    stopAnim();
    points = [];
    epoch = 0;
    w1 = 0.4;
    w2 = -0.3;
    b = 0;
    const spread = type === "separable" ? 0.35 : 0.6;
    for (let i = 0; i < 30; i++) {
      points.push({
        x: Math.max(-0.92, Math.min(0.92, -0.42 + (Math.random() - 0.5) * spread * 2)),
        y: Math.max(-0.92, Math.min(0.92, -0.25 + (Math.random() - 0.5) * spread * 2)),
        cls: 0
      });
      points.push({
        x: Math.max(-0.92, Math.min(0.92, 0.42 + (Math.random() - 0.5) * spread * 2)),
        y: Math.max(-0.92, Math.min(0.92, 0.25 + (Math.random() - 0.5) * spread * 2)),
        cls: 1
      });
    }
    draw();
  }

  canvas.addEventListener("click", (e) => {
    const pos = toNorm(e);
    points.push({ x: pos.x, y: pos.y, cls: activeCls });
    draw();
  });

  document.querySelectorAll("#log-class-group .seg-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("#log-class-group .seg-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      activeCls = parseInt(btn.dataset.cls, 10);
    });
  });

  rateSlider.addEventListener("input", () => {
    lr = parseFloat(rateSlider.value);
    rateVal.textContent = lr.toFixed(2);
  });

  threshSlider.addEventListener("input", () => {
    threshold = parseFloat(threshSlider.value);
    threshVal.textContent = threshold.toFixed(2);
    draw();
  });

  document.getElementById("log-step").addEventListener("click", () => {
    for (let i = 0; i < 5; i++) stepGD();
    draw();
  });
  runBtn.addEventListener("click", toggleAnim);
  document.getElementById("log-reset-weights").addEventListener("click", () => {
    stopAnim();
    w1 = 0.2;
    w2 = -0.2;
    b = 0;
    epoch = 0;
    draw();
  });

  document.getElementById("log-preset-sep").addEventListener("click", () => preset("separable"));
  document.getElementById("log-preset-overlap").addEventListener("click", () => preset("overlap"));
  document.getElementById("log-clear").addEventListener("click", () => {
    stopAnim();
    points = [];
    epoch = 0;
    draw();
  });

  window.addEventListener("ml-theme-change", draw);

  preset("separable");
})();
