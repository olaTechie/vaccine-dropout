import { Card, DataTable, Note, Section, SimTag, Source, WithData } from '../components/ui.jsx';
import { IntervalPlot } from '../components/charts.jsx';
import { fixed } from '../lib/format.js';

export default function EquityTab() {
  return <WithData names={['equity']}>{({ equity: q }) => <Body q={q} />}</WithData>;
}

function Body({ q }) {
  const s0 = q.rows.find((r) => r.id === 'S0');
  const active = q.rows.filter((r) => r.id !== 'S0');
  const red = active.map((r) => r.reduction.est);
  const lo = active.find((r) => r.reduction.est === Math.min(...red));
  const hi = active.find((r) => r.reduction.est === Math.max(...red));
  const c4 = (c) => `${fixed(c.est, 4)} (${fixed(c.lo, 4)} to ${fixed(c.hi, 4)})`;
  return (
    <div className="space-y-14">
      <Note>
        Inequality is measured on simulated DTP3 coverage across five household wealth groups, under the same uncertain intervention assumptions as
        the simulation. These results describe what happened in the simulation; effects on inequality need to be reassessed with credible
        intervention and cost data.
      </Note>

      <Section
        eyebrow="Current practice"
        title={<>Simulated coverage was modestly tilted towards wealthier households<SimTag /></>}
        intro={`Under simulated current practice, the Erreygers index was ${c4(s0.erreygers).replace('(', '(95% CI ')}, where 0 means no wealth-related inequality. All active scenarios reduced the index compared with current practice in the same resampled data, from ${fixed(lo.reduction.est, 4)} (${lo.label.split(':')[0]}) to ${fixed(hi.reduction.est, 4)} (${hi.label.split(':')[0]}). These changes were small.`}
      >
        <Card title="Reduction in the Erreygers index from S0 (manuscript Figure 10, vertical axis)">
          <IntervalPlot
            ariaLabel="Reduction in the Erreygers index from current practice, by scenario"
            rows={active.map((r) => ({ label: r.label, values: [r.reduction] }))}
            domain={[0, 0.04]} digits={4} refValue={0} ticks={[0, 0.01, 0.02, 0.03, 0.04]}
          />
          <Source>paired resamples of communities (Supplementary S8.9 and S8.10).</Source>
        </Card>
      </Section>

      <Section eyebrow="Table 9" title="Simulated coverage and inequality across household wealth groups">
        <DataTable
          caption="Positive concentration and Erreygers values indicate coverage concentrated among wealthier households; the Erreygers index is the primary measure. Atkinson indices give an alternative measure, with more weight on inequality at 1.5. Net health change uses the base case of 0.029 DALYs averted per prevented dropout, with 95% intervals from 10,000 probabilistic draws; the inequality indices do not depend on this value."
          columns={[
            { key: 'label', label: 'Scenario' },
            { key: 'e', label: 'Erreygers index (95% CI)', align: 'right', render: (r) => c4(r.erreygers) },
            { key: 'c', label: 'Concentration index', align: 'right', render: (r) => fixed(r.concentration, 4) },
            { key: 'a5', label: 'Atkinson (0.5)', align: 'right', render: (r) => fixed(r.atkinson_05, 6) },
            { key: 'a15', label: 'Atkinson (1.5)', align: 'right', render: (r) => fixed(r.atkinson_15, 6) },
            { key: 'r', label: 'Reduction in Erreygers from S0 (95% CI)', align: 'right', render: (r) => (r.reduction ? c4(r.reduction) : 'reference') },
            { key: 'n', label: 'Net health change, DALYs (95% CI)', align: 'right', render: (r) => (r.net_health ? `${fixed(r.net_health.est, 2)} (${fixed(r.net_health.lo, 2)} to ${fixed(r.net_health.hi, 2)})` : '0') },
          ]}
          rows={q.rows}
        />
      </Section>
    </div>
  );
}
