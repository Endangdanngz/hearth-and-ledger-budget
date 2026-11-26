// Hearth & Ledger — charts.js
// The one chart the site needs, drawn as plain SVG so it works with no library
// and no network: a ring split into needs, wants, savings and the money still
// waiting for a job. Each segment is a circle whose visible arc is set with
// stroke-dasharray; the segments are laid end to end starting at the top.
'use strict';

var HL_SEGMENT_COLORS = {
  need: '#20503a',
  want: '#e9a13b',
  save: '#7cae5c',
  rest: '#ddd6c4'
};

// segments: [{ key, label, value }] in drawing order. centreTop and
// centreBottom are the two lines of text in the hole of the ring — the
// Planner puts the savings rate there. A plan of all zeroes draws an empty
// stone ring rather than dividing by nothing.
function hlDonutSVG(segments, centreTop, centreBottom) {
  var size = 230;
  var radius = 84;
  var stroke = 30;
  var circumference = 2 * Math.PI * radius;
  var total = 0;
  segments.forEach(function (s) { total += Math.max(0, s.value); });

  var parts = [];
  parts.push('<svg viewBox="0 0 ' + size + ' ' + size + '" class="donut" role="img" aria-label="Ring chart of where the pay goes">');
  parts.push('<circle cx="115" cy="115" r="' + radius + '" fill="none" stroke="' + HL_SEGMENT_COLORS.rest + '" stroke-width="' + stroke + '"/>');

  if (total > 0) {
    var covered = 0;
    segments.forEach(function (s) {
      var value = Math.max(0, s.value);
      if (value <= 0) return;
      var frac = value / total;
      // A hair shaved off each arc keeps neighbouring colours from touching.
      var arc = Math.max(0, frac * circumference - 2);
      var offset = -covered * circumference;
      parts.push(
        '<circle cx="115" cy="115" r="' + radius + '" fill="none"' +
        ' stroke="' + HL_SEGMENT_COLORS[s.key] + '" stroke-width="' + stroke + '"' +
        ' stroke-dasharray="' + arc.toFixed(2) + ' ' + (circumference - arc).toFixed(2) + '"' +
        ' stroke-dashoffset="' + offset.toFixed(2) + '"' +
        ' transform="rotate(-90 115 115)"><title>' + s.label + ': ' + hlMoney(value) + '</title></circle>'
      );
      covered += frac;
    });
  }

  parts.push('<text x="115" y="110" class="donut-big">' + centreTop + '</text>');
  parts.push('<text x="115" y="134" class="donut-small">' + centreBottom + '</text>');
  parts.push('</svg>');
  return parts.join('');
}

// The legend under the ring: a colour chip, the name, the amount and the
// share of take-home pay, one row per segment.
function hlDonutLegend(segments, income) {
  var rows = segments.map(function (s) {
    return '<li><span class="chip" style="background:' + HL_SEGMENT_COLORS[s.key] + '"></span>' +
      '<span class="legend-name">' + s.label + '</span>' +
      '<span class="legend-fig">' + hlMoney(s.value) + ' · ' + hlShare(s.value, income) + '</span></li>';
  });
  return '<ul class="legend">' + rows.join('') + '</ul>';
}
