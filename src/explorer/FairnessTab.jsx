import { Card, DataTable, Note, Section, Source, WithData } from '../components/ui.jsx';
import { IntervalPlot } from '../components/charts.jsx';
import { fixed, thousands } from '../lib/format.js';

export default function FairnessTab() {
  return <WithData names={['fairness']}>{({ fairness: f }) => <Body f={f} />}</WithData>;
}

const AXES = ['Maternal education', 'Wealth quintile', 'Zone', 'Residence', 'Ethnicity'];
const AXIS_LABEL = { Zone: 'Geopolitical zone' };

function Body({ f }) {
  return (
    <div className="space-y-14">
      <Note>
        All groups use one common predicted-risk cut-off of {f.cutoff}. Because dropouts were up-weighted during fitting, this cut-off
        corresponds to a lower threshold on true risk. Predictions are out of fold: each of the 3,194 children was predicted by a model
        fitted without that child&apos;s validation subset. Ethnicity is shown by the survey&apos;s numeric v131 codes, because a verified
        mapping from codes to group names was unavailable.
      </Note>

      <Section eyebrow="Table 4" title="Detection gap: highest minus lowest sensitivity within each characteristic">
        <IntervalPlot
          ariaLabel="Equal-opportunity gap by characteristic"
          rows={f.gaps.map((g) => ({ label: AXIS_LABEL[g.axis] || g.axis, sub: `${g.highest} vs ${g.lowest}`, values: [g.gap] }))}
          domain={[0, 0.6]} digits={3}
        />
        <div className="mt-6">
          <DataTable
            caption="A gap of 0.10 represents ten percentage points. Confidence intervals used 1,000 resamples of whole communities."
            columns={[
              { key: 'axis', label: 'Characteristic', render: (r) => AXIS_LABEL[r.axis] || r.axis },
              { key: 'gap', label: 'Detection gap (95% CI)', align: 'right', render: (r) => `${fixed(r.gap.est, 3)} (${fixed(r.gap.lo, 3)} to ${fixed(r.gap.hi, 3)})` },
              { key: 'highest', label: 'Highest-detection group' },
              { key: 'lowest', label: 'Lowest-detection group' },
            ]}
            rows={f.gaps}
          />
        </div>
      </Section>

      <Section
        eyebrow="By group"
        title="Share of actual dropouts the model flagged (sensitivity)"
        intro="At this cut-off the model works in favour of the most disadvantaged children and against better-off ones. The cut-off for outreach should reflect a programme's objective and the consequences of both unnecessary targeting and missed children in each group."
      >
        <div className="grid gap-6 lg:grid-cols-2">
          {AXES.map((axis) => (
            <Card key={axis} title={AXIS_LABEL[axis] || axis}>
              <IntervalPlot
                ariaLabel={`Sensitivity by ${axis}`}
                rows={f.groups.filter((g) => g.axis === axis).map((g) => ({
                  label: g.group, sub: `${thousands(g.events)} dropouts`, values: [g.sensitivity],
                }))}
                domain={[0, 0.7]} digits={2}
              />
            </Card>
          ))}
        </div>
        <Source>out-of-fold predictions for all 3,194 children (Supplementary S3.8 and S3.9).</Source>
      </Section>
    </div>
  );
}
