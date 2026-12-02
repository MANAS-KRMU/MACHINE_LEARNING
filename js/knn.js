/**
 * K-Nearest Neighbors (K-NN) Classification Interactive Lab
 */
(function () {
  const canvas = document.getElementById("knn-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");

  const CLASSES = [
    { name: "Class A", color: "#38bdf8" },
    { name: "Class B", color: "#fb7185" },
    { name: "Class C", color: "#fbbf24" }
  ];

  let trainingPoints = []; // { x, y, cls }
  let queryPoint = { x: 340, y: 220 };
  let K = 5;
  let metric = "euclidean";
  let showBoundary = true;
  let clickMode = "query"; // "query" | "0" | "1" | "2"

  const kSlider = document.getElementById("knn-k");
  const kVal = document.getElementById("knn-k-val");
  const metricSel = document.getElementById("knn-metric");
  const boundaryChk = document.getElementById("knn-boundary");
  const predEl = document.getElementById("knn-pred");
  const votesEl = document.getElementById("knn-votes");
  const countEl = document.getElementById("knn-count");
  const hintEl = document.getElementById("knn-hint");

  function getCanvasCoords(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height
    };
  }

  function distance(a, b) {
    if (metric === "manhattan") {
      return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
    }
    return Math.hypot(a.x - b.x, a.y - b.y);
  }

  function classify(pt) {
    if (trainingPoints.length === 0) return { predicted: -1, neighbors: [], counts: [0, 0, 0] };
    const sorted = trainingPoints
      .map((tp, idx) => ({ tp, idx, d: distance(pt, tp) }))
      .sort((a, b) => a.d - b.d);

    const kEff = Math.min(K, sorted.length);
    const neighbors = sorted.slice(0, kEff);
    const counts = [0, 0, 0];
    for (const n of neighbors) {
      counts[n.tp.cls]++;
    }

    let bestCls = 0;
    let bestCount = -1;
    for (let c = 0; c < counts.length; c++) {
      if (counts[c] > bestCount) {
        bestCount = counts[c];
        bestCls = c;
      }
    }
    return { predicted: bestCls, neighbors, counts };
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

    // Decision boundary heatmap
    if (showBoundary && trainingPoints.length > 0) {
      const step = 14;
      for (let x = 0; x < canvas.width; x += step) {
        for (let y = 0; y < canvas.height; y += step) {
          const res = classify({ x: x + step / 2, y: y + step / 2 });
          if (res.predicted >= 0) {
            ctx.fillStyle = CLASSES[res.predicted].color + "1c";
            ctx.fillRect(x, y, step, step);
          }
        }
      }
    }

    // Classify query point
    const result = queryPoint ? classify(queryPoint) : null;

    // Draw lines to K nearest neighbors
    if (queryPoint && result && result.neighbors.length > 0) {
      const maxDist = result.neighbors[result.neighbors.length - 1].d;

      if (metric === "euclidean") {
        ctx.beginPath();
        ctx.arc(queryPoint.x, queryPoint.y, maxDist, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(255, 255, 255, 0.25)";
        ctx.setLineDash([5, 5]);
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.setLineDash([]);
      }

      for (const n of result.neighbors) {
        ctx.beginPath();
        ctx.moveTo(queryPoint.x, queryPoint.y);
        ctx.lineTo(n.tp.x, n.tp.y);
        ctx.strokeStyle = CLASSES[n.tp.cls].color;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }

    // Draw training points
    const neighborSet = new Set(result ? result.neighbors.map((n) => n.idx) : []);
    trainingPoints.forEach((tp, idx) => {
      const isNeighbor = neighborSet.has(idx);
      ctx.beginPath();
      ctx.arc(tp.x, tp.y, isNeighbor ? 7.5 : 5.5, 0, Math.PI * 2);
      ctx.fillStyle = CLASSES[tp.cls].color;
      ctx.fill();
      ctx.lineWidth = isNeighbor ? 2.5 : 1.5;
      ctx.strokeStyle = isNeighbor ? "#ffffff" : "#0f172a";
      ctx.stroke();
    });

    // Draw query point
    if (queryPoint) {
      const predColor = result && result.predicted >= 0 ? CLASSES[result.predicted].color : "#ffffff";
      ctx.beginPath();
      ctx.arc(queryPoint.x, queryPoint.y, 10, 0, Math.PI * 2);
      ctx.fillStyle = predColor;
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = "#ffffff";
      ctx.stroke();

      // Star / Diamond marker inside query point
      ctx.fillStyle = "#0b0f19";
      ctx.beginPath();
      ctx.arc(queryPoint.x, queryPoint.y, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Update metrics
    countEl.textContent = trainingPoints.length;
    if (result && result.predicted >= 0) {
      predEl.textContent = CLASSES[result.predicted].name;
      predEl.style.color = CLASSES[result.predicted].color;
      votesEl.textContent = `A: ${result.counts[0]} · B: ${result.counts[1]} · C: ${result.counts[2]}`;
    } else {
      predEl.textContent = "—";
      predEl.style.color = "";
      votesEl.textContent = "—";
    }
  }

  function presetClusters() {
    trainingPoints = [];
    const centers = [
      { x: 170, y: 140, cls: 0 },
      { x: 480, y: 150, cls: 1 },
      { x: 330, y: 330, cls: 2 }
    ];
    for (const c of centers) {
      for (let i = 0; i < 20; i++) {
        const angle = Math.random() * Math.PI * 2;
        const r = Math.random() * 68;
        trainingPoints.push({
          x: Math.max(20, Math.min(canvas.width - 20, c.x + Math.cos(angle) * r)),
          y: Math.max(20, Math.min(canvas.height - 20, c.y + Math.sin(angle) * r)),
          cls: c.cls
        });
      }
    }
    queryPoint = { x: 330, y: 215 };
    draw();
  }

  function presetOverlap() {
    trainingPoints = [];
    for (let i = 0; i < 65; i++) {
      const cls = i % 3;
      const baseX = cls === 0 ? 250 : cls === 1 ? 400 : 325;
      const baseY = cls === 0 ? 190 : cls === 1 ? 190 : 280;
      trainingPoints.push({
        x: Math.max(20, Math.min(canvas.width - 20, baseX + (Math.random() - 0.5) * 210)),
        y: Math.max(20, Math.min(canvas.height - 20, baseY + (Math.random() - 0.5) * 180)),
        cls
      });
    }
    queryPoint = { x: 335, y: 220 };
    draw();
  }

  canvas.addEventListener("click", (e) => {
    const pos = getCanvasCoords(e);
    if (clickMode === "query") {
      queryPoint = pos;
    } else {
      trainingPoints.push({ x: pos.x, y: pos.y, cls: parseInt(clickMode, 10) });
    }
    draw();
  });

  kSlider.addEventListener("input", () => {
    K = parseInt(kSlider.value, 10);
    kVal.textContent = K;
    draw();
  });

  metricSel.addEventListener("change", () => {
    metric = metricSel.value;
    draw();
  });

  boundaryChk.addEventListener("change", () => {
    showBoundary = boundaryChk.checked;
    draw();
  });

  document.querySelectorAll("#knn-mode-group .seg-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("#knn-mode-group .seg-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      clickMode = btn.dataset.mode;
      hintEl.textContent =
        clickMode === "query"
          ? "Click to place a query point & inspect its K nearest neighbors"
          : `Click anywhere to add a new ${CLASSES[parseInt(clickMode, 10)].name} training point`;
    });
  });

  document.getElementById("knn-preset-clusters").addEventListener("click", presetClusters);
  document.getElementById("knn-preset-moons").addEventListener("click", presetOverlap);
  document.getElementById("knn-clear").addEventListener("click", () => {
    trainingPoints = [];
    draw();
  });

  window.addEventListener("ml-theme-change", draw);

  presetClusters();
})();
