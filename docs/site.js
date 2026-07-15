function isDark() {
  const stamped = document.documentElement.getAttribute("data-theme");
  if (stamped === "dark") return true;
  if (stamped === "light") return false;
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

function colors() {
  const dark = isDark();
  return {
    after: dark ? "#d95926" : "#eb6834",
    text: dark ? "#fbfaf7" : "#16150f",
    muted: dark ? "#a3a196" : "#6b6960",
    grid: dark ? "#35332b" : "#e3e1da",
  };
}

function svgEl(tag, attrs) {
  const el = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const k in attrs) el.setAttribute(k, attrs[k]);
  return el;
}

function renderBarChart() {
  const svg = document.getElementById("chart-bar");
  svg.innerHTML = "";
  const c = colors();
  const W = 640, H = 280;
  const padL = 40, padB = 44, padT = 20, padR = 20;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const maxVal = 16;
  const groups = [
    { label: "Oct 2021–Sep 2022", sub: "(pre-ChatGPT)", n: AI_SHARE.before.n, explicit: AI_SHARE.before.explicitPct, either: AI_SHARE.before.eitherPct },
    { label: "Jul 2026", sub: "(current)", n: AI_SHARE.after.n, explicit: AI_SHARE.after.explicitPct, either: AI_SHARE.after.eitherPct },
  ];
  const groupW = 160, barW = 56, barGap = 8;
  const gap = (plotW - groupW * groups.length) / (groups.length + 1);

  [0, 4, 8, 12, 16].forEach((tick) => {
    const y = padT + plotH - (tick / maxVal) * plotH;
    svg.appendChild(svgEl("line", { x1: padL, x2: W - padR, y1: y, y2: y, stroke: c.grid, "stroke-width": 1 }));
    const t = svgEl("text", { x: padL - 8, y: y + 3, "text-anchor": "end", class: "axis-label" });
    t.textContent = tick + "%";
    svg.appendChild(t);
  });

  groups.forEach((g, i) => {
    const gx = padL + gap * (i + 1) + groupW * i;
    const x1 = gx + groupW / 2 - barW - barGap / 2;
    const x2 = gx + groupW / 2 + barGap / 2;

    [
      { x: x1, val: g.explicit, label: "explicit AI", solid: true },
      { x: x2, val: g.either, label: "AI or automation", solid: false },
    ].forEach((b) => {
      const barH = (b.val / maxVal) * plotH;
      const y = padT + plotH - barH;
      // Solid fill for the statistically significant explicit-AI series;
      // outline-only for the noisier automation bucket, a secondary
      // encoding (not just color) for which number is the real finding.
      const attrs = b.solid
        ? { x: b.x, y, width: barW, height: barH, rx: 4, fill: c.after }
        : { x: b.x + 1, y: y + 1, width: barW - 2, height: Math.max(barH - 2, 0), rx: 3, fill: "none", stroke: c.muted, "stroke-width": 1.5 };
      svg.appendChild(svgEl("rect", attrs));
      const valLabel = svgEl("text", { x: b.x + barW / 2, y: y - 8, "text-anchor": "middle", class: "bar-label" });
      valLabel.textContent = `${b.val.toFixed(0)}%`;
      svg.appendChild(valLabel);
    });

    const l1 = svgEl("text", { x: gx + groupW / 2, y: H - padB + 18, "text-anchor": "middle", class: "axis-label" });
    l1.textContent = g.label;
    svg.appendChild(l1);
    const l2 = svgEl("text", { x: gx + groupW / 2, y: H - padB + 30, "text-anchor": "middle", class: "axis-label" });
    l2.textContent = `${g.sub} (n=${g.n})`;
    svg.appendChild(l2);
  });

  svg.appendChild(svgEl("line", { x1: padL, x2: W - padR, y1: padT + plotH, y2: padT + plotH, stroke: c.grid, "stroke-width": 1 }));
}

function renderLineChart() {
  const svg = document.getElementById("chart-line");
  svg.innerHTML = "";
  const c = colors();
  const W = 640, H = 280;
  const padL = 44, padB = 32, padT = 20, padR = 20;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const years = PSA_SERIES.years;
  const minVal = 4, maxVal = 7;

  [4, 4.5, 5, 5.5, 6, 6.5, 7].forEach((tick) => {
    const y = padT + plotH - ((tick - minVal) / (maxVal - minVal)) * plotH;
    svg.appendChild(svgEl("line", { x1: padL, x2: W - padR, y1: y, y2: y, stroke: c.grid, "stroke-width": 1 }));
    const t = svgEl("text", { x: padL - 8, y: y + 3, "text-anchor": "end", class: "axis-label" });
    t.textContent = tick;
    svg.appendChild(t);
  });

  const xFor = (i) => padL + (i / (years.length - 1)) * plotW;
  const yFor = (v) => padT + plotH - ((v / 1000 - minVal) / (maxVal - minVal)) * plotH;

  function drawSeries(vals, color) {
    let d = "";
    vals.forEach((v, i) => {
      const x = xFor(i), y = yFor(v);
      d += (i === 0 ? "M" : "L") + x + "," + y + " ";
    });
    svg.appendChild(svgEl("path", { d, fill: "none", stroke: color, "stroke-width": 2.5, "stroke-linejoin": "round" }));
    vals.forEach((v, i) => {
      svg.appendChild(svgEl("circle", { cx: xFor(i), cy: yFor(v), r: 4, fill: color }));
    });
  }

  drawSeries(PSA_SERIES.total, c.after);

  // ChatGPT launch marker at 2022
  const idx2022 = years.indexOf("2022");
  const mx = xFor(idx2022);
  svg.appendChild(svgEl("line", { x1: mx, x2: mx, y1: padT, y2: padT + plotH, stroke: c.text, "stroke-width": 1, "stroke-dasharray": "3,3", opacity: 0.4 }));
  const mt = svgEl("text", { x: mx + 6, y: padT + 10, class: "axis-label" });
  mt.textContent = "ChatGPT launch";
  svg.appendChild(mt);

  years.forEach((yr, i) => {
    const t = svgEl("text", { x: xFor(i), y: H - padB + 18, "text-anchor": "middle", class: "axis-label" });
    t.textContent = yr;
    svg.appendChild(t);
  });

  svg.appendChild(svgEl("line", { x1: padL, x2: W - padR, y1: padT + plotH, y2: padT + plotH, stroke: c.grid, "stroke-width": 1 }));
}

function renderTermTable() {
  const el = document.getElementById("term-table");
  const beforeAll = { ...TERM_COUNTS.before.explicit, ...TERM_COUNTS.before.automation };
  const afterAll = { ...TERM_COUNTS.after.explicit, ...TERM_COUNTS.after.automation };
  const allTerms = new Set([...Object.keys(beforeAll), ...Object.keys(afterAll)]);
  const explicitTerms = new Set([...Object.keys(TERM_COUNTS.before.explicit), ...Object.keys(TERM_COUNTS.after.explicit)]);
  let rows = "";
  [...allTerms].sort((a, b) => (afterAll[b] || 0) - (afterAll[a] || 0)).forEach((term) => {
    const bucket = explicitTerms.has(term) ? "explicit AI" : "automation";
    rows += `<tr><td>${term}</td><td>${bucket}</td><td>${beforeAll[term] || 0}</td><td>${afterAll[term] || 0}</td></tr>`;
  });
  el.innerHTML = `
    <thead><tr><th>Term</th><th>Bucket</th><th>Pre-ChatGPT hits</th><th>Current hits</th></tr></thead>
    <tbody>${rows}</tbody>
  `;
}

// --- line-level diff (LCS-based), classic git-diff style: whole lines
// added/removed. Most of these bullets are unrelated rewrites, so line
// granularity is the right default. A handful of lines are the same
// sentence with a small edit though (see mergeSimilarPairs below), and
// those get a word-level diff instead so the change reads at its actual
// size. ---
function lineDiff(oldText, newText) {
  const a = oldText.split("\n"), b = newText.split("\n");
  const n = a.length, m = b.length;
  const dp = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const ops = [];
  let i = 0, j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) {
      ops.push(["eq", a[i]]);
      i++; j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      ops.push(["del", a[i]]);
      i++;
    } else {
      ops.push(["ins", b[j]]);
      j++;
    }
  }
  while (i < n) ops.push(["del", a[i++]]);
  while (j < m) ops.push(["ins", b[j++]]);
  return ops;
}

function tokenize(text) {
  return text.match(/\S+|\s+/g) || [];
}

function wordDiff(oldLine, newLine) {
  const a = tokenize(oldLine), b = tokenize(newLine);
  const n = a.length, m = b.length;
  const dp = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const ops = [];
  let i = 0, j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) { ops.push(["eq", a[i]]); i++; j++; }
    else if (dp[i + 1][j] >= dp[i][j + 1]) { ops.push(["del", a[i]]); i++; }
    else { ops.push(["ins", b[j]]); j++; }
  }
  while (i < n) ops.push(["del", a[i++]]);
  while (j < m) ops.push(["ins", b[j++]]);
  return ops;
}

// Two lines "match" for word-level diffing if they share enough words that
// showing the small in-line change reads better than two full-line swaps.
function wordOverlap(a, b) {
  const wa = new Set(a.toLowerCase().split(/\s+/).filter((w) => w.length > 3));
  const wb = new Set(b.toLowerCase().split(/\s+/).filter((w) => w.length > 3));
  if (!wa.size || !wb.size) return 0;
  let shared = 0;
  wa.forEach((w) => { if (wb.has(w)) shared++; });
  return shared / Math.min(wa.size, wb.size);
}

// Line-level ops read as noise when a del and an ins nearby are really the
// same sentence with a small edit (the LCS backtrack groups all the dels
// in a block before all the ins, so the matching del/ins are not always
// adjacent in the raw ops). Within each contiguous del-then-ins block,
// greedily pair the most similar del/ins by word overlap and render those
// as a single word-level diff instead of two full lines swapped.
function mergeSimilarPairs(ops) {
  const merged = [];
  let i = 0;
  while (i < ops.length) {
    if (ops[i][0] !== "del") { merged.push(ops[i]); i++; continue; }
    let dEnd = i;
    while (dEnd < ops.length && ops[dEnd][0] === "del") dEnd++;
    let iEnd = dEnd;
    while (iEnd < ops.length && ops[iEnd][0] === "ins") iEnd++;
    const dels = ops.slice(i, dEnd);
    const inss = ops.slice(dEnd, iEnd);
    const pairs = [];
    dels.forEach((d, di) => inss.forEach((n, ni) => {
      const score = wordOverlap(d[1], n[1]);
      if (score >= 0.4) pairs.push([score, di, ni]);
    }));
    pairs.sort((a, b) => b[0] - a[0]);
    const usedD = new Set(), usedN = new Set();
    const matchOf = new Array(dels.length).fill(-1);
    pairs.forEach(([, di, ni]) => {
      if (usedD.has(di) || usedN.has(ni)) return;
      usedD.add(di); usedN.add(ni);
      matchOf[di] = ni;
    });
    dels.forEach((d, di) => {
      if (matchOf[di] >= 0) merged.push(["changed", wordDiff(d[1], inss[matchOf[di]][1])]);
      else merged.push(d);
    });
    inss.forEach((n, ni) => { if (!usedN.has(ni)) merged.push(n); });
    i = iEnd;
  }
  return merged;
}

function lineText(item) {
  return typeof item === "string" ? item : item.text;
}

function jdBlock(jd) {
  const resp = jd.responsibilities.map(lineText);
  const qual = jd.qualifications.map(lineText);
  const NL = String.fromCharCode(10);
  return jd.title + NL + NL + "Responsibilities:" + NL + resp.join(NL) + NL + NL + "Qualifications:" + NL + qual.join(NL);
}

function citationsFor(jd) {
  const map = new Map();
  [...jd.responsibilities, ...jd.qualifications].forEach((item) => {
    if (typeof item !== "string" && item.source) map.set(item.text, item.source);
  });
  return map;
}

function renderDiff(container, oldText, newJd) {
  const newText = jdBlock(newJd);
  const ops = mergeSimilarPairs(lineDiff(oldText, newText));
  const citations = citationsFor(newJd);
  container.innerHTML = "";
  const pre = document.createElement("div");
  pre.className = "diff-block";
  function addCitation(row, line) {
    const source = citations.get(line);
    if (!source) return;
    const marker = document.createElement("button");
    marker.type = "button";
    marker.className = "cite-marker";
    marker.textContent = source.company;
    marker.setAttribute("aria-label", `Show source for this line: ${source.company}`);
    const detail = document.createElement("div");
    detail.className = "cite-detail";
    detail.hidden = true;
    detail.innerHTML = `<strong>${source.title}</strong>, ${source.company}: &ldquo;${source.snippet}&rdquo;`;
    marker.addEventListener("click", () => { detail.hidden = !detail.hidden; });
    row.appendChild(marker);
    row.appendChild(detail);
  }

  ops.forEach(([type, line], idx) => {
    const row = document.createElement("div");
    row.className = "diff-line diff-line-" + type;
    if (idx === 0) row.classList.add("diff-line-title");
    if (type === "eq" && (line === "Responsibilities:" || line === "Qualifications:")) {
      row.classList.add("diff-line-heading");
    }
    if (type === "changed") {
      const marker = document.createElement("span");
      marker.className = "diff-marker";
      marker.textContent = "~ ";
      row.appendChild(marker);
      let insText = "";
      line.forEach(([wtype, tok]) => {
        if (wtype === "eq") { row.appendChild(document.createTextNode(tok)); return; }
        const span = document.createElement("span");
        span.className = "diff-word-" + wtype;
        span.textContent = tok;
        row.appendChild(span);
        if (wtype === "ins") insText += tok;
      });
      addCitation(row, line.filter((op) => op[0] !== "del").map((op) => op[1]).join(""));
    } else {
      const marker = document.createElement("span");
      marker.className = "diff-marker";
      marker.textContent = type === "eq" ? "  " : type === "del" ? "- " : "+ ";
      row.appendChild(marker);
      row.appendChild(document.createTextNode(line || " "));
      if (type === "ins") addCitation(row, line);
    }
    pre.appendChild(row);
  });
  container.appendChild(pre);
}

function referenceCard(jd, badge) {
  const div = document.createElement("div");
  div.className = "ref-card";
  div.innerHTML = `
    <div class="jd-era">${jd.era}${badge ? `<span class="badge">${badge}</span>` : ""}</div>
    ${jd.note ? `<div class="ref-note">${jd.note}</div>` : ""}
    <div class="jd-title">${jd.title}</div>
    <div class="jd-company">${jd.company}</div>
    <h4>Responsibilities</h4>
    <ul>${jd.responsibilities.map((r) => `<li>${r}</li>`).join("")}</ul>
    <h4>Qualifications</h4>
    <ul>${jd.qualifications.map((q) => `<li>${q}</li>`).join("")}</ul>
  `;
  return div;
}

function renderExample() {
  const ex = EXAMPLE;
  const diffHeader = document.getElementById("diff-header");
  diffHeader.innerHTML = `
    <div class="jd-era">${ex.archived.era} <span class="diff-arrow">&rarr;</span> ${ex.llm.era}<span class="badge">LLM-generated</span></div>
    <div class="jd-title">${ex.archived.title}</div>
    <div class="jd-company">${ex.archived.company}</div>
  `;
  renderDiff(document.getElementById("diff-body"), jdBlock(ex.archived), ex.llm);

  const refEl = document.getElementById("jd-reference");
  refEl.innerHTML = "";
  refEl.appendChild(referenceCard(ex.actual, ""));

  document.getElementById("jd-takeaway").textContent = ex.takeaway;
}

function renderEvidenceTable() {
  const includeAutomation = document.getElementById("filter-automation").checked;
  const rows = AI_HITS.filter((h) => includeAutomation || h.hasExplicit);
  document.getElementById("evidence-count").textContent = `${rows.length} postings shown`;

  const el = document.getElementById("evidence-table");
  el.innerHTML = "";
  const scroll = document.createElement("div");
  scroll.className = "evidence-scroll";
  el.appendChild(scroll);
  const table = document.createElement("table");
  table.className = "evidence";
  table.innerHTML = "<thead><tr><th>Era</th><th>Posting</th><th>Terms</th><th class=\"evidence-expand-col\"></th></tr></thead>";
  const tbody = document.createElement("tbody");

  rows.forEach((h) => {
    const tr = document.createElement("tr");
    tr.className = "evidence-row";
    const eraLabel = h.era === "archived" ? "pre-ChatGPT" : "current";
    const chips = h.terms
      .filter((t) => includeAutomation || t.bucket === "explicit")
      .map((t) => `<span class="chip chip-${t.bucket}">${t.term}${t.count > 1 ? ` &times;${t.count}` : ""}</span>`)
      .join(" ");
    tr.innerHTML = `
      <td><span class="era-badge era-${h.era}">${eraLabel}</span></td>
      <td><div class="evidence-title">${h.title}</div><div class="evidence-company">${h.company}</div></td>
      <td>${chips}</td>
      <td class="evidence-chevron">&rsaquo;</td>
    `;
    tr.addEventListener("click", () => {
      const next = tr.nextElementSibling;
      if (next && next.classList.contains("evidence-detail")) {
        next.remove();
        tr.classList.remove("evidence-row-open");
        return;
      }
      document.querySelectorAll(".evidence-detail").forEach((d) => d.remove());
      document.querySelectorAll(".evidence-row-open").forEach((r) => r.classList.remove("evidence-row-open"));
      tr.classList.add("evidence-row-open");
      const detailRow = document.createElement("tr");
      detailRow.className = "evidence-detail";
      const shown = h.terms.filter((t) => includeAutomation || t.bucket === "explicit");
      detailRow.innerHTML = `<td colspan="4">${shown
        .map((t) => `<div class="snippet"><strong>${t.term}</strong>: &ldquo;${t.snippet || ""}&rdquo;</div>`)
        .join("")}</td>`;
      tr.after(detailRow);
    });
    tbody.appendChild(tr);
  });
  table.appendChild(tbody);
  scroll.appendChild(table);
}

function renderAll() {
  renderBarChart();
  renderLineChart();
  renderTermTable();
}

renderAll();
renderExample();
renderEvidenceTable();
document.getElementById("filter-automation").addEventListener("change", renderEvidenceTable);
window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", renderAll);
