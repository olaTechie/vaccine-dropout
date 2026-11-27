import { Card, DataTable, Note, Section, Source, Stat, WithData } from '../components/ui.jsx';
import { Lines, XYPlot } from '../components/charts.jsx';
import { ciOnly, fixed, pct, thousands } from '../lib/format.js';

export default function PredictionTab() {
  return <WithData names={['models']}>{({ models: m }) => <Body m={m} />}</WithData>;
}

function Body({ m }) {
  const s = m.selected;
  return (
    <div className="space-y-14">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Stat label="Test AUC, selected random forest" value={fixed(s.auc.est, 3)} sub={ciOnly(s.auc, 3)} />
        <Stat label="Precision-recall AUC" value={fixed(s.pr_auc.est, 3)} sub={`${ciOnly(s.pr_auc, 3)}; baseline ${fixed(s.pr_baseline, 3)}`} />
        <Stat label="Brier score" value={fixed(s.brier.est, 3)} sub={`${ciOnly(s.brier, 3)}; 0 is perfect`} />
        <Stat label="Calibration slope" value={fixed(s.slope.est, 2)} sub={`${ciOnly(s.slope, 2)}; intercept ${fixed(s.intercept, 2)}. Ideal 1 and 0`} />
      </div>
      <Note>
        In {thousands(s.test_n)} test children from communities the model had never seen, it ranked a child who dropped out above one who
        completed about three times in four. Its predicted risks were too high overall and too bunched together, which is expected when
        dropouts are up-weighted during fitting. Isotonic recalibration (slope {fixed(s.recalibrated_slope, 2)}) did not materially improve
        performance. Use the scores to rank children, not as probabilities.
      </Note>

      <Section eyebrow="Table 2" title="Four prediction methods, two predictor sets">
        <DataTable
          caption="CV: five-fold cross-validation in the development sample, repeated 20 times (mean and SD of 100 fits). Holdout: the independent test sample of 671 children. DeLong p compares AUC with the full-set XGBoost and was computed for the full set only. The highlighted row is the selected model. The 38 predictors are those recorded before DTP1."
          columns={[
            { key: 'set', label: 'Predictor set' },
            { key: 'model', label: 'Model' },
            { key: 'cv', label: 'CV AUC (SD)', align: 'right', render: (r) => `${fixed(r.cv_auc, 3)} (${fixed(r.cv_sd, 3)})` },
            { key: 'auc', label: 'Holdout AUC (95% CI)', align: 'right', render: (r) => `${fixed(r.auc.est, 3)} (${fixed(r.auc.lo, 3)} to ${fixed(r.auc.hi, 3)})` },
            { key: 'pr', label: 'PR-AUC', align: 'right', render: (r) => fixed(r.pr_auc, 3) },
            { key: 'brier', label: 'Brier', align: 'right', render: (r) => fixed(r.brier, 3) },
            { key: 'slope', label: 'Cal. slope (95% CI)', align: 'right', render: (r) => `${fixed(r.slope.est, 2)} (${fixed(r.slope.lo, 2)} to ${fixed(r.slope.hi, 2)})` },
            { key: 'dl', label: 'DeLong p', align: 'right', render: (r) => (r.delong_p == null ? '' : r.delong_p === 'reference' ? 'reference' : fixed(r.delong_p, 3)) },
          ]}
          rows={m.table2}
          highlight={(r) => r.selected}
        />
        <p className="mt-3 text-sm leading-6 text-muted">
          Among the {thousands(m.complete_case.n)} children with complete predictor data, the random forest&apos;s test AUC was {fixed(m.complete_case.auc, 3)}.
          That analysis excluded {thousands(m.complete_case.excluded)} children ({pct(m.complete_case.excluded / 3194, 1)}) and is supporting evidence only.
        </p>
      </Section>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Observed against predicted risk, by tenth of predicted risk">
          <XYPlot
            ariaLabel="Calibration: observed dropout against mean predicted risk in ten groups of test children"
            points={m.calibration_deciles.map((d) => ({ x: d.predicted, y: d.observed, lo: d.lo, hi: d.hi, n: d.n }))}
            xDomain={[0, 0.7]} yDomain={[0, 0.7]} xTicks={[0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7]} yTicks={[0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7]}
            xFormat={(v) => v.toFixed(1)} yFormat={(v) => v.toFixed(1)} xLabel="Mean predicted risk" yLabel="Observed dropout"
            diagonal aspect={0.8}
            tip={(p) => `Predicted ${p.x.toFixed(3)}, observed ${p.y.toFixed(3)} (95% CI ${p.lo.toFixed(3)} to ${p.hi.toFixed(3)}), n ${p.n}`}
          />
          <Source>test sample, ten groups of 67 or 68 children (manuscript Figure 2C; Supplementary S3.2). The dashed line marks perfect agreement.</Source>
        </Card>
        <Card title="Decision curve">
          <Lines
            ariaLabel="Decision curve: net benefit of the model, outreach to everyone and outreach to no one, across risk cut-offs"
            data={m.decision_curve} xKey="threshold"
            series={[{ key: 'model', label: 'Using the model' }, { key: 'treat_all', label: 'Outreach to everyone' }, { key: 'treat_none', label: 'Outreach to no one' }]}
            xDomain={[0.05, 0.5]} yDomain={[-0.04, 0.12]} xTicks={[0.05, 0.1, 0.2, 0.3, 0.4, 0.5]}
            xFormat={(v) => v.toFixed(2)} yFormat={(v) => v.toFixed(2)} xLabel="Risk cut-off" yLabel="Net benefit" height={300}
          />
          <Source>test sample (manuscript Figure 2D). At lower cut-offs the model offered potential benefit over selecting everyone or no one; the &quot;everyone&quot; line falls below the chart at higher cut-offs.</Source>
        </Card>
      </div>
    </div>
  );
}
