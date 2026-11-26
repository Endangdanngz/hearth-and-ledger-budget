// charts.js — small SVG charts drawn from the budget's own numbers.
// No library, no canvas: plain SVG strings the views drop into the page.

const PALETTE = ['#1d6f5f', '#e0a458', '#4a6fa5', '#b5546d', '#6d8f4e', '#7a5ea8', '#3f8f8a', '#c46a2d', '#5b7d99', '#96762e', '#a34d7f', '#4e7a3a', '#715f9e', '#2f6d8f'];

export function donutChart(entries, size = 240) {
  const total = entries.reduce((s, e) => s + e.value, 0);
  if (total <= 0) return '<p class="chart-empty">Nothing allocated yet — add an amount to see the split.</p>';
  const r = size / 2 - 6;
  const cx = size / 2;
  const cy = size / 2;
  const inner = r * 0.58;
  let angle = -Math.PI / 2;
  const arcs = [];
  entries.forEach((e, i) => {
    if (e.value <= 0) return;
    const sweep = (e.value / total) * Math.PI * 2;
    const a0 = angle;
    const a1 = angle + sweep;
    angle = a1;
    const large = sweep > Math.PI ? 1 : 0;
    const x0 = cx + r * Math.cos(a0), y0 = cy + r * Math.sin(a0);
    const x1 = cx + r * Math.cos(a1), y1 = cy + r * Math.sin(a1);
    const xi1 = cx + inner * Math.cos(a1), yi1 = cy + inner * Math.sin(a1);
    const xi0 = cx + inner * Math.cos(a0), yi0 = cy + inner * Math.sin(a0);
    const full = sweep >= Math.PI * 2 - 0.001;
    const d = full
      ? `M ${cx - r} ${cy} A ${r} ${r} 0 1 0 ${cx + r} ${cy} A ${r} ${r} 0 1 0 ${cx - r} ${cy} Z M ${cx - inner} ${cy} A ${inner} ${inner} 0 1 1 ${cx + inner} ${cy} A ${inner} ${inner} 0 1 1 ${cx - inner} ${cy} Z`
      : `M ${x0.toFixed(1)} ${y0.toFixed(1)} A ${r} ${r} 0 ${large} 1 ${x1.toFixed(1)} ${y1.toFixed(1)} L ${xi1.toFixed(1)} ${yi1.toFixed(1)} A ${inner} ${inner} 0 ${large} 0 ${xi0.toFixed(1)} ${yi0.toFixed(1)} Z`;
    arcs.push(`<path d="${d}" fill="${PALETTE[i % PALETTE.length]}"><title>${e.label}: ${e.display}</title></path>`);
  });
  const legend = entries
    .map((e, i) => `<li><span class="swatch" style="background:${PALETTE[i % PALETTE.length]}"></span>${e.label} <strong>${e.display}</strong> (${((e.value / total) * 100).toFixed(1)}%)</li>`)
    .join('');
  return `<div class="donut-wrap"><svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" role="img" aria-label="Donut chart of spending by group">${arcs.join('')}</svg><ul class="legend">${legend}</ul></div>`;
}

// One labelled bar: actual share against a target marker (the 50/30/20 rule).
export function ruleBar(label, actualPct, targetPct, amountText) {
  const width = Math.min(100, Math.max(0, actualPct));
  const over = actualPct > targetPct + 0.5;
  const cls = over ? 'bar over' : 'bar';
  return `<div class="rule-row">
    <div class="rule-head"><span>${label}</span><span>${amountText} · ${actualPct.toFixed(1)}% <em>(guide: ${targetPct}%)</em></span></div>
    <div class="${cls}"><span style="width:${width.toFixed(1)}%"></span><i class="target" style="left:${targetPct}%"></i></div>
  </div>`;
}

export function shareBar(pct) {
  const width = Math.min(100, Math.max(0, pct));
  return `<span class="share-bar"><span style="width:${width.toFixed(1)}%"></span></span>`;
}
