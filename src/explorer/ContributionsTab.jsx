import { Card, Note, Section, Source, WithData } from '../components/ui.jsx';
import { BarList, SERIES } from '../components/charts.jsx';
import { fixed } from '../lib/format.js';

export default function ContributionsTab() {
  return <WithData names={['contributions']}>{({ contributions: c }) => <Body c={c} />}</WithData>;
}

const TAG = { after: 'after DTP1', unknown: 'timing uncertain' };

function Body({ c }) {
  const max = Math.max(...c.primary.map((r) => r.mean_abs_shap), ...c.implementation.map((r) => r.mean_abs_shap));
  const rows = (list) => list.map((r) => ({
    key: r.variable, label: r.label, value: r.mean_abs_shap, display: fixed(r.mean_abs_shap, 4),
    sub: `${r.domain} factor`, tag: TAG[r.timing],
  }));
  const dmax = Math.max(...c.domains.map((d) => d.sum_mean_abs_shap));
  return (
    <div className="space-y-14">
      <Note tone="key" label="Contributions, not causes">
        SHAP values measure how much each predictor pushed a child&apos;s predicted risk up or down compared with an average child.
        Ranked by the average size of that push, they describe what the model used. They do not show what causes dropout, and they
        are not estimates of what would happen if a factor changed.
      </Note>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Primary model (47 predictors): ten leading predictors">
          <BarList rows={rows(c.primary)} max={max} color={SERIES[0]} ariaLabel="Mean absolute SHAP, primary model" />
          <Source>mean absolute SHAP value in the random forest (manuscript Figure 3; revision output for comment 1).</Source>
        </Card>
        <Card title="Implementation model (38 predictors recorded before DTP1): ten leading predictors">
          <BarList rows={rows(c.implementation)} max={max} color={SERIES[1]} ariaLabel="Mean absolute SHAP, implementation model" />
          <Source>as for the primary model; both panels share one scale.</Source>
        </Card>
      </div>

      <Section
        eyebrow="Andersen framework"
        title="Contributions added within each group of predictors"
        intro="Predictors were grouped into background characteristics (predisposing), resources and access to care (enabling) and health needs (need). A fourth proposed group, service-use outcomes, was dropped because both of its variables, community dropout and community DTP coverage, contained the child's own outcome."
      >
        <BarList
          ariaLabel="Sum of mean absolute SHAP by Andersen group, primary model"
          rows={c.domains.map((d) => ({ key: d.domain, label: d.domain, sub: `${d.n_features} predictors`, value: d.sum_mean_abs_shap, display: fixed(d.sum_mean_abs_shap, 4) }))}
          max={dmax}
        />
        <Source>sum of mean absolute SHAP values in each group, primary model (Supplementary S3.5).</Source>
      </Section>
    </div>
  );
}
