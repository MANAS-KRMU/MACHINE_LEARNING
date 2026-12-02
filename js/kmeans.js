/**
 * K-Means Clustering Interactive Lab
 */
(function () {
  const canvas = document.getElementById("kmeans-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");

  const PALETTE = ["#a855f7", "#38bdf8", "#34d399", "#fbbf24", "#fb7185", "#f97316"];
  let points = []; // { x, y, cluster: -1 } in [0..W, 0..H]
  let centroids = []; // { x, y, prevX, prevY }
  let K = 3;
  let iteration = 0;
  let phase = "Ready"; // "Ready" | "Assigned" | "Updated" | "Converged"
  let autoTimer = null;

  const kSlider = document.getElementById("km-k");
  const kVal = document.getElementById("km-k-val");
  const iterEl = document.getElementById("km-iter");
  const phaseEl = document.getElementById("km-phase");
  const wcssEl = document.getElementById("km-wcss");
  const countEl = document.getElementById("km-count");
  const runBtn = document.getElementById("km-run");

  function getCanvasCoords(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height
    };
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

  function computeWCSS() {
    if (centroids.length === 0 || points.length === 0) return null;
    let sum = 0;
    let hasAssigned = false;
    for (const p of points) {
      if (p.cluster >= 0 && centroids[p.cluster]) {
        hasAssigned = true;
        const dx = p.x - centroids[p.cluster].x;
        const dy = p.y - centroids[p.cluster].y;
        sum += dx * dx + dy * dy;
      }
    }
    return hasAssigned ? Math.round(sum / 100) : null;
  }

  function updateMetrics() {
    iterEl.textContent = iteration;
    phaseEl.textContent = phase;
    countEl.textContent = points.length;
    const wcss = computeWCSS();
    wcssEl.textContent = wcss !== null ? wcss.toLocaleString() : "—";
  }

  function draw() {
    drawGrid();

    // Draw subtle Voronoi background when centroids exist
    if (centroids.length > 0 && points.some((p) => p.cluster >= 0)) {
      const step = 16;
      for (let x = 0; x < canvas.width; x += step) {
        for (let y = 0; y < canvas.height; y += step) {
          let best = 0;
          let bestD = Infinity;
          for (let c = 0; c < centroids.length; c++) {
            const dx = x + step / 2 - centroids[c].x;
            const dy = y + step / 2 - centroids[c].y;
            const d = dx * dx + dy * dy;
            if (d < bestD) {
              bestD = d;
              best = c;
            }
          }
          ctx.fillStyle = PALETTE[best % PALETTE.length] + "14";
          ctx.fillRect(x, y, step, step);
        }
      }
    }

    // Draw lines from points to assigned centroids
    for (const p of points) {
      if (p.cluster >= 0 && centroids[p.cluster]) {
        const c = centroids[p.cluster];
        ctx.strokeStyle = PALETTE[p.cluster % PALETTE.length] + "35";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(c.x, c.y);
        ctx.stroke();
      }
    }

    // Draw data points
    for (const p of points) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, 5.5, 0, Math.PI * 2);
      ctx.fillStyle = p.cluster >= 0 ? PALETTE[p.cluster % PALETTE.length] : "#94a3b8";
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = "#0f172a";
      ctx.stroke();
    }

    // Draw centroids & movement trails
    centroids.forEach((c, idx) => {
      const color = PALETTE[idx % PALETTE.length];
      if (c.prevX !== undefined) {
        ctx.strokeStyle = color;
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(c.prevX, c.prevY);
        ctx.lineTo(c.x, c.y);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Outer ring
      ctx.beginPath();
      ctx.arc(c.x, c.y, 12, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = "#ffffff";
      ctx.stroke();

      // Crosshair inside centroid
      ctx.strokeStyle = "#0b0f19";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(c.x - 4, c.y);
      ctx.lineTo(c.x + 4, c.y);
      ctx.moveTo(c.x, c.y - 4);
      ctx.lineTo(c.x, c.y + 4);
      ctx.stroke();
    });

    updateMetrics();
  }

  function initCentroids() {
    stopAuto();
    if (points.length === 0) return;
    centroids = [];
    // K-Means++ style spread initialization
    const first = points[Math.floor(Math.random() * points.length)];
    centroids.push({ x: first.x, y: first.y });

    while (centroids.length < K) {
      const dists = points.map((p) => {
        let minD = Infinity;
        for (const c of centroids) {
          const dx = p.x - c.x;
          const dy = p.y - c.y;
          minD = Math.min(minD, dx * dx + dy * dy);
        }
        return minD;
      });
      const total = dists.reduce((a, b) => a + b, 0);
      if (total === 0) {
        centroids.push({
          x: 60 + Math.random() * (canvas.width - 120),
          y: 60 + Math.random() * (canvas.height - 120)
        });
        continue;
      }
      let r = Math.random() * total;
      let chosen = points[0];
      for (let i = 0; i < points.length; i++) {
        r -= dists[i];
        if (r <= 0) {
          chosen = points[i];
          break;
        }
      }
      centroids.push({ x: chosen.x + (Math.random() - 0.5) * 8, y: chosen.y + (Math.random() - 0.5) * 8 });
    }

    points.forEach((p) => (p.cluster = -1));
    iteration = 0;
    phase = "Initialized";
    draw();
  }

  function assignPoints() {
    let changed = false;
    for (const p of points) {
      let best = 0;
      let bestD = Infinity;
      for (let c = 0; c < centroids.length; c++) {
        const dx = p.x - centroids[c].x;
        const dy = p.y - centroids[c].y;
        const d = dx * dx + dy * dy;
        if (d < bestD) {
          bestD = d;
          best = c;
        }
      }
      if (p.cluster !== best) {
        p.cluster = best;
        changed = true;
      }
    }
    return changed;
  }

  function updateCentroids() {
    let moved = 0;
    for (let c = 0; c < centroids.length; c++) {
      const clusterPts = points.filter((p) => p.cluster === c);
      if (clusterPts.length === 0) continue;
      const meanX = clusterPts.reduce((s, p) => s + p.x, 0) / clusterPts.length;
      const meanY = clusterPts.reduce((s, p) => s + p.y, 0) / clusterPts.length;
      const dist = Math.hypot(meanX - centroids[c].x, meanY - centroids[c].y);
      moved = Math.max(moved, dist);
      centroids[c].prevX = centroids[c].x;
      centroids[c].prevY = centroids[c].y;
      centroids[c].x = meanX;
      centroids[c].y = meanY;
    }
    return moved > 0.5;
  }

  function step() {
    if (points.length === 0) return;
    if (centroids.length !== K) {
      initCentroids();
      return;
    }

    if (phase === "Initialized" || phase === "Updated" || phase === "Ready") {
      assignPoints();
      phase = "Assigned";
    } else if (phase === "Assigned") {
      const moved = updateCentroids();
      iteration++;
      phase = moved ? "Updated" : "Converged";
      if (!moved) stopAuto();
    } else if (phase === "Converged") {
      stopAuto();
    }
    draw();
  }

  function stopAuto() {
    if (autoTimer) {
      clearInterval(autoTimer);
      autoTimer = null;
      runBtn.textContent = "Auto Run";
    }
  }

  function toggleAuto() {
    if (autoTimer) {
      stopAuto();
      return;
    }
    if (centroids.length !== K) initCentroids();
    if (phase === "Converged") return;
    runBtn.textContent = "Pause";
    autoTimer = setInterval(() => {
      step();
      if (phase === "Converged") stopAuto();
    }, 450);
  }

  function generateBlobs() {
    stopAuto();
    points = [];
    centroids = [];
    iteration = 0;
    phase = "Ready";
    const centers = [
      { x: 160, y: 130 },
      { x: 500, y: 130 },
      { x: 340, y: 320 },
      { x: 180, y: 330 }
    ];
    const numClusters = Math.min(K, centers.length);
    for (let i = 0; i < 90; i++) {
      const c = centers[i % numClusters];
      const angle = Math.random() * Math.PI * 2;
      const radius = Math.random() * 55 + Math.random() * 25;
      points.push({
        x: Math.max(20, Math.min(canvas.width - 20, c.x + Math.cos(angle) * radius)),
        y: Math.max(20, Math.min(canvas.height - 20, c.y + Math.sin(angle) * radius)),
        cluster: -1
      });
    }
    draw();
  }

  function generateRandom() {
    stopAuto();
    points = [];
    centroids = [];
    iteration = 0;
    phase = "Ready";
    for (let i = 0; i < 80; i++) {
      points.push({
        x: 30 + Math.random() * (canvas.width - 60),
        y: 30 + Math.random() * (canvas.height - 60),
        cluster: -1
      });
    }
    draw();
  }

  canvas.addEventListener("click", (e) => {
    const pos = getCanvasCoords(e);
    points.push({ x: pos.x, y: pos.y, cluster: -1 });
    if (centroids.length === K && phase !== "Ready") {
      assignPoints();
    }
    draw();
  });

  kSlider.addEventListener("input", () => {
    K = parseInt(kSlider.value, 10);
    kVal.textContent = K;
    centroids = [];
    points.forEach((p) => (p.cluster = -1));
    iteration = 0;
    phase = "Ready";
    stopAuto();
    draw();
  });

  document.getElementById("km-init").addEventListener("click", initCentroids);
  document.getElementById("km-step").addEventListener("click", step);
  runBtn.addEventListener("click", toggleAuto);
  document.getElementById("km-reset-centroids").addEventListener("click", () => {
    stopAuto();
    centroids = [];
    points.forEach((p) => (p.cluster = -1));
    iteration = 0;
    phase = "Ready";
    draw();
  });
  document.getElementById("km-preset-blobs").addEventListener("click", generateBlobs);
  document.getElementById("km-preset-random").addEventListener("click", generateRandom);
  document.getElementById("km-clear").addEventListener("click", () => {
    stopAuto();
    points = [];
    centroids = [];
    iteration = 0;
    phase = "Ready";
    draw();
  });

  window.addEventListener("ml-theme-change", draw);

  // Initial dataset
  generateBlobs();
})();
