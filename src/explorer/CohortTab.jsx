import { Card, DataTable, Note, Section, Source, Stat, WithData } from '../components/ui.jsx';
import { IntervalPlot } from '../components/charts.jsx';
import { fixed, pctOf, thousands } from '../lib/format.js';

const pText = (p) => (p < 0.001 ? '<0.001' : fixed(p, 3));

export default function CohortTab() {
  return <WithData names={['cohort']}>{({ cohort: c }) => <Body c={c} />}</WithData>;
}

function Body({ c }) {
  const t1 = c.table1.flatMap((ch) =>
    ch.rows.map((r, i) => ({ ch: i === 0 ? ch.characteristic : '', level: r.level, n: r.n, pct: r.pct, p: i === 0 ? pText(ch.p) : '' }))
  );
  t1.push({ ch: 'Maternal age, years', level: 'Weighted mean (SE)', n: c.n, pct: null, p: pText(c.maternal_age.p), mean: c.maternal_age });

  return (
    <div className="space-y-14">
      <div className="grid gap-4 md:grid-cols-3">
        <Stat label="DTP1 recipients aged 12 to 23 months" value={thousands(c.n)} sub={`from ${thousands(c.split.clusters)} communities (survey clusters)`} />
        <Stat label="Did not receive DTP3" value={thousands(c.events)} sub={`${pctOf(c.dropout_unweighted_pct)} unweighted`} />
        <Stat label="Weighted dropout" value={pctOf(c.dropout_weighted_pct.est)} sub={`95% CI ${fixed(c.dropout_weighted_pct.lo, 1)} to ${fixed(c.dropout_weighted_pct.hi, 1)}`} />
      </div>

      <Section eyebrow="Participant flow" title="From survey records to the analytic sample">
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <ol className="space-y-3 text-sm">
              {c.flow.map((f) => (
                <li key={f.step} className="flex items-baseline justify-between gap-4 border-b border-white/6 pb-2">
                  <span className="text-moonlight/85">{f.step}</span>
                  <span className="font-serif text-xl tabular-nums">{thousands(f.n)}</span>
                </li>
              ))}
              <li className="text-muted">Dropout was failure to receive DTP3 among DTP1 recipients. No child had missing or unknown DTP3 status.</li>
            </ol>
          </Card>
          <Card title="Development and test samples">
            <p className="text-sm leading-6 text-moonlight/80">
              Communities were allocated to model development or independent testing, 80:20 within each geopolitical zone.
              No community contributed children to both samples.
            </p>
            <dl className="mt-4 grid grid-cols-2 gap-4 text-sm">
              <div><dt className="text-muted">Development</dt><dd className="font-serif text-2xl tabular-nums">{thousands(c.split.train)}</dd><dd className="text-muted">{thousands(c.split.train_events)} dropouts; {thousands(c.split.train_clusters)} communities</dd></div>
              <div><dt className="text-muted">Test</dt><dd className="font-serif text-2xl tabular-nums">{thousands(c.split.test)}</dd><dd className="text-muted">{thousands(c.split.test_events)} dropouts; {thousands(c.split.test_clusters)} communities</dd></div>
            </dl>
          </Card>
        </div>
        <Source>manuscript Figure 1 and Methods.</Source>
      </Section>

      <Section eyebrow="Geography" title="Weighted dropout by geopolitical zone">
        <IntervalPlot
          ariaLabel="Weighted dropout by geopolitical zone"
          rows={c.zones.map((z) => ({ label: z.zone, sub: `${thousands(z.events)} of ${thousands(z.n)}`, values: [z.dropout_pct] }))}
          domain={[0, 30]} digits={1} unit="%" refValue={c.dropout_weighted_pct.est} refLabel={`National ${pctOf(c.dropout_weighted_pct.est)}`}
          tickFormat={(v) => `${v}%`}
        />
        <Source>survey-weighted estimates accounting for clusters, strata and sampling weights.</Source>
      </Section>

      <Section eyebrow="Table 1" title="Characteristics of the study sample">
        <DataTable
          caption="n is unweighted; percentages are weighted for the survey design. p-values are from survey-adjusted Rao-Scott chi-squared tests (categories) or t-tests (maternal age) and apply to the whole characteristic."
          columns={[
            { key: 'ch', label: 'Characteristic' },
            { key: 'level', label: 'Level' },
            { key: 'n', label: 'n (unweighted)', align: 'right', render: (r) => thousands(r.n) },
            { key: 'pct', label: 'Weighted %', align: 'right', render: (r) => (r.mean ? `${fixed(r.mean.mean, 1)} (${fixed(r.mean.se, 2)})` : fixed(r.pct, 1)) },
            { key: 'p', label: 'p-value', align: 'right' },
          ]}
          rows={t1}
        />
        <div className="mt-4">
          <Note tone="info" label="Note">
            The vaccination card is possession of a home-based vaccination record, recorded at interview, after DTP1.
            Codes 2 to 8 are other survey responses grouped together.
          </Note>
        </div>
      </Section>
    </div>
  );
}
