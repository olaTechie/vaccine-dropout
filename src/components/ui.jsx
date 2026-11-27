import { useData } from '../lib/useData.js';

export function Section({ id, eyebrow, title, intro, children, className = '' }) {
  return (
    <section id={id} className={`scroll-mt-28 ${className}`}>
      {eyebrow && <div className="text-xs uppercase tracking-[0.22em] text-saffron">{eyebrow}</div>}
      {title && <h2 className="mt-2 font-serif text-3xl md:text-4xl leading-tight text-moonlight">{title}</h2>}
      {intro && <p className="mt-4 max-w-3xl text-base leading-7 text-moonlight/80">{intro}</p>}
      <div className="mt-6">{children}</div>
    </section>
  );
}

export function Card({ title, children, className = '' }) {
  return (
    <div className={`rounded-3xl border border-white/10 bg-white/[0.045] p-5 md:p-6 ${className}`}>
      {title && <h3 className="mb-4 font-serif text-xl text-moonlight">{title}</h3>}
      {children}
    </div>
  );
}

// A caveat or limitation, shown beside the result it qualifies.
export function Note({ children, label = 'Read with care', tone = 'caveat' }) {
  const tones = {
    caveat: 'border-saffron/35 bg-saffron/[0.07]',
    key: 'border-terracotta/45 bg-terracotta/[0.09]',
    info: 'border-white/12 bg-white/[0.04]',
  };
  return (
    <div className={`rounded-2xl border p-4 text-sm leading-6 text-moonlight/85 ${tones[tone]}`}>
      <span className="mr-2 text-xs font-semibold uppercase tracking-[0.16em] text-saffron">{label}</span>
      {children}
    </div>
  );
}

export function Source({ children }) {
  return <p className="mt-3 text-xs leading-5 text-muted">Source: {children}</p>;
}

export function Stat({ label, value, sub, tone = 'default' }) {
  const tones = {
    default: 'border-white/10 bg-white/[0.05]',
    simulated: 'border-iris/35 bg-iris/[0.07]',
    key: 'border-terracotta/45 bg-terracotta/[0.08]',
  };
  return (
    <div className={`rounded-2xl border p-5 ${tones[tone]}`}>
      <div className="text-xs uppercase tracking-[0.16em] text-muted">{label}</div>
      <div className="mt-2 font-serif text-3xl md:text-4xl tabular-nums text-moonlight">{value}</div>
      {sub && <div className="mt-2 text-sm leading-6 text-muted">{sub}</div>}
    </div>
  );
}

export function SimTag() {
  return (
    <span className="ml-2 inline-flex items-center rounded-full border border-iris/40 bg-iris/10 px-2 py-0.5 align-middle text-[0.68rem] uppercase tracking-[0.14em] text-moonlight/85">
      Simulated
    </span>
  );
}

// columns: [{ key, label, align, render(row) }]
export function DataTable({ columns, rows, caption, rowKey = (r, i) => i, highlight }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-white/10">
      <table className="w-full min-w-[36rem] text-sm">
        {caption && <caption className="px-4 pt-3 pb-2 text-left text-xs leading-5 text-muted">{caption}</caption>}
        <thead className="bg-dusk/70 text-moonlight">
          <tr>
            {columns.map((c) => (
              <th key={c.key} scope="col" className={`px-4 py-3 font-medium ${c.align === 'right' ? 'text-right' : 'text-left'}`}>
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr
              key={rowKey(r, i)}
              className={`border-t border-white/6 ${highlight && highlight(r) ? 'bg-saffron/[0.07]' : ''}`}
            >
              {columns.map((c) => (
                <td key={c.key} className={`px-4 py-2.5 align-top ${c.align === 'right' ? 'text-right tabular-nums' : ''}`}>
                  {c.render ? c.render(r) : r[c.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// Loads the named data files and renders children(data) once they arrive.
export function WithData({ names, children }) {
  const { data, error } = useData(...names);
  if (error) {
    return (
      <div role="alert" className="rounded-2xl border border-terracotta/50 bg-terracotta/10 p-4 text-sm">
        The data for this page could not be loaded. Please reload the page.
      </div>
    );
  }
  if (!data) {
    return (
      <div role="status" aria-live="polite" className="rounded-2xl border border-white/10 bg-white/5 p-4 text-sm text-muted">
        Loading results...
      </div>
    );
  }
  return children(data);
}
