import { Card, DataTable, Note, Section, SimTag, Source, WithData } from '../components/ui.jsx';
import { IntervalPlot } from '../components/charts.jsx';
import { fixed, pct, thousands } from '../lib/format.js';

export default function TwoModelsTab() {
  return <WithData names={['timing']}>{({ timing: t }) => <Body t={t} />}</WithData>;
}

const SHORT = { M47: '', M46: 'no record', M45: 'no record or contact count', M39: 'no record or 7 uncertain', M38: 'before DTP1 only' };
const ci3 = (c) => `${fixed(c.est, 3)} (${fixed(c.lo, 3)} to ${fixed(c.hi, 3)})`;

function Body({ t }) {
  const byArm = Object.fromEntries(t.arms.map((a) => [a.arm, a]));
  const p = byArm.M47; const i = byArm.M38;
  const QUANT = [
    ['Removed from the full set', (a) => a.removed],
    ['Development-sample AUC, mean (SD), 100 subsets', (a) => `${fixed(a.cv_auc, 3)} (${fixed(a.cv_sd, 3)})`],
    ['Subsets in which the model beat the full model', (a) => (a.folds_beating_primary == null ? 'reference' : `${a.folds_beating_primary} of 100`)],
    ['Test AUC (95% CI)', (a) => ci3(a.auc)],
    ['Difference in test AUC from the full model (95% CI); DeLong p', (a) => (a.auc_diff ? `${ci3(a.auc_diff)}; p = ${fixed(a.delong_p, 3)}` : 'reference')],
    ['PR-AUC', (a) => fixed(a.pr_auc, 3)],
    ['Brier score', (a) => fixed(a.brier, 3)],
    ['Calibration slope (95% CI)', (a) => `${fixed(a.slope.est, 2)} (${fixed(a.slope.lo, 2)} to ${fixed(a.slope.hi, 2)})`],
    ['Calibration intercept', (a) => fixed(a.intercept, 2)],
    ['Calibration slope after isotonic recalibration', (a) => fixed(a.recalibrated_slope, 2)],
    ['Dropouts in the highest-risk 30%, out of fold (95% CI)', (a) => `${pct(a.top30_capture_oof.est, 1)} (${fixed(a.top30_capture_oof.lo * 100, 1)} to ${fixed(a.top30_capture_oof.hi * 100, 1)})`],
    [`Children in common with the full model's highest-risk 30% (of ${thousands(t.targeted_per_model)})`, (a) => (a.in_common_of_959 == null ? 'reference' : `${thousands(a.in_common_of_959)} (${fixed(a.in_common_pct, 1)}%)`)],
    ['Simulated S3 DTP3 completion; difference from full-model targeting, percentage points', (a) => (a.s3_diff_pp ? `${pct(a.s3_dtp3, 2)}; +${fixed(a.s3_diff_pp.est, 2)} (${fixed(a.s3_diff_pp.lo, 2)} to ${fixed(a.s3_diff_pp.hi, 2)})` : `${pct(a.s3_dtp3, 2)}; reference`)],
  ];
  const head = (a) => `${a.n_predictors} predictors${a.role === 'primary' ? ' (primary)' : a.role === 'implementation' ? ' (implementation)' : ''}`;

  return (
    <div className="space-y-14">
      <div className="grid gap-4 md:grid-cols-2">
        <Card title="Primary model: 47 predictors">
          <p className="text-sm leading-6 text-moonlight/80">
            What the survey can predict. The performance results, predictor contributions, zone evaluation and fairness results use this
            model, and its out-of-fold risks rank children for outreach in simulated scenario S3.
          </p>
          <p className="mt-3 text-sm leading-6 text-moonlight/80">
            Test AUC {ci3(p.auc)}; its highest-risk 30% contained {pct(p.top30_capture_oof.est, 1)} of dropouts.
          </p>
        </Card>
        <Card title="Implementation model: 38 predictors recorded before DTP1" className="border-saffron/30 bg-saffron/[0.05]">
          <p className="text-sm leading-6 text-moonlight/80">
            The form a programme could apply at DTP1. It is Table 2&apos;s &quot;Before DTP1 (38)&quot; random forest. Its performance at the
            moment of decision still needs prospective evaluation.
          </p>
          <p className="mt-3 text-sm leading-6 text-moonlight/80">
            Test AUC {ci3(i.auc)}; its highest-risk 30% contained {pct(i.top30_capture_oof.est, 1)} of dropouts. The two models selected the
            same children in {fixed(i.in_common_pct, 1)}% of cases.
          </p>
        </Card>
      </div>

      <Section
        eyebrow="Predictor timing"
        title="One predictor was recorded after DTP1, and eight had uncertain timing"
        intro={`Of the 47 predictors, ${t.timing_counts.before} were recorded before DTP1 according to the feature definitions, ${t.timing_counts.after} after it and ${t.timing_counts.unknown} at an uncertain time.`}
      >
        <div className="grid gap-4 md:grid-cols-2">
          <Card title="Recorded after DTP1">
            <ul className="space-y-1 text-sm text-moonlight/85">
              {t.after.map((x) => <li key={x.variable}>{x.label} <span className="font-mono text-xs text-muted">({x.variable})</span></li>)}
            </ul>
          </Card>
          <Card title="Timing uncertain">
            <ul className="space-y-1 text-sm text-moonlight/85">
              {t.uncertain.map((x) => <li key={x.variable}>{x.label} <span className="font-mono text-xs text-muted">({x.variable})</span></li>)}
            </ul>
          </Card>
        </div>
        <div className="mt-4">
          <Note tone="info" label="Note">
            The health-service contact count was documented as including the vaccination record, but it equals the number of antenatal visits
            plus facility delivery. Removing the vaccination record alone accounts for almost all the loss of discrimination; removing the
            contact count as well costs nothing more.
          </Note>
        </div>
      </Section>

      <Section eyebrow="Table 3" title="Models restricted by when predictors were measured">
        <IntervalPlot
          ariaLabel="Test AUC of the five predictor sets"
          rows={t.arms.map((a) => ({ label: head(a), sub: SHORT[a.arm], values: [a.auc] }))}
          domain={[0.6, 0.85]} digits={3}
        />
        <div className="mt-6">
          <DataTable
            caption="All models are random forests tested on the same 671 children (90 dropouts) and the same 100 development-sample subsets; model settings were selected separately for each set. The highest-risk 30% and the overlap use out-of-fold predictions for all 3,194 children (959 selected by each model)."
            columns={[
              { key: 'q', label: 'Quantity' },
              ...t.arms.map((a) => ({ key: a.arm, label: head(a), align: 'right', render: (row) => row.f(a) })),
            ]}
            rows={QUANT.map(([q, f]) => ({ q, f }))}
          />
        </div>
      </Section>

      <Section eyebrow="Simulation" title={<>Ranking with the implementation model barely changes simulated S3<SimTag /></>}>
        <p className="max-w-3xl text-sm leading-6 text-moonlight/80">
          Ranking children with the 38-predictor model gave slightly higher simulated coverage (by {fixed(i.s3_diff_pp.est, 2)} percentage points,
          95% CI {fixed(i.s3_diff_pp.lo, 2)} to {fixed(i.s3_diff_pp.hi, 2)}) at the same cost, although that model identified fewer actual dropouts.
          The simulation therefore cannot distinguish between risk models.
        </p>
        <Source>manuscript Table 3; revision analysis of co-author comment 1.</Source>
      </Section>
    </div>
  );
}
