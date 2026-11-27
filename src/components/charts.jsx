import { useEffect, useRef, useState } from 'react';
import {
  CartesianGrid, Legend, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import { fixed } from '../lib/format.js';

// Categorical slots, dark steps (validated on the #0D1220 surface: CVD and
// normal-vision separation pass for adjacent pairs). Fixed order, never cycled.
export const SERIES = ['#3987e5', '#d95926', '#199e70', '#c98500', '#d55181', '#0ca30c'];
const INK = '#F4F0E6';
const MUTED = '#9AA3B8';
const GRID = 'rgba(255,255,255,0.09)';
const SURFACE = '#0D1220';

function useWidth() {
  const ref = useRef(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    if (!ref.current) return undefined;
    const el = ref.current;
    const set = () => setWidth(el.getBoundingClientRect().width);
    set();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(set);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, width];
}

export function LegendRow({ items }) {
  return (
    <div className="mb-3 flex flex-wrap gap-x-5 gap-y-2 text-xs text-muted">
      {items.map((it, i) => (
        <span key={it.label} className="inline-flex items-center gap-2">
          <span
            aria-hidden="true"
            className="inline-block h-2.5 w-2.5 rounded-full"
            style={{ background: it.color || SERIES[i] }}
          />
          <span className="text-moonlight/85">{it.label}</span>
        </span>
      ))}
    </div>
  );
}

const niceTicks = (d0, d1, n = 5) => {
  const span = d1 - d0;
  const step0 = span / n;
  const mag = 10 ** Math.floor(Math.log10(step0));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => span / s <= n) || mag * 10;
  const out = [];
  for (let v = Math.ceil(d0 / step) * step; v <= d1 + 1e-9; v += step) out.push(+v.toFixed(10));
  return out;
};

/**
 * Dot-and-interval plot (forest plot). rows: [{ label, sub, values: [{ est, lo, hi,
 * series, shape: 'dot' | 'diamond', pi: [lo, hi] }] }]. Values are drawn on one
 * shared horizontal axis; the estimate and interval are written beside each row.
 */
export function IntervalPlot({
  rows, domain, ticks, refValue, refLabel, digits = 3, scale = 1, unit = '',
  seriesLabels, ariaLabel, tickFormat, showValues = true,
}) {
  const [ref, width] = useWidth();
  const wide = width >= 560;
  const labelW = wide ? Math.min(240, width * 0.34) : 0;
  const valW = wide && showValues ? 168 : 0;
  const x0 = labelW + (wide ? 10 : 18);
  const x1 = Math.max(x0 + 40, width - valW - 16);
  const [d0, d1] = domain;
  const x = (v) => x0 + ((v - d0) / (d1 - d0)) * (x1 - x0);
  const tks = ticks || niceTicks(d0, d1);
  const tf = tickFormat || ((v) => fixed(v * scale, digits > 2 ? 2 : digits));
  const fmt = (v) => fixed(v * scale, digits);
  const valText = (v) => (v.lo == null ? `${fmt(v.est)}${unit}` : `${fmt(v.est)}${unit} (${fmt(v.lo)} to ${fmt(v.hi)})`);

  let y = refLabel ? 22 : 8;
  const laid = rows.map((r) => {
    const top = y;
    const head = wide ? 0 : (showValues && r.values.length === 1 ? 32 : 18);
    const h = head + 8 + r.values.length * 14;
    y += h + (wide ? 4 : 8);
    return { r, top, head, h };
  });
  const axisY = y + 2;
  const height = axisY + 26;

  return (
    <div>
      {seriesLabels && seriesLabels.length > 1 && (
        <LegendRow items={seriesLabels.map((l, i) => ({ label: l, color: SERIES[i] }))} />
      )}
      <div ref={ref} className="w-full">
        {width > 0 && (
          <svg width={width} height={height} role="img" aria-label={ariaLabel} className="block">
            {tks.map((t) => (
              <g key={t}>
                <line x1={x(t)} x2={x(t)} y1={refLabel ? 18 : 4} y2={axisY} stroke={GRID} />
                <text x={x(t)} y={axisY + 16} fill={MUTED} fontSize="11" textAnchor="middle">{tf(t)}</text>
              </g>
            ))}
            {refValue != null && (
              <g>
                <line x1={x(refValue)} x2={x(refValue)} y1={14} y2={axisY} stroke={MUTED} strokeDasharray="4 4" />
                {refLabel && (
                  <text x={x(refValue)} y={11} fill={MUTED} fontSize="11" textAnchor={x(refValue) > width - 120 ? 'end' : x(refValue) < 60 ? 'start' : 'middle'}>
                    {refLabel}
                  </text>
                )}
              </g>
            )}
            {laid.map(({ r, top, head }) => (
              <g key={r.label}>
                {wide ? (
                  <text x={labelW} y={top + 8 + 7 * r.values.length + 4} fill={INK} fontSize="12.5" textAnchor="end">
                    {r.label}
                    {r.sub && <tspan fill={MUTED} fontSize="11">{`  ${r.sub}`}</tspan>}
                  </text>
                ) : (
                  <text x={0} y={top + 12} fill={INK} fontSize="12.5">
                    {r.label}
                    {r.sub && <tspan fill={MUTED} fontSize="11">{`  ${r.sub}`}</tspan>}
                  </text>
                )}
                {r.values.map((v, j) => {
                  const cy = top + head + 8 + j * 14 + 4;
                  const c = SERIES[v.series || 0];
                  const tip = `${r.label}${seriesLabels ? `, ${seriesLabels[v.series || 0]}` : ''}: ${
                    v.lo == null ? `${fmt(v.est)}${unit}` : `${fmt(v.est)}${unit} (95% CI ${fmt(v.lo)} to ${fmt(v.hi)})`
                  }${v.pi ? `; 95% prediction interval ${fmt(v.pi[0])} to ${fmt(v.pi[1])}` : ''}`;
                  return (
                    <g key={j}>
                      <title>{tip}</title>
                      <rect x={x0} y={cy - 7} width={x1 - x0} height={14} fill="transparent" />
                      {v.pi && (
                        <line x1={x(v.pi[0])} x2={x(v.pi[1])} y1={cy} y2={cy} stroke={c} strokeWidth="1.5" strokeDasharray="2 3" />
                      )}
                      {v.lo != null && <line x1={x(v.lo)} x2={x(v.hi)} y1={cy} y2={cy} stroke={c} strokeWidth="2" strokeLinecap="round" />}
                      {v.shape === 'diamond' ? (
                        <polygon
                          points={`${x(v.est)},${cy - 6} ${x(v.est) + 6},${cy} ${x(v.est)},${cy + 6} ${x(v.est) - 6},${cy}`}
                          fill={c} stroke={SURFACE} strokeWidth="2"
                        />
                      ) : (
                        <circle cx={x(v.est)} cy={cy} r="5" fill={c} stroke={SURFACE} strokeWidth="2" />
                      )}
                      {showValues && wide && r.values.length === 1 && (
                        <text x={width - 2} y={cy + 4} fill={MUTED} fontSize="11.5" textAnchor="end" className="tabular-nums">
                          {valText(v)}
                        </text>
                      )}
                      {showValues && !wide && r.values.length === 1 && (
                        <text x={0} y={top + 27} fill={MUTED} fontSize="11.5" className="tabular-nums">
                          {valText(v)}
                        </text>
                      )}
                    </g>
                  );
                })}
              </g>
            ))}
            <line x1={x0} x2={x1} y1={axisY} y2={axisY} stroke={GRID} />
          </svg>
        )}
      </div>
    </div>
  );
}

/**
 * Horizontal bars with the value written at the end. rows: [{ label, value, display, sub, tag }].
 */
export function BarList({ rows, max, color = SERIES[0], ariaLabel, labelWidth = '15rem' }) {
  const m = max || Math.max(...rows.map((r) => r.value));
  return (
    <ul aria-label={ariaLabel} className="space-y-2.5" style={{ '--lw': labelWidth }}>
      {rows.map((r) => (
        <li key={r.key || r.label} className="grid gap-1 sm:grid-cols-[minmax(0,var(--lw))_minmax(0,1fr)] sm:items-center sm:gap-4">
          <div className="text-sm leading-5 text-moonlight sm:text-right">
            {r.label}
            {r.tag && <span className="ml-2 rounded-full border border-saffron/40 px-2 py-0.5 text-[0.68rem] uppercase tracking-[0.12em] text-saffron">{r.tag}</span>}
            {r.sub && <div className="text-xs text-muted">{r.sub}</div>}
          </div>
          <div className="flex items-center gap-3" title={`${r.label}: ${r.display ?? r.value}`}>
            <div className="h-2.5 flex-1 rounded-r-full bg-white/[0.05]">
              <div className="h-2.5 rounded-r-[4px]" style={{ width: `${Math.max(0.5, (r.value / m) * 100)}%`, background: r.color || color }} />
            </div>
            <span className="w-24 shrink-0 text-right text-xs tabular-nums text-muted">{r.display ?? r.value}</span>
          </div>
        </li>
      ))}
    </ul>
  );
}

/**
 * Scatter of points with vertical intervals on two numeric axes, optionally joined
 * by a line and with an identity diagonal (calibration).
 */
export function XYPlot({
  points, xDomain, yDomain, xTicks, yTicks, xFormat, yFormat, xLabel, yLabel,
  diagonal = false, join = false, ariaLabel, tip, aspect = 0.62, color = SERIES[0],
}) {
  const [ref, width] = useWidth();
  const height = Math.max(220, Math.min(380, width * aspect));
  const L = 52; const R = 14; const T = 12; const B = 44;
  const x = (v) => L + ((v - xDomain[0]) / (xDomain[1] - xDomain[0])) * (width - L - R);
  const y = (v) => T + (1 - (v - yDomain[0]) / (yDomain[1] - yDomain[0])) * (height - T - B);
  const xt = xTicks || niceTicks(...xDomain);
  const yt = yTicks || niceTicks(...yDomain);
  return (
    <div ref={ref} className="w-full">
      {width > 0 && (
        <svg width={width} height={height} role="img" aria-label={ariaLabel} className="block">
          {yt.map((t) => (
            <g key={`y${t}`}>
              <line x1={L} x2={width - R} y1={y(t)} y2={y(t)} stroke={GRID} />
              <text x={L - 8} y={y(t) + 4} fill={MUTED} fontSize="11" textAnchor="end">{yFormat(t)}</text>
            </g>
          ))}
          {xt.map((t) => (
            <text key={`x${t}`} x={x(t)} y={height - B + 18} fill={MUTED} fontSize="11" textAnchor="middle">{xFormat(t)}</text>
          ))}
          <text x={(L + width - R) / 2} y={height - 6} fill={MUTED} fontSize="11.5" textAnchor="middle">{xLabel}</text>
          <text x={12} y={(T + height - B) / 2} fill={MUTED} fontSize="11.5" textAnchor="middle" transform={`rotate(-90 12 ${(T + height - B) / 2})`}>{yLabel}</text>
          {diagonal && (
            <line
              x1={x(Math.max(xDomain[0], yDomain[0]))} y1={y(Math.max(xDomain[0], yDomain[0]))}
              x2={x(Math.min(xDomain[1], yDomain[1]))} y2={y(Math.min(xDomain[1], yDomain[1]))}
              stroke={MUTED} strokeDasharray="4 4"
            />
          )}
          {join && (
            <polyline
              points={points.map((p) => `${x(p.x)},${y(p.y)}`).join(' ')}
              fill="none" stroke={color} strokeWidth="2" strokeOpacity="0.7"
            />
          )}
          {points.map((p, i) => (
            <g key={i}>
              <title>{tip ? tip(p) : `${xFormat(p.x)}, ${yFormat(p.y)}`}</title>
              <circle cx={x(p.x)} cy={y(p.y)} r="12" fill="transparent" />
              {p.lo != null && <line x1={x(p.x)} x2={x(p.x)} y1={y(p.lo)} y2={y(p.hi)} stroke={color} strokeWidth="2" strokeLinecap="round" />}
              {p.highlight ? (
                <polygon points={`${x(p.x)},${y(p.y) - 7} ${x(p.x) + 7},${y(p.y)} ${x(p.x)},${y(p.y) + 7} ${x(p.x) - 7},${y(p.y)}`} fill={SERIES[1]} stroke={SURFACE} strokeWidth="2" />
              ) : (
                <circle cx={x(p.x)} cy={y(p.y)} r="5" fill={color} stroke={SURFACE} strokeWidth="2" />
              )}
            </g>
          ))}
        </svg>
      )}
    </div>
  );
}

/**
 * Multi-series line chart (Recharts) with a crosshair tooltip.
 * series: [{ key, label }]; colours follow SERIES order.
 */
export function Lines({
  data, xKey, series, xScale = 'linear', xDomain, yDomain, xTicks, xFormat, yFormat,
  xLabel, yLabel, refX, refXLabel, height = 320, ariaLabel,
}) {
  return (
    <div role="img" aria-label={ariaLabel} style={{ width: '100%', height }}>
      <ResponsiveContainer>
        <LineChart data={data} margin={{ top: 16, right: 18, bottom: 28, left: 8 }}>
          <CartesianGrid stroke={GRID} vertical={false} />
          <XAxis
            dataKey={xKey} type="number" scale={xScale} domain={xDomain} ticks={xTicks}
            tickFormatter={xFormat} stroke={MUTED} tick={{ fontSize: 11, fill: MUTED }} allowDataOverflow
            label={{ value: xLabel, position: 'insideBottom', offset: -16, fill: MUTED, fontSize: 11.5 }}
          />
          <YAxis
            domain={yDomain} allowDataOverflow tickFormatter={yFormat} stroke={MUTED} tick={{ fontSize: 11, fill: MUTED }} width={52}
            label={{ value: yLabel, angle: -90, position: 'insideLeft', fill: MUTED, fontSize: 11.5, dx: 4 }}
          />
          <Tooltip
            contentStyle={{ background: SURFACE, border: '1px solid #1A2340', borderRadius: 12, color: INK, fontSize: 12 }}
            labelFormatter={(v) => `${xLabel}: ${xFormat ? xFormat(v) : v}`}
            formatter={(v, name) => [yFormat ? yFormat(v) : v, name]}
          />
          <Legend wrapperStyle={{ fontSize: 12, color: INK, paddingTop: 14 }} verticalAlign="top" height={36} />
          {refX != null && (
            <ReferenceLine x={refX} stroke={MUTED} strokeDasharray="4 4" label={{ value: refXLabel, fill: MUTED, fontSize: 11, position: 'insideTopRight' }} />
          )}
          {series.map((s, i) => (
            <Line
              key={s.key} type="monotone" dataKey={s.key} name={s.label} stroke={s.color || SERIES[i]}
              strokeWidth={2} dot={false} activeDot={{ r: 4 }} isAnimationActive={false}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

/**
 * One-way sensitivity (tornado): for each input, a bar from the ratio at its low
 * value to the ratio at its high value, around the base case.
 */
export function Tornado({ base, rows, threshold, format, ariaLabel }) {
  const [ref, width] = useWidth();
  const wide = width >= 560;
  const labelW = wide ? 190 : 0;
  const all = rows.flatMap((r) => [r.icer_low, r.icer_high]).concat([base, threshold || base]);
  const d0 = 0;
  const d1 = Math.max(...all) * 1.04;
  const x0 = labelW + 10;
  const x1 = width - 14;
  const x = (v) => x0 + ((v - d0) / (d1 - d0)) * (x1 - x0);
  const rowH = wide ? 30 : 44;
  const top = 26;
  const height = top + rows.length * rowH + 30;
  const ticks = niceTicks(d0, d1, wide ? 6 : 3);
  return (
    <div>
      <LegendRow items={[{ label: 'Input at the low end of its range', color: SERIES[0] }, { label: 'Input at the high end', color: SERIES[1] }]} />
      <div ref={ref} className="w-full">
        {width > 0 && (
          <svg width={width} height={height} role="img" aria-label={ariaLabel} className="block">
            {ticks.map((t) => (
              <g key={t}>
                <line x1={x(t)} x2={x(t)} y1={top - 6} y2={height - 26} stroke={GRID} />
                <text x={x(t)} y={height - 10} fill={MUTED} fontSize="11" textAnchor="middle">{format(t)}</text>
              </g>
            ))}
            <line x1={x(base)} x2={x(base)} y1={top - 10} y2={height - 26} stroke={INK} strokeWidth="1.5" />
            <text x={x(base)} y={top - 14} fill={INK} fontSize="11" textAnchor="middle">Base case</text>
            {threshold != null && (
              <g>
                <line x1={x(threshold)} x2={x(threshold)} y1={top - 10} y2={height - 26} stroke={MUTED} strokeDasharray="4 4" />
                <text x={x(threshold) + 4} y={top - 14} fill={MUTED} fontSize="11" textAnchor="start">Threshold</text>
              </g>
            )}
            {rows.map((r, i) => {
              const cy = top + i * rowH + (wide ? rowH / 2 : rowH - 14);
              return (
                <g key={r.parameter}>
                  <title>{`${r.parameter}: ${format(r.icer_low)} at ${r.low}, ${format(r.icer_high)} at ${r.high}`}</title>
                  {wide ? (
                    <text x={labelW} y={cy + 4} fill={INK} fontSize="12.5" textAnchor="end">{r.parameter}</text>
                  ) : (
                    <text x={0} y={cy - 12} fill={INK} fontSize="12.5">{r.parameter}</text>
                  )}
                  {[['icer_low', SERIES[0]], ['icer_high', SERIES[1]]].map(([k, c]) => (
                    <rect
                      key={k}
                      x={Math.min(x(base), x(r[k]))} y={cy - 6}
                      width={Math.max(1, Math.abs(x(r[k]) - x(base)))} height={12} rx="3"
                      fill={c} stroke={SURFACE} strokeWidth="1"
                    />
                  ))}
                </g>
              );
            })}
          </svg>
        )}
      </div>
    </div>
  );
}
