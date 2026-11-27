import { Card, DataTable, Note, Section, Source, Stat, WithData } from '../components/ui.jsx';
import { Lines, Tornado } from '../components/charts.jsx';
import { fixed, naira, pct, thousands } from '../lib/format.js';

export default function EconomicsTab() {
  return <WithData names={['economics']}>{({ economics: e }) => <Body e={e} />}</WithData>;
}

const ORDER = ['S0', 'S1', 'S2', 'S3', 'S6', 'S7'];
const LABEL = { S0: 'S0 Current practice', S1: 'S1 SMS for all', S2: 'S2 CHW for all', S3: 'S3 Risk-targeted', S6: 'S6 Recall', S7: 'S7 Incentives' };
const short = (v) => (v >= 1e6 ? `${fixed(v / 1e6, v >= 1e7 ? 0 : 1)}m` : v >= 1e3 ? `${fixed(v / 1e3, 0)}k` : `${v}`);

function Body({ e }) {
  const t7 = Object.fromEntries(e.table7.map((r) => [r.id, r]));
  const s1 = t7.S1; const s3 = t7.S3;
  const be1 = e.break_even.find((b) => b.id === 'S1');
  const ceac = e.ceac.filter((r) => r.wtp >= 1000);
  const evpi1 = e.evpi[0];
  return (
    <div className="space-y-14">
      <Note tone="key" label="Headline">
        No strategy was cost-effective at the Nigerian threshold of {thousands(e.threshold, 2)} naira per disability-adjusted life-year (DALY), with
        health gain valued at {fixed(e.daly.base, 3)} DALYs averted per prevented dropout, the value most favourable to the interventions.
      </Note>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Stat label="Threshold, naira per DALY" value={thousands(e.threshold, 2)} sub="share of GDP per capita estimated by Ochalek et al." />
        <Stat tone="key" label="S1 SMS for all, naira per DALY" value={naira(s1.icer)} sub={`${naira(s1.icer_low)} with ${fixed(e.daly.low, 3)} DALYs`} />
        <Stat tone="key" label="S3 risk-targeted, naira per DALY" value={naira(s3.icer)} sub={`${naira(s3.icer_low)} with ${fixed(e.daly.low, 3)} DALYs`} />
        <Stat label="Break-even for S1" value={fixed(be1.daly_per_prevented_dropout, 4)} sub={`DALYs per prevented dropout, about ${fixed(be1.times_base, 1)} times the base-case value`} />
      </div>

      <Section eyebrow="Table 7" title="Cost-effectiveness against current practice, for 3,194 children">
        <DataTable
          caption={`Base case ${fixed(e.daly.base, 3)} DALYs averted per prevented dropout. ICER: additional naira per DALY averted, against current practice; the next column uses the lower disease-specific value of ${fixed(e.daly.low, 3)}. Frontier status indicates whether a strategy is potentially efficient when all are compared; strict dominance means another strategy costs less and provides more benefit.`}
          columns={[
            { key: 'label', label: 'Scenario' },
            { key: 'c', label: 'Additional cost, naira', align: 'right', render: (r) => naira(r.inc_cost) },
            { key: 'd', label: 'Additional DALYs averted', align: 'right', render: (r) => fixed(r.inc_dalys, 2) },
            { key: 'i', label: 'ICER, naira per DALY', align: 'right', render: (r) => naira(r.icer, 2) },
            { key: 'l', label: `ICER at ${fixed(e.daly.low, 3)}`, align: 'right', render: (r) => naira(r.icer_low, 2) },
            { key: 'a', label: `At ${thousands(e.threshold, 2)}`, render: (r) => (r.cost_effective ? 'cost-effective' : 'not cost-effective') },
            { key: 'f', label: 'Frontier status', render: (r) => r.frontier },
          ]}
          rows={e.table7}
        />
        <p className="mt-4 max-w-3xl text-sm leading-6 text-muted">
          Ratios between adjacent strategies on the frontier are larger: S1 against S0 {naira(s1.icer_vs_previous_on_frontier)}; S3 against S1 {naira(s3.icer_vs_previous_on_frontier)};
          S2 against S3 {naira(t7.S2.icer_vs_previous_on_frontier)}; S6 against S2 {naira(t7.S6.icer_vs_previous_on_frontier)} naira per DALY. With the earlier value of {e.daly.earlier} DALYs per
          prevented dropout, which had no empirical source, S1 would have cost {naira(s1.icer_earlier)} naira per DALY and appeared cost-effective. The order of strategies
          and their frontier status do not depend on the value used.
        </p>
      </Section>

      <Section eyebrow="Break-even" title="Health gain each strategy would need to meet the threshold">
        <DataTable
          columns={[
            { key: 'label', label: 'Scenario' },
            { key: 'b', label: 'DALYs per prevented dropout', align: 'right', render: (r) => fixed(r.daly_per_prevented_dropout, 4) },
            { key: 't', label: 'Times the base-case value', align: 'right', render: (r) => fixed(r.times_base, 2) },
          ]}
          rows={e.break_even}
        />
        <Source>revision analysis of co-author comment 2 (Supplementary S8.2.1).</Source>
      </Section>

      <Section
        eyebrow="Probabilistic analysis"
        title="Probability that each strategy offers the greatest net benefit"
        intro={`Across 10,000 draws of effects, costs and simulation results, with the health gain fixed at the base case, current practice offered the greatest net benefit at the primary threshold in ${pct(e.p_best_primary.S0, 1)} of draws and SMS for all in ${pct(e.p_best_primary.S1, 1)}.`}
      >
        <Card>
          <Lines
            ariaLabel="Cost-effectiveness acceptability curves"
            data={ceac} xKey="wtp" xScale="log" xDomain={[1000, 20000000]} yDomain={[0, 1]}
            xTicks={[1000, 10000, 100000, 1000000, 10000000]} xFormat={short} yFormat={(v) => pct(v, 0)}
            series={ORDER.map((k) => ({ key: k, label: LABEL[k] }))}
            xLabel="Willingness to pay, naira per DALY (log scale)" yLabel="Probability" refX={e.threshold} refXLabel="Threshold" height={340}
          />
          <Source>base case, without S4 (manuscript Figure 7B).</Source>
        </Card>
        <div className="mt-6">
          <DataTable
            columns={[
              { key: 'name', label: 'Threshold' },
              { key: 'wtp', label: 'Naira per DALY', align: 'right', render: (r) => thousands(r.wtp, 2) },
              ...ORDER.map((k) => ({ key: k, label: k, align: 'right', render: (r) => fixed(r[k], 3) })),
            ]}
            rows={e.p_best_at_thresholds}
          />
        </div>
        <p className="mt-4 max-w-3xl text-sm leading-6 text-muted">
          Expected value of perfect information at the primary threshold: {fixed(evpi1.per_recipient, 2)} naira per DTP1 recipient
          ({naira(evpi1.population)} naira for one annual national cohort), against {fixed(e.evpi_earlier_primary, 2)} under the earlier value of {e.daly.earlier}.
          With current practice almost certainly optimal, further research on these inputs has little expected value at this threshold.
        </p>
      </Section>

      <Section eyebrow="One-way sensitivity" title="Risk-targeted outreach: which input matters most">
        <Card>
          <Tornado
            ariaLabel="One-way sensitivity of the S3 cost per DALY averted"
            base={e.tornado_s3.base} threshold={e.threshold} rows={e.tornado_s3.rows} format={(v) => short(Math.round(v))}
          />
          <Source>
            base-case ratio {naira(e.tornado_s3.base)} naira per DALY (manuscript Figure 9). Inputs that S3 does not use are omitted. The assumed health gain per
            prevented dropout affects the result much more than any other input.
          </Source>
        </Card>
      </Section>

      <Note tone="info" label="Inputs">
        Costs are those incurred by the health system. No unit cost had a documented source or price year, intervention effects are assumptions
        (see the Simulation tab, Table 8), and the health gain per prevented dropout rests on global rather than Nigerian disease burden
        (0.005 to 0.029 DALYs). The economic and inequality results show how conclusions depend on assumptions; they cannot identify which
        strategy offers value for money.
      </Note>
    </div>
  );
}
