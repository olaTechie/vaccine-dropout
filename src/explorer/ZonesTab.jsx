import { Card, DataTable, Note, Section, Source, WithData } from '../components/ui.jsx';
import { IntervalPlot } from '../components/charts.jsx';
import { fixed, thousands } from '../lib/format.js';

export default function ZonesTab() {
  return <WithData names={['zones']}>{({ zones: z }) => <Body z={z} />}</WithData>;
}

const LABELS = ['All 47 predictors', 'Zone code excluded (46)'];

function rowsFor(z, metric) {
  const names = z.full.zones.map((x) => x.zone);
  const pooledKey = metric === 'auc' ? 'pooled_auc' : 'pooled_slope';
  return [
    ...names.map((n) => ({
      label: n,
      values: ['full', 'no_zone'].map((fs, i) => ({ ...z[fs].zones.find((x) => x.zone === n)[metric], series: i })),
    })),
    {
      label: 'Pooled (random effects)',
      sub: 'dotted: prediction interval',
      values: ['full', 'no_zone'].map((fs, i) => ({
        ...z[fs][pooledKey], series: i, shape: 'diamond', pi: [z[fs][pooledKey].pi_lo, z[fs][pooledKey].pi_hi],
      })),
    },
  ];
}

function Body({ z }) {
  const f = z.full;
  const ci = (c, d) => `${fixed(c.est, d)} (${fixed(c.lo, d)} to ${fixed(c.hi, d)})`;
  return (
    <div className="space-y-14">
      <Note>
        Each geopolitical zone was evaluated using a model developed in the other five (internal-external validation). Most of the
        variation in AUC between zones reflected real differences rather than chance (I-squared {fixed(f.pooled_auc.i2 * 100, 1)}%).
        Unadjusted risk estimates are unsuitable for allocating services in zones not represented during model development.
      </Note>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card title="AUC by zone (manuscript Figure 4A)">
          <IntervalPlot ariaLabel="AUC by zone, full model and without the zone code" rows={rowsFor(z, 'auc')} seriesLabels={LABELS}
            domain={[0.5, 0.9]} digits={3} refValue={0.5} refLabel="Chance" showValues={false} />
        </Card>
        <Card title="Calibration slope by zone (manuscript Figure 4B)">
          <IntervalPlot ariaLabel="Calibration slope by zone, full model and without the zone code" rows={rowsFor(z, 'slope')} seriesLabels={LABELS}
            domain={[0, 3]} digits={2} refValue={1} refLabel="Ideal 1" showValues={false} />
        </Card>
      </div>

      <Section eyebrow="Table 5" title="Regional performance">
        <DataTable
          columns={[
            { key: 'v', label: 'Variant' },
            { key: 'zone', label: 'Zone' },
            { key: 'n', label: 'n', align: 'right' },
            { key: 'e', label: 'Events', align: 'right' },
            { key: 'auc', label: 'AUC (95% CI)', align: 'right' },
            { key: 'slope', label: 'Calibration slope (95% CI)', align: 'right' },
          ]}
          rows={[
            ...f.zones.map((x) => ({ v: 'Full (47)', zone: x.zone, n: thousands(x.n), e: thousands(x.events), auc: ci(x.auc, 3), slope: ci(x.slope, 2) })),
            { v: 'Full (47)', zone: 'Pooled (random effects)', n: '', e: '', auc: ci(f.pooled_auc, 3), slope: ci(f.pooled_slope, 2) },
            { v: 'Full (47)', zone: '95% prediction interval', n: '', e: '', auc: `${fixed(f.pooled_auc.pi_lo, 3)} to ${fixed(f.pooled_auc.pi_hi, 3)}`, slope: `${fixed(f.pooled_slope.pi_lo, 2)} to ${fixed(f.pooled_slope.pi_hi, 2)}` },
            { v: 'Full (47)', zone: 'Heterogeneity', n: '', e: '', auc: `I-squared ${fixed(f.pooled_auc.i2 * 100, 1)}%, Q p ${f.pooled_auc.q_p < 0.001 ? '< 0.001' : `= ${fixed(f.pooled_auc.q_p, 3)}`}`, slope: `I-squared ${fixed(f.pooled_slope.i2 * 100, 1)}%, Q p = ${fixed(f.pooled_slope.q_p, 3)}` },
            { v: 'Full (47)', zone: 'AUC difference (test minus pooled)', n: '', e: '', auc: ci(f.auc_gap_vs_test, 3), slope: '' },
            { v: 'No zone code (46)', zone: 'Pooled (random effects)', n: '', e: '', auc: ci(z.no_zone.pooled_auc, 3), slope: ci(z.no_zone.pooled_slope, 2) },
            { v: 'No zone code (46)', zone: 'Heterogeneity', n: '', e: '', auc: `I-squared ${fixed(z.no_zone.pooled_auc.i2 * 100, 1)}%, Q p ${z.no_zone.pooled_auc.q_p < 0.001 ? '< 0.001' : `= ${fixed(z.no_zone.pooled_auc.q_p, 3)}`}`, slope: `I-squared ${fixed(z.no_zone.pooled_slope.i2 * 100, 1)}%, Q p = ${fixed(z.no_zone.pooled_slope.q_p, 3)}` },
            { v: 'No zone code (46)', zone: 'AUC difference (test minus pooled)', n: '', e: '', auc: ci(z.no_zone.auc_gap_vs_test, 3), slope: '' },
          ]}
        />
        <Source>internal-external validation across the six geopolitical zones (Supplementary S4).</Source>
      </Section>
    </div>
  );
}
