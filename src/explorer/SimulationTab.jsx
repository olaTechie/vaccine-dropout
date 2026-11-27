import { Card, DataTable, Note, Section, SimTag, Source, WithData } from '../components/ui.jsx';
import { BarList, IntervalPlot, SERIES, XYPlot } from '../components/charts.jsx';
import { fixed, naira, pct, thousands } from '../lib/format.js';

export default function SimulationTab() {
  return <WithData names={['simulation']}>{({ simulation: s }) => <Body s={s} />}</WithData>;
}

const ZONE_ORDER = ['North Central', 'North East', 'North West', 'South East', 'South South', 'South West'];

function Body({ s }) {
  const nat = s.calibration.find((c) => c.level === 'National');
  const over = s.calibration.filter((c) => c.level !== 'National' && c.abs_error > s.tolerance).length;
  const outside = s.calibration.filter((c) => c.level !== 'National' && !c.within_ci).map((c) => c.level);
  const st = s.states.rows;
  const stMax = Math.max(...st.map((r) => r.per_1000));
  const range = [Math.min(...st.map((r) => r.n)), Math.max(...st.map((r) => r.n))];

  return (
    <div className="space-y-14">
      <Note tone="key" label="Exploratory">
        The risk model was linked to a simulation of individual children through two vaccination steps (microsimulation). At each step an
        assumed intervention effect reduced dropout probability by a set proportion, and intervention costs were added. Results are averages
        over 1,000 resampled sets of communities, each generating 10,000 simulated children. The effects and costs are assumptions with weak
        support (Table 7 below), so these are not observed programme effects and do not support a policy recommendation. Scenario S4
        (an offline reinforcement-learning assignment) and S5 (an allocation that could not be evaluated) are reported in Supplementary S6 and S7.
      </Note>

      <Section
        eyebrow="Agreement with observed coverage"
        title="The simulation missed its own one-point tolerance"
        intro={`Simulated current completion was ${pct(nat.simulated)} against ${pct(nat.observed.est)} observed (95% CI ${fixed(nat.observed.lo * 100, 1)} to ${fixed(nat.observed.hi * 100, 1)}): a difference of ${fixed(nat.abs_error * 100, 1)} percentage points, inside the survey's uncertainty but outside the tolerance of ${fixed(s.tolerance * 100, 0)} point set in advance. ${over} of 6 zones also exceeded the tolerance, and ${outside.join(' and ')} fell outside its observed confidence interval.`}
      >
        <DataTable
          columns={[
            { key: 'level', label: 'Level' },
            { key: 'obs', label: 'Observed DTP3 completion (95% CI)', align: 'right', render: (r) => `${pct(r.observed.est)} (${fixed(r.observed.lo * 100, 1)} to ${fixed(r.observed.hi * 100, 1)})` },
            { key: 'sim', label: 'Simulated', align: 'right', render: (r) => pct(r.simulated) },
            { key: 'err', label: 'Absolute error', align: 'right', render: (r) => fixed(r.abs_error, 4) },
            { key: 'tol', label: `Within ${fixed(s.tolerance, 2)}`, align: 'right', render: (r) => (r.abs_error <= s.tolerance ? 'yes' : 'no') },
            { key: 'ci', label: 'Inside observed CI', align: 'right', render: (r) => (r.within_ci ? 'yes' : 'no') },
          ]}
          rows={s.calibration}
        />
        <Source>Supplementary S6.5.</Source>
      </Section>

      <Section eyebrow="Table 6" title={<>Simulated DTP3 completion and cost by strategy<SimTag /></>}>
        <IntervalPlot
          ariaLabel="Simulated DTP3 completion by scenario"
          rows={s.scenarios.map((x) => ({ label: x.label, values: [x.dtp3] }))}
          domain={[0.84, 0.92]} digits={1} scale={100} unit="%" refValue={nat.observed.est} refLabel={`Observed ${pct(nat.observed.est)}`}
          tickFormat={(v) => `${(v * 100).toFixed(0)}%`}
        />
        <div className="mt-6">
          <DataTable
            caption="S0 to S3: current practice, SMS reminders for all, community health worker (CHW) visits for all, and CHW visits for the 30% at highest predicted risk with SMS for the rest. S6 and S7 were reconstructed from scenario definitions."
            columns={[
              { key: 'label', label: 'Scenario' },
              { key: 'dtp3', label: 'DTP3 rate (95% CI)', align: 'right', render: (r) => `${fixed(r.dtp3.est, 4)} (${fixed(r.dtp3.lo, 4)} to ${fixed(r.dtp3.hi, 4)})` },
              { key: 'cost', label: 'Cost per child, naira (95% CI)', align: 'right', render: (r) => (r.cost.est === 0 ? '0' : `${naira(r.cost.est, 2)} (${naira(r.cost.lo, 2)} to ${naira(r.cost.hi, 2)})`) },
              { key: 'add', label: 'Additional children completing per 10,000', align: 'right', render: (r) => thousands(r.additional_per_10000) },
            ]}
            rows={s.scenarios}
          />
        </div>
      </Section>

      <Section
        eyebrow="Targeting a larger share"
        title={<>Simulated completion and cost rise together as more children are targeted<SimTag /></>}
        intro="Community health worker visits for the 10% to 75% of children at highest predicted risk, SMS reminders for the rest. The diamond marks S3 (30%)."
      >
        <div className="grid gap-6 lg:grid-cols-2">
          <Card title="Simulated DTP3 completion">
            <XYPlot
              ariaLabel="Simulated DTP3 completion by share of children targeted"
              points={s.targeting.map((t) => ({ x: t.top_pct, y: t.dtp3.est, lo: t.dtp3.lo, hi: t.dtp3.hi, highlight: t.is_s3 }))}
              xDomain={[0, 80]} yDomain={[0.86, 0.91]} xTicks={[0, 10, 25, 50, 75]} yTicks={[0.86, 0.87, 0.88, 0.89, 0.9, 0.91]}
              xFormat={(v) => `${v}%`} yFormat={(v) => `${(v * 100).toFixed(0)}%`} xLabel="Children targeted for CHW visits" yLabel="DTP3 completion"
              join tip={(p) => `${p.x}% targeted: ${(p.y * 100).toFixed(1)}% (95% CI ${(p.lo * 100).toFixed(1)} to ${(p.hi * 100).toFixed(1)})`}
            />
          </Card>
          <Card title="Cost per child, naira">
            <XYPlot
              ariaLabel="Simulated cost per child by share of children targeted"
              points={s.targeting.map((t) => ({ x: t.top_pct, y: t.cost.est, lo: t.cost.lo, hi: t.cost.hi, highlight: t.is_s3 }))}
              xDomain={[0, 80]} yDomain={[0, 1400]} xTicks={[0, 10, 25, 50, 75]} yTicks={[0, 200, 400, 600, 800, 1000, 1200, 1400]}
              xFormat={(v) => `${v}%`} yFormat={(v) => naira(v)} xLabel="Children targeted for CHW visits" yLabel="Naira per child"
              join color={SERIES[2]} tip={(p) => `${p.x}% targeted: ${naira(p.y)} naira (95% CI ${naira(p.lo)} to ${naira(p.hi)})`}
            />
          </Card>
        </div>
        <p className="mt-4 max-w-3xl text-sm leading-6 text-moonlight/80">
          Ranking children with the 38-predictor implementation model gave slightly higher simulated coverage (by {fixed(s.implementation_model_s3.est, 2)} percentage
          points, 95% CI {fixed(s.implementation_model_s3.lo, 2)} to {fixed(s.implementation_model_s3.hi, 2)}) at the same cost, although that model identified
          fewer actual dropouts. The simulation therefore cannot distinguish between risk models.
        </p>
        <Source>Supplementary S6.7 and S6.8 (manuscript Figure 6).</Source>
      </Section>

      <Section eyebrow="Table 7" title="Assumed intervention effects and unit costs">
        <DataTable
          caption="Effects were applied as proportional reductions in dropout probability. No active intervention had a published estimate in the form used. Text as printed in the manuscript."
          columns={[
            { key: 'action', label: 'Action' },
            { key: 'cost', label: 'Unit cost, naira', align: 'right', render: (r) => naira(r.unit_cost) },
            { key: 'src', label: 'Cost source; price year', render: (r) => `${r.cost_source}; ${r.price_year}` },
            { key: 'eff', label: 'Assumed effect (low to high)', align: 'right', render: (r) => `${fixed(r.effect.est, 2)} (${fixed(r.effect.lo, 2)} to ${fixed(r.effect.hi, 2)})` },
            { key: 'evidence', label: 'Evidence for effect' },
          ]}
          rows={s.assumptions}
        />
      </Section>

      <Section
        eyebrow="States (manuscript Figure 5)"
        title={<>National simulated S3 increase, scaled by each state&apos;s observed dropout<SimTag /></>}
      >
        <Note tone="key" label="Not state simulations">
          These values are the national simulated increase with risk-targeted outreach (S3) scaled by each state&apos;s observed dropout relative to the
          national rate. They are not separate state-level simulations and carry no state-specific uncertainty. Samples range from {range[0]} to {range[1]} children
          per state, so the values are indicative only. The scaling uses a national increase of {fixed(s.states.national_uplift_pp_used, 2)} percentage points,
          as Figure 5 does; Table 6 gives {fixed(s.scenarios.find((x) => x.id === 'S3').additional_per_10000 / 100, 2)}.
        </Note>
        <div className="mt-4">
          <Note tone="info" label="State names">
            The state names here come from the survey&apos;s own state codes. They correct the names in Figure 5 of the submitted manuscript, where
            each state&apos;s value was shown under another state&apos;s name; the figure has been corrected in the revised manuscript.
          </Note>
        </div>
        <div className="mt-8 grid gap-6 xl:grid-cols-2">
          {ZONE_ORDER.map((zone) => (
            <Card key={zone} title={`${zone}: additional simulated completions per 1,000 children`}>
              <BarList
                ariaLabel={`Scaled simulated S3 increase per 1,000 children, ${zone}`}
                rows={st.filter((r) => r.zone === zone).sort((a, b) => b.per_1000 - a.per_1000).map((r) => ({
                  key: r.state, label: r.state, sub: `n ${r.n}`, value: r.per_1000, display: fixed(r.per_1000, 1),
                }))}
                max={stMax}
                labelWidth="8.5rem"
              />
            </Card>
          ))}
        </div>
        <Source>additional simulated DTP3 completions per 1,000 children; n is the number of DTP1 recipients aged 12 to 23 months in the survey sample.</Source>
      </Section>
    </div>
  );
}
