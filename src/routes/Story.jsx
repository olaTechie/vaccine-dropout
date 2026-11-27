import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Note, Section, SimTag, Source, Stat, WithData } from '../components/ui.jsx';
import { IntervalPlot } from '../components/charts.jsx';
import { ciText, fixed, naira, pct, pctOf, thousands } from '../lib/format.js';
import { PAPER } from '../components/layout/Footer.jsx';

export default function Story() {
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 pb-16">
      <WithData names={['headline', 'cohort', 'zones', 'simulation', 'economics', 'fairness']}>
        {(d) => <StoryBody {...d} />}
      </WithData>
    </div>
  );
}

function StoryBody({ headline: h, cohort, zones, simulation, economics, fairness }) {
  const s0 = h.sim_s0; const s2 = h.sim_s2; const s3 = h.sim_s3;
  const gainShare = s3.additional_per_10000 / s2.additional_per_10000;
  const costShare = s3.cost.est / s2.cost.est;
  const higherEd = fairness.groups.find((g) => g.axis === 'Maternal education' && g.group === 'Higher');
  const nat = simulation.calibration.find((c) => c.level === 'National');
  const zFull = zones.full;
  const zLow = [...zFull.zones].sort((a, b) => a.auc.est - b.auc.est)[0];
  const zHigh = [...zFull.zones].sort((a, b) => b.auc.est - a.auc.est)[0];
  const be = economics.break_even[0];

  return (
    <div className="space-y-20">
      <header className="pt-10 md:pt-16">
        <div className="inline-flex items-center rounded-full border border-saffron/30 bg-saffron/10 px-4 py-1 text-xs uppercase tracking-[0.2em] text-saffron">
          DTP1 to DTP3 dropout · NDHS 2024
        </div>
        <h1 className="mt-6 max-w-5xl font-serif text-4xl md:text-6xl leading-[1.05]">{PAPER.title}</h1>
        <p className="mt-6 max-w-3xl text-lg leading-8 text-moonlight/80">
          Many Nigerian children who receive the first dose of diphtheria, tetanus and pertussis vaccine (DTP1)
          do not complete the series. This study used {thousands(h.n)} DTP1 recipients aged 12 to 23 months in the
          2024 Nigeria Demographic and Health Survey to build a model that predicts which children will not
          receive DTP3. It tested the model in communities and zones it had not seen, and explored outreach
          strategies in a simulation.
        </p>
        <p className="mt-4 max-w-3xl text-sm leading-6 text-muted">{PAPER.authors}. {PAPER.status}.</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link to="/explorer" className="inline-flex items-center gap-2 rounded-full bg-saffron px-6 py-3 font-semibold text-abyss hover:bg-saffron/90">
            Explore the results <ArrowRight size={18} aria-hidden="true" />
          </Link>
          <Link to="/explorer?tab=methods" className="inline-flex items-center gap-2 rounded-full border border-white/15 px-6 py-3 hover:bg-white/5">
            Methods and data
          </Link>
        </div>
        <div className="mt-8 max-w-3xl">
          <Note label="About these results" tone="info">
            Every number here is pre-computed from the survey analysis; nothing is connected to live data.
            Results from the simulation are marked <SimTag /> and rest on assumed intervention effects and costs.
          </Note>
        </div>
      </header>

      <Section
        eyebrow="1. The problem"
        title="About one in seven DTP1 recipients did not receive DTP3"
        intro={`${thousands(h.events)} of the ${thousands(h.n)} children who received DTP1 had not received DTP3. Weighted for the survey design, dropout was ${pctOf(h.dropout_weighted_pct.est)} (95% CI ${fixed(h.dropout_weighted_pct.lo, 1)} to ${fixed(h.dropout_weighted_pct.hi, 1)}). It ranged from ${pctOf(h.zone_low.dropout_pct.est)} in ${h.zone_low.zone} to ${pctOf(h.zone_high.dropout_pct.est)} in ${h.zone_high.zone}.`}
      >
        <IntervalPlot
          ariaLabel="Weighted dropout by geopolitical zone with 95% confidence intervals"
          rows={cohort.zones.map((z) => ({ label: z.zone, sub: `n ${thousands(z.n)}`, values: [z.dropout_pct] }))}
          domain={[0, 30]} digits={1} unit="%" refValue={h.dropout_weighted_pct.est} refLabel={`National ${pctOf(h.dropout_weighted_pct.est)}`}
          tickFormat={(v) => `${v}%`}
        />
        <Source>survey-weighted dropout among DTP1 recipients, by geopolitical zone (manuscript Results; Table 1).</Source>
      </Section>

      <Section
        eyebrow="2. How well the model ranks children"
        title="It ranked a child who dropped out above one who completed about three times in four"
        intro={`A random forest with 47 predictors was tested on ${thousands(cohort.split.test)} children from ${thousands(cohort.split.test_clusters)} communities that were excluded from model development.`}
      >
        <div className="grid gap-4 md:grid-cols-3">
          <Stat label="Area under the curve (AUC)" value={fixed(h.auc_primary.est, 3)} sub={`95% CI ${fixed(h.auc_primary.lo, 3)} to ${fixed(h.auc_primary.hi, 3)}. 0.5 is chance; 1 is perfect separation.`} />
          <Stat label="Calibration slope" value={fixed(h.slope_primary.est, 2)} sub={`95% CI ${fixed(h.slope_primary.lo, 2)} to ${fixed(h.slope_primary.hi, 2)}. The ideal value is 1.`} />
          <Stat label="Highest-risk 30% of children" value={pct(h.capture_primary.est, 1)} sub="of all dropouts were among them (out-of-fold predictions for all children)." />
        </div>
        <div className="mt-4">
          <Note>
            Predicted risks were too high overall and too bunched together. The scores can rank children by risk;
            they should not be read as each child&apos;s probability of dropping out.
          </Note>
        </div>
      </Section>

      <Section
        eyebrow="3. Two models, two roles"
        title="The model a programme could use at DTP1 ranks less well"
        intro="The strongest predictor in the full model, possession of a home-based vaccination record, was recorded at interview, after DTP1. A second model uses only the 38 predictors recorded before DTP1."
      >
        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-3xl border border-white/10 bg-white/[0.045] p-6">
            <div className="text-xs uppercase tracking-[0.16em] text-saffron">Primary model · 47 predictors</div>
            <p className="mt-3 text-sm leading-6 text-moonlight/80">What the survey can predict. Used for the performance, contribution, zone and fairness results, and to rank children in the simulation.</p>
            <dl className="mt-4 space-y-2 text-sm">
              <Row k="Test AUC" v={ciText(h.auc_primary, 3)} />
              <Row k="Dropouts among the highest-risk 30%" v={ciText(h.capture_primary, 1, { scale: 100, unit: '%' })} />
            </dl>
          </div>
          <div className="rounded-3xl border border-saffron/30 bg-saffron/[0.06] p-6">
            <div className="text-xs uppercase tracking-[0.16em] text-saffron">Implementation model · 38 predictors recorded before DTP1</div>
            <p className="mt-3 text-sm leading-6 text-moonlight/80">The form a programme could apply at DTP1. It still needs prospective evaluation.</p>
            <dl className="mt-4 space-y-2 text-sm">
              <Row k="Test AUC" v={ciText(h.auc_implementation, 3)} />
              <Row k="Dropouts among the highest-risk 30%" v={ciText(h.capture_implementation, 1, { scale: 100, unit: '%' })} />
            </dl>
          </div>
        </div>
        <p className="mt-4 text-sm leading-6 text-muted">
          The two models selected the same children in {pctOf(h.overlap_pct)} of cases, so about one targeted child in four differs.
        </p>
      </Section>

      <Section
        eyebrow="4. Who the model catches"
        title="At one common cut-off, it served better-off children less well"
        intro={`At a predicted-risk cut-off of 0.5, the model identified nearly half of dropouts among children whose mothers had no schooling, but none of the ${higherEd.events} dropouts among children whose mothers had higher education: a gap of ${fixed(h.gap_maternal_education.gap.est, 3)} (95% CI ${fixed(h.gap_maternal_education.gap.lo, 3)} to ${fixed(h.gap_maternal_education.gap.hi, 3)}). The gap between the poorest and richest fifths of households was ${fixed(h.gap_wealth.gap.est, 3)} (95% CI ${fixed(h.gap_wealth.gap.lo, 3)} to ${fixed(h.gap_wealth.gap.hi, 3)}).`}
      >
        <Link to="/explorer?tab=fairness" className="inline-flex items-center gap-2 text-sm text-saffron hover:underline">
          Detection by group <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </Section>

      <Section
        eyebrow="5. Across Nigeria"
        title="Performance varied between geopolitical zones"
        intro={`When each zone was predicted by a model developed in the other five, AUC ranged from ${fixed(zLow.auc.est, 3)} in ${zLow.zone} to ${fixed(zHigh.auc.est, 3)} in ${zHigh.zone}; combined, ${ciText(h.pooled_zone_auc, 3)}. In another comparable region, AUC could plausibly fall anywhere from ${fixed(h.pooled_zone_auc.pi_lo, 3)} to ${fixed(h.pooled_zone_auc.pi_hi, 3)}. Calibration slopes ranged from ${fixed(h.zone_slope_range[0], 2)} to ${fixed(h.zone_slope_range[1], 2)}, so risks would need local adjustment before use.`}
      >
        <IntervalPlot
          ariaLabel="AUC by geopolitical zone, each zone predicted by a model developed in the other five"
          rows={[
            ...zFull.zones.map((z) => ({ label: z.zone, values: [z.auc] })),
            { label: 'Combined', sub: 'with 95% prediction interval', values: [{ ...zFull.pooled_auc, shape: 'diamond', pi: [zFull.pooled_auc.pi_lo, zFull.pooled_auc.pi_hi] }] },
          ]}
          domain={[0.5, 0.9]} digits={3} refValue={0.5} refLabel="Chance"
        />
      </Section>

      <Section
        eyebrow="6. Exploratory simulation of outreach"
        title={<>Targeting gave about two-thirds of the simulated gain for {pct(costShare, 0)} of the cost<SimTag /></>}
        intro={`In a microsimulation of individual children, community health worker visits for the 30% at highest predicted risk, with SMS reminders for the rest (S3), raised simulated DTP3 completion from ${pct(s0.dtp3.est)} (95% CI ${fixed(s0.dtp3.lo * 100, 1)} to ${fixed(s0.dtp3.hi * 100, 1)}) to ${pct(s3.dtp3.est)} (95% CI ${fixed(s3.dtp3.lo * 100, 1)} to ${fixed(s3.dtp3.hi * 100, 1)}) at ${naira(s3.cost.est)} naira per child. Visiting every child (S2) reached ${pct(s2.dtp3.est)} at ${naira(s2.cost.est)} naira per child. Targeting delivered ${pct(gainShare, 0)} of the simulated gain for ${pct(costShare, 0)} of the cost.`}
      >
        <IntervalPlot
          ariaLabel="Simulated DTP3 completion by scenario with 95% confidence intervals"
          rows={simulation.scenarios.map((s) => ({ label: s.label, values: [s.dtp3] }))}
          domain={[0.84, 0.92]} digits={1} scale={100} unit="%" refValue={nat.observed.est}
          refLabel={`Observed ${pct(nat.observed.est)}`} tickFormat={(v) => `${(v * 100).toFixed(0)}%`}
        />
        <div className="mt-4">
          <Note>
            The simulation over-estimated current completion by {fixed(nat.abs_error * 100, 1)} percentage points
            ({pct(nat.simulated)} simulated against {pct(nat.observed.est)} observed), outside the one-point tolerance set in advance.
            Intervention effects and costs are assumptions with weak support. These are not observed programme effects.
          </Note>
        </div>
      </Section>

      <Section
        eyebrow="7. Value for money"
        title={`No strategy was cost-effective at ${thousands(h.threshold, 2)} naira per DALY`}
        intro={`Health gains were based on the global burden of diphtheria, pertussis and tetanus: ${fixed(economics.daly.base, 3)} disability-adjusted life-years (DALYs) averted per prevented dropout, the value most favourable to the interventions.`}
      >
        <div className="grid gap-4 md:grid-cols-3">
          <Stat tone="key" label="SMS for all (S1), the least costly" value={`${naira(h.icer_s1)}`} sub="naira per DALY averted" />
          <Stat tone="key" label="Risk-targeted outreach (S3)" value={`${naira(h.icer_s3)}`} sub="naira per DALY averted" />
          <Stat label="Break-even for S1" value={fixed(be.daly_per_prevented_dropout, 4)} sub={`DALYs per prevented dropout, ${fixed(be.times_base, 1)} times the base-case value`} />
        </div>
        <p className="mt-4 max-w-3xl text-sm leading-6 text-muted">
          In probabilistic analysis, current practice offered the greatest net benefit in {pct(h.p_best_s0, 1)} of 10,000 draws at the threshold,
          and SMS for all in {pct(h.p_best_s1, 1)}. An earlier value of {economics.daly.earlier} DALYs per prevented dropout, which had no empirical source,
          would have made SMS reminders appear cost-effective.
        </p>
      </Section>

      <Section eyebrow="8. What it means" title="Risk scores may help rank children for outreach, but need prospective evaluation first">
        <p className="max-w-3xl text-base leading-7 text-moonlight/80">
          Some of the model&apos;s accuracy relied on information collected after the first dose; the model limited to information
          available at DTP1 ranked children less accurately; its probabilities were poorly calibrated; and it served better-off
          children less well. In simulation, targeting used fewer resources than visiting every child, but no strategy was
          cost-effective, and the effects and costs behind these results were not well supported. Prospective data, credible
          effect and cost estimates, and local recalibration are needed before risk scores are used to allocate outreach.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link to="/explorer" className="inline-flex items-center gap-2 rounded-full bg-saffron px-6 py-3 font-semibold text-abyss hover:bg-saffron/90">
            All results <ArrowRight size={18} aria-hidden="true" />
          </Link>
        </div>
      </Section>
    </div>
  );
}

function Row({ k, v }) {
  return (
    <div className="flex flex-col gap-0.5 sm:flex-row sm:justify-between sm:gap-4">
      <dt className="text-muted">{k}</dt>
      <dd className="tabular-nums text-moonlight">{v}</dd>
    </div>
  );
}
