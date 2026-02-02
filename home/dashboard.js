// ============================================================
//  dashboard.js (APS fixes + working IoD notes)
// ============================================================

// JSON path
const DATA_URL = "data.json";

// Constants
const ALL_VALUE = "__all__";
const IOD_TABLE_KEY = "__IOD_TABLE10__";

// Global data
let DB = null;
let APS_TABLES = {};
let IOD_TABLE10 = null;
let IOD_DOMAIN_SUMMARY = null;
let POP_YEAR = null;

// Track visible domains in IoD comparison
let ACTIVE_DOMAINS = [];

// DOM elements
const datasetSelect = document.getElementById("datasetSelect");
const metricSelect = document.getElementById("metricSelect");
const splitSelect = document.getElementById("splitSelect");
const barModeSelect = document.getElementById("barModeSelect");
const compareSelect = document.getElementById("compareSelect");
const chartTitleEl = document.getElementById("chartTitle");
const chartSubEl =
  document.getElementById("chartSubTitle") ||
  document.getElementById("chartSubtitle");
const chartDiv = document.getElementById("chart");
const notesContent = document.getElementById("notesContent");

/* ============================================================
   LOAD DATA
   ============================================================ */
async function loadData() {
  try {
    const res = await fetch(DATA_URL);
    DB = await res.json();

    APS_TABLES = DB.tables || {};
    POP_YEAR = DB.popYear || null;

    if (DB.iod) {
      IOD_TABLE10 = DB.iod.table10 || null;
      IOD_DOMAIN_SUMMARY = DB.iod.domain_summary || null;
    }

    initControls();
    renderCurrentView();
  } catch (err) {
    console.error("Failed loading data.json", err);
    notesContent.innerHTML =
      "❌ Could not load data.json. Open console for details.";
  }
}

/* ============================================================
   CONTROL SETUP
   ============================================================ */
function initControls() {
  // APS table list
  const apsKeys = Object.keys(APS_TABLES).sort(
    (a, b) =>
      parseInt(a.replace(/\D/g, "")) - parseInt(b.replace(/\D/g, ""))
  );

  datasetSelect.innerHTML = "";
  apsKeys.forEach((k) => {
    const opt = document.createElement("option");
    opt.value = k;
    opt.textContent = k;
    datasetSelect.appendChild(opt);
  });

  // IoD item
  if (IOD_TABLE10) {
    const opt = document.createElement("option");
    opt.value = IOD_TABLE_KEY;
    opt.textContent = "IoD Table 10 – IMD Deciles";
    datasetSelect.appendChild(opt);
  }

  // Compare LAs
  if (compareSelect && IOD_TABLE10) {
    compareSelect.innerHTML = "";
    IOD_TABLE10.las.forEach((la) => {
      const opt = document.createElement("option");
      opt.value = la;
      opt.textContent = la;
      compareSelect.appendChild(opt);
    });
  }

  // Default bar mode
  barModeSelect.value = "stack";

  // Events
  datasetSelect.addEventListener("change", () => {
    updateMetricOptions();
    updateSplitOptions();
    renderCurrentView();
  });

  metricSelect.addEventListener("change", () => {
    updateSplitOptions();
    renderCurrentView();
  });

  splitSelect.addEventListener("change", renderCurrentView);
  barModeSelect.addEventListener("change", renderCurrentView);
  if (compareSelect)
    compareSelect.addEventListener("change", renderCurrentView);

  updateMetricOptions();
  updateSplitOptions();
}

/* ============================================================
   METRIC OPTIONS
   ============================================================ */
function addMetricOption(v, t) {
  const o = document.createElement("option");
  o.value = v;
  o.textContent = t;
  metricSelect.appendChild(o);
}

function updateMetricOptions() {
  const key = datasetSelect.value;
  metricSelect.innerHTML = "";

  if (key === IOD_TABLE_KEY) {
    addMetricOption("iod_counts", "Counts (LSOAs)");
    addMetricOption("iod_percent", "Percent of LSOAs within LA");
    addMetricOption("iod_compare", "Compare Domains");
    metricSelect.value = "iod_counts";
  } else {
    addMetricOption("aps_counts", "Counts (people)");
    addMetricOption("aps_percent", "Percent of Total Inactivity"); // ✔ FIXED
    metricSelect.value = "aps_counts";
  }
}

/* ============================================================
   SPLIT OPTIONS (APS ONLY)
   ============================================================ */
function updateSplitOptions() {
  const key = datasetSelect.value;

  if (key === IOD_TABLE_KEY) {
    splitSelect.disabled = true;
    splitSelect.innerHTML =
      "<option value='__all__'>Not used</option>";
    return;
  }

  const t = APS_TABLES[key];

  if (!t || !t.splitColumn) {
    splitSelect.disabled = true;
    splitSelect.innerHTML = "<option value='__all__'>No filter</option>";
    return;
  }

  splitSelect.disabled = false;
  splitSelect.innerHTML = "";

  const allOpt = document.createElement("option");
  allOpt.value = ALL_VALUE;
  allOpt.textContent = "All";
  splitSelect.appendChild(allOpt);

  const values = new Set();
  t.rows.forEach((r) => r.split && values.add(r.split));

  [...values].sort().forEach((v) => {
    const opt = document.createElement("option");
    opt.value = v;
    opt.textContent = v;
    splitSelect.appendChild(opt);
  });

  splitSelect.value = ALL_VALUE;
}

/* ============================================================
   DISPATCH VIEW
   ============================================================ */
function renderCurrentView() {
  if (datasetSelect.value === IOD_TABLE_KEY) {
    renderIodView();
  } else {
    renderApsView(datasetSelect.value);
  }
}

/* ============================================================
   APS VIEW — WITH % OF TOTAL INACTIVITY
   ============================================================ */
function renderApsView(tableKey) {
  const t = APS_TABLES[tableKey];
  if (!t) {
    Plotly.purge(chartDiv);
    chartTitleEl.textContent = "No data for this APS table.";
    chartSubEl.textContent = "";
    notesContent.innerHTML =
      "This table was not found in data.json.";
    return;
  }

  const metric = metricSelect.value;
  const splitFilter = splitSelect.value;
  const barMode =
    barModeSelect && barModeSelect.value === "group" ? "group" : "stack";

  // Filter rows
  let rows = t.rows || [];
  if (t.splitColumn && splitFilter !== ALL_VALUE) {
    rows = rows.filter((r) => (r.split || "") === splitFilter);
  }

  if (!rows.length) {
    Plotly.purge(chartDiv);
    chartTitleEl.textContent = `${t.title} — no data for this filter`;
    notesContent.innerHTML =
      "No rows matched the selected filter.";
    return;
  }

  const useSplitInLabel = !!t.splitColumn && splitFilter === ALL_VALUE;
  const xLabels = rows.map((r) =>
    useSplitInLabel && r.split ? `${r.area} — ${r.split}` : r.area
  );

  const traces = [];
  const cats = t.categories || [];

  for (const cat of cats) {
    const y = rows.map((r) => {
      const v = (r.categories && r.categories[cat]) || 0;

      if (metric === "aps_counts") return v;

      // ✔ Correct percentage logic
      const ti = r.total_inactivity;
      if (!ti || ti <= 0) return null;
      return (v / ti) * 100.0;
    });

    const hoverTemplate =
      metric === "aps_counts"
        ? `<b>%{x}</b><br>${cat}: %{y:,.0f} people<extra></extra>`
        : `<b>%{x}</b><br>${cat}: %{y:.2f}% of Total Inactivity<extra></extra>`;

    traces.push({
      type: "bar",
      name: cat,
      x: xLabels,
      y,
      hovertemplate: hoverTemplate
    });
  }

  Plotly.newPlot(
    chartDiv,
    traces,
    {
      barmode: barMode,
      height: 520,
      margin: { l: 70, r: 20, t: 40, b: 120 },
      hoverlabel: { font: { size: 13 }, bgcolor: "#111" }
    },
    { responsive: true }
  );

  chartTitleEl.textContent = t.title;
  chartSubEl.textContent =
    metric === "aps_counts"
      ? "Counts show the number of people inactive."
      : "Percent = category ÷ total inactivity × 100 (per LA)";

  notesContent.innerHTML =
    "APS: Percentages = <b>category_value ÷ total_inactivity × 100</b>";
}

/* ============================================================
   IOD — DECILES VIEW
   ============================================================ */
function renderIodView() {
  const metric = metricSelect.value;

  const laList =
    compareSelect && compareSelect.selectedOptions.length > 0
      ? [...compareSelect.selectedOptions].map((o) => o.value)
      : IOD_TABLE10.las.slice();

  if (metric === "iod_compare") {
    renderIodDomainCompare(laList);
    return;
  }

  const traces = [];

  for (let j = 0; j < IOD_TABLE10.deciles.length; j++) {
    const d = IOD_TABLE10.deciles[j];

    traces.push({
      type: "bar",
      name:
        d === 1
          ? "Decile 1 (most deprived)"
          : d === 10
          ? "Decile 10 (least deprived)"
          : `Decile ${d}`,
      x: laList,
      y: laList.map((la) => {
        const i = IOD_TABLE10.las.indexOf(la);
        return metric === "iod_counts"
          ? IOD_TABLE10.counts[i][j]
          : IOD_TABLE10.percents[i][j];
      }),
      hovertemplate:
        metric === "iod_counts"
          ? `<b>%{x}</b><br>${d}: %{y} LSOAs<extra></extra>`
          : `<b>%{x}</b><br>${d}: %{y:.2f}%<extra></extra>`
    });
  }

  Plotly.newPlot(
    chartDiv,
    traces,
    {
      barmode: barModeSelect.value,
      height: 520,
      margin: { l: 60, r: 20, t: 40, b: 100 }
    }
  );

  chartTitleEl.textContent = "IoD 2025 — IMD Deciles";
  chartSubEl.textContent =
    "Distribution of LSOAs across IMD deciles.";
  notesContent.innerHTML =
    "Deciles show how deprived each LA is (1 = most deprived).";
}

/* ============================================================
   IOD — DOMAIN COMPARISON WITH LEGEND AWARE NOTES
   ============================================================ */
function renderIodDomainCompare(laList) {
  const domains = [
    "Income",
    "Employment",
    "Health",
    "Education",
    "Crime",
    "Barriers",
    "Living Environment"
  ];

  ACTIVE_DOMAINS = domains.slice();

  const domainColors = [
    "#1f77b4",
    "#ff7f0e",
    "#2ca02c",
    "#d62728",
    "#9467bd",
    "#8c564b",
    "#e377c2"
  ];

  const traces = domains.map((dom, idx) => ({
    type: "bar",
    name: dom,
    marker: { color: domainColors[idx] },
    x: laList,
    y: laList.map((la) => IOD_DOMAIN_SUMMARY[la][dom]),
    hovertemplate:
      `<b>%{x}</b><br>${dom}: %{y:.2f}% in decile 1<extra></extra>`
  }));

  Plotly.newPlot(
    chartDiv,
    traces,
    {
      barmode: "group",
      height: 520,
      margin: { l: 60, r: 20, t: 40, b: 100 }
    }
  );

  chartTitleEl.textContent =
    "IoD 2025 — Domains driving deprivation";
  chartSubEl.textContent =
    "Click legend items to show/hide domains. Notes update automatically.";

  updateDomainNotes(laList);

  chartDiv.on("plotly_legendclick", () => {
    ACTIVE_DOMAINS = chartDiv.data
      .filter((t) => t.visible === true || t.visible === undefined)
      .map((t) => t.name);

    updateDomainNotes(laList);
  });
}

/* ============================================================
   NOTES (LEGEND AWARE) — HUMAN-READABLE VERSION
   ============================================================ */
function updateDomainNotes(laList) {
  const colors = {
    Income: "#1f77b4",
    Employment: "#ff7f0e",
    Health: "#2ca02c",
    Education: "#d62728",
    Crime: "#9467bd",
    Barriers: "#8c564b",
    "Living Environment": "#e377c2"
  };

  const lines = [];

  ACTIVE_DOMAINS.forEach((dom) => {
    let bestLa = null, bestVal = -Infinity;
    let worstLa = null, worstVal = Infinity;

    laList.forEach((la) => {
      const v = IOD_DOMAIN_SUMMARY[la][dom];
      if (v > bestVal) {
        bestVal = v;
        bestLa = la;
      }
      if (v < worstVal) {
        worstVal = v;
        worstLa = la;
      }
    });

    lines.push(`
      <div class="note-domain-block">
        <span class="note-color-box" style="background:${colors[dom]};"></span>
        <b style="color:${colors[dom]}">${dom}</b><br>
        
        <b>${bestLa}</b> has the <b>largest proportion of neighbourhoods in the 
        most deprived 10% nationally (decile 1)</b> (~${bestVal.toFixed(1)}%).<br>

        <b>${worstLa}</b> has the <b>smallest proportion</b> 
        (~${worstVal.toFixed(1)}%).
      </div>
    `);
  });

  // Add a universal explanation footer
  lines.push(`
    <div style="margin-top:8px; font-size:11px; opacity:0.8;">
      <i>Note: Higher percentages mean the local authority has a greater share of 
      neighbourhoods ranked among the most deprived 10% in England.</i>
    </div>
  `);

  notesContent.innerHTML = lines.join("");
}

/* ============================================================
   START
   ============================================================ */
loadData();