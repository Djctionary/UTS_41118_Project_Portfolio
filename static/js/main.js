/* main.js — interactivity + Chart.js rendering. Depends on charts.js (DATA). */
(function () {
  "use strict";

  // Shared Chart.js styling -------------------------------------------------
  const INK = "#1a1d24", SOFT = "#4a5160", LINE = "#e4e8ef";
  const ACC = "#2f4cdd", GOOD = "#1a9e6b", BAD = "#d6453d", WARN = "#d98a13";
  const PURPLE = "#7b5cd6", TEAL = "#159e8c";
  if (window.Chart) {
    Chart.defaults.font.family = "Inter, system-ui, sans-serif";
    Chart.defaults.font.size = 12;
    Chart.defaults.color = SOFT;
    Chart.defaults.plugins.legend.labels.boxWidth = 12;
    Chart.defaults.plugins.legend.labels.usePointStyle = true;
    Chart.defaults.plugins.tooltip.padding = 10;
    Chart.defaults.plugins.tooltip.cornerRadius = 8;
  }
  const grid = { color: LINE, drawBorder: false };

  // ---- Nav solid-on-scroll + floating back-to-top -------------------------
  const nav = document.querySelector(".nav");
  const toTop = document.getElementById("toTop");
  const onScroll = () => {
    const y = window.scrollY;
    if (nav) nav.classList.toggle("scrolled", y > 60);
    if (toTop) toTop.classList.toggle("show", y > 400);
  };
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });
  if (toTop) toTop.addEventListener("click", () =>
    window.scrollTo({ top: 0, behavior: "smooth" }));

  // ---- Subject tab switching ---------------------------------------------
  document.querySelectorAll("[data-tabgroup]").forEach(function (group) {
    const name = group.getAttribute("data-tabgroup");
    group.querySelectorAll("button[data-subject]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const subj = btn.getAttribute("data-subject");
        group.querySelectorAll("button[data-subject]").forEach(b =>
          b.classList.toggle("active", b === btn));
        document.querySelectorAll('[data-panelgroup="' + name + '"]').forEach(function (panel) {
          panel.style.display =
            panel.getAttribute("data-subject") === subj ? "" : "none";
          // pause hidden videos
          panel.querySelectorAll("video").forEach(v => {
            if (panel.style.display === "none") v.pause();
          });
        });
      });
    });
  });

  // ---- Scroll reveal ------------------------------------------------------
  const io = new IntersectionObserver(function (entries) {
    entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
  }, { threshold: 0.12 });
  document.querySelectorAll(".reveal").forEach(el => io.observe(el));

  if (!window.Chart || typeof DATA === "undefined") return;

  // Render a chart only when it scrolls into view (keeps initial load snappy)
  function lazyChart(id, build) {
    const el = document.getElementById(id);
    if (!el) return;
    const obs = new IntersectionObserver(function (entries, o) {
      entries.forEach(e => { if (e.isIntersecting) { build(el.getContext("2d")); o.disconnect(); } });
    }, { threshold: 0.25 });
    obs.observe(el);
  }

  // ---- 1. Cost-sweep trade-off (% change vs baseline) ---------------------
  lazyChart("chart-costsweep", function (ctx) {
    const d = DATA.costSweepRel;
    new Chart(ctx, {
      type: "bar",
      data: {
        labels: d.labels,
        datasets: [
          { label: "MPJPE (accuracy)", data: d.mpjpe, backgroundColor: BAD },
          { label: "Joint-jump rate", data: d.jjr, backgroundColor: ACC },
          { label: "Max jump", data: d.maxJump, backgroundColor: PURPLE },
          { label: "Self-collision rate", data: d.scr, backgroundColor: GOOD },
        ],
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        scales: {
          y: { grid, title: { display: true, text: "% change vs baseline (lower = better)" },
               ticks: { callback: v => v + "%" } },
          x: { grid: { display: false } },
        },
        plugins: { tooltip: { callbacks: { label: c => c.dataset.label + ": " +
          (c.parsed.y > 0 ? "+" : "") + c.parsed.y + "%" } } },
      },
    });
  });

  // ---- 2. Laban radar (normalized to human source = 100%) -----------------
  lazyChart("chart-laban", function (ctx) {
    const L = DATA.laban, src = L.series["Human source"];
    const norm = arr => arr.map((v, i) => +(100 * v / src[i]).toFixed(1));
    const colors = { "Human source": INK, "Baseline": BAD, "WV cost 5": ACC, "WV cost 30": GOOD };
    const ds = Object.keys(L.series).map(k => ({
      label: k, data: norm(L.series[k]),
      borderColor: colors[k], backgroundColor: colors[k] + "22",
      borderWidth: k === "Human source" ? 2.5 : 1.8,
      borderDash: k === "Human source" ? [] : (k === "Baseline" ? [5, 4] : []),
      pointRadius: 2.5,
    }));
    new Chart(ctx, {
      type: "radar",
      data: { labels: L.axes, datasets: ds },
      options: {
        responsive: true, maintainAspectRatio: false,
        scales: { r: { suggestedMin: 0, suggestedMax: 120, grid: { color: LINE },
          angleLines: { color: LINE }, pointLabels: { font: { size: 13, weight: "600" }, color: INK },
          ticks: { callback: v => v + "%", backdropColor: "transparent", color: "#aab" } } },
        plugins: { tooltip: { callbacks: { label: c => c.dataset.label + ": " + c.parsed.r + "% of human" } } },
      },
    });
  });

  // ---- 3. Per-emotion MPJPE ----------------------------------------------
  lazyChart("chart-emotion", function (ctx) {
    const e = DATA.emotionMpjpe;
    new Chart(ctx, {
      type: "bar",
      data: {
        labels: e.labels.map(s => s[0].toUpperCase() + s.slice(1)),
        datasets: [
          { label: "Baseline", data: e.baseline, backgroundColor: "#b9c2d6" },
          { label: "WV cost 5", data: e.cost5, backgroundColor: ACC },
          { label: "WV cost 30", data: e.cost30, backgroundColor: WARN },
        ],
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        scales: { y: { grid, suggestedMin: 62, suggestedMax: 71,
          title: { display: true, text: "MPJPE (mm)" } }, x: { grid: { display: false } } },
      },
    });
  });

  // ---- 4. Collision-pair reduction (baseline vs cost30) -------------------
  lazyChart("chart-collision", function (ctx) {
    const c = DATA.collision;
    new Chart(ctx, {
      type: "bar",
      data: {
        labels: c.labels,
        datasets: [
          { label: "Baseline", data: c.baseline, backgroundColor: "#b9c2d6" },
          { label: "WV cost 30", data: c.cost30, backgroundColor: ACC },
        ],
      },
      options: {
        indexAxis: "y", responsive: true, maintainAspectRatio: false,
        scales: { x: { grid, title: { display: true, text: "collision frame count" },
          ticks: { callback: v => v >= 1000 ? (v / 1000) + "k" : v } }, y: { grid: { display: false } } },
        plugins: { tooltip: { callbacks: { afterBody: items => {
          const i = items[0].dataIndex; return "Δ " + c.change[i] + "%"; } } } },
      },
    });
  });

  // ---- 5. BEAT2 emotion distribution (doughnut) ---------------------------
  lazyChart("chart-dist", function (ctx) {
    const d = DATA.distribution;
    new Chart(ctx, {
      type: "doughnut",
      data: { labels: d.labels.map(s => s[0].toUpperCase() + s.slice(1)),
        datasets: [{ data: d.counts,
          backgroundColor: ["#2f4cdd","#7b5cd6","#d6453d","#159e8c","#d98a13","#1a9e6b","#3aa0e0","#9a6cd0"],
          borderWidth: 2, borderColor: "#fff" }] },
      options: { responsive: true, maintainAspectRatio: false, cutout: "58%",
        plugins: { legend: { position: "right" },
          tooltip: { callbacks: { label: c => c.label + ": " + c.parsed + " clips" } } } },
    });
  });

  // ---- 6. RL final reward vs peak reward ----------------------------------
  lazyChart("chart-rl-reward", function (ctx) {
    const r = DATA.rl;
    new Chart(ctx, {
      type: "bar",
      data: { labels: r.subjects, datasets: [
        { label: "Final reward", data: r.finalReward, backgroundColor: ACC },
        { label: "Peak reward", data: r.peakReward, backgroundColor: "#b9c2d6" },
      ] },
      options: { responsive: true, maintainAspectRatio: false,
        scales: { y: { grid, title: { display: true, text: "reward" } }, x: { grid: { display: false } } } },
    });
  });

  // ---- 7. RL tracking & termination -----------------------------------
  lazyChart("chart-rl-err", function (ctx) {
    const r = DATA.rl;
    new Chart(ctx, {
      type: "bar",
      data: { labels: r.subjects, datasets: [
        { label: "Anchor pos err (m)", data: r.anchorPosErr, backgroundColor: ACC, yAxisID: "y" },
        { label: "Body pos err (m)", data: r.bodyPosErr, backgroundColor: GOOD, yAxisID: "y" },
        { label: "EE-body termination rate", data: r.termEeBodyPos, backgroundColor: BAD, yAxisID: "y1",
          type: "line", borderColor: BAD, pointRadius: 4, fill: false },
      ] },
      options: { responsive: true, maintainAspectRatio: false,
        scales: {
          y: { grid, position: "left", title: { display: true, text: "tracking error (m)" } },
          y1: { grid: { display: false }, position: "right", title: { display: true, text: "termination rate" } },
          x: { grid: { display: false } } } },
    });
  });
})();
