// Number formatting for the dashboard. UK conventions: thousands separated by
// commas, intervals written "95% CI X to Y", no dashes in ranges.

const missing = (v) => v === null || v === undefined || Number.isNaN(Number(v));

export function fixed(v, digits = 3) {
  if (missing(v)) return 'n/a';
  const s = Number(v).toFixed(digits);
  // avoid "-0.000"
  return /^-0\.?0*$/.test(s) ? s.slice(1) : s;
}

export function thousands(v, digits = 0) {
  if (missing(v)) return 'n/a';
  return Number(v).toLocaleString('en-GB', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

// v is a proportion (0.146); returns "14.6%"
export function pct(v, digits = 1) {
  if (missing(v)) return 'n/a';
  return `${fixed(Number(v) * 100, digits)}%`;
}

// v is already a percentage (14.6)
export function pctOf(v, digits = 1) {
  if (missing(v)) return 'n/a';
  return `${fixed(v, digits)}%`;
}

// c = { est, lo, hi }; scale multiplies all three (100 for proportions to percentages)
export function ciText(c, digits = 3, { scale = 1, unit = '', sep = false } = {}) {
  if (!c || missing(c.est)) return 'n/a';
  const f = (x) => (sep ? thousands(x * scale, digits) : fixed(x * scale, digits));
  const u = unit;
  if (missing(c.lo) || missing(c.hi)) return `${f(c.est)}${u}`;
  // the unit goes on the estimate only, as in the manuscript: "61.4% (95% CI 55.8 to 64.9)"
  return `${f(c.est)}${u} (95% CI ${f(c.lo)} to ${f(c.hi)})`;
}

// Interval only, no estimate: "95% CI 13.0 to 16.2"
export function ciOnly(c, digits = 3, { scale = 1 } = {}) {
  if (!c || missing(c.lo) || missing(c.hi)) return '';
  return `95% CI ${fixed(c.lo * scale, digits)} to ${fixed(c.hi * scale, digits)}`;
}

export function naira(v, digits = 0) {
  return thousands(v, digits);
}
