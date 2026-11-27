import { Card, Note, Section } from '../components/ui.jsx';
import { withBase } from '../lib/paths.js';

const METHODS = [
  ['Data', 'Nigeria Demographic and Health Survey 2024, a nationally representative cross-sectional survey with stratified two-stage cluster sampling. Living children aged 12 to 23 months with DTP1 recorded on a home-based record or reported by the mother: 3,194 children from 1,140 communities. Dropout was failure to receive DTP3 among DTP1 recipients.'],
  ['Development and testing', 'Communities were allocated 80:20 within each geopolitical zone to model development (2,523 children) or independent testing (671). Missing values were imputed by chained equations (ten datasets), with the imputation rules learnt in the development sample.'],
  ['Prediction models', 'Penalised logistic regression, random forest, XGBoost and LightGBM, each with 38 predictors recorded before DTP1 and with all 47. Five-fold cross-validation in the development sample, repeated 20 times; Bayesian optimisation of model settings. Dropouts were up-weighted during fitting. The full random forest was selected. Two community measures that contained the child\'s own outcome were excluded from every predictor set.'],
  ['Two models', 'The 47-predictor random forest is the primary model. The 38-predictor random forest, using only predictors recorded before DTP1, is the implementation model: the form a programme could apply at DTP1. The strongest predictor of the primary model, possession of a home-based vaccination record, was recorded at interview, after DTP1.'],
  ['Evaluation', 'Discrimination (AUC, precision-recall AUC), Brier score, calibration slope and intercept, decision-curve analysis, isotonic recalibration and complete-case analysis, with confidence intervals from 1,000 resamples of whole communities. SHAP values describe what the model relied on, not causes.'],
  ['Fairness', 'Sensitivity at a common cut-off of 0.5 by wealth, residence, zone, maternal education and ethnicity (by raw v131 code), using out-of-fold predictions for all 3,194 children; the equal-opportunity gap is the highest minus the lowest sensitivity.'],
  ['Geopolitical zones', 'Internal-external validation: each zone was evaluated with a model developed in the other five, and the six results were combined by random-effects meta-analysis, with and without the zone code.'],
  ['Exploratory simulation', 'A microsimulation of individual children through two vaccination steps, linked to the risk model, compared current practice, SMS reminders for all, community health worker visits for all, risk-targeted outreach, improved recall and incentives for the poorest fifth. Assumed effects reduced dropout probability by a set proportion; 1,000 resampled sets of communities, each generating 10,000 simulated children.'],
  ['Exploratory economics and inequality', 'Health-system costs; additional cost per DALY averted against a threshold of 148,212.95 naira per DALY; 10,000 probabilistic draws. Health gain per prevented dropout of 0.029 DALYs (base case) and 0.005 (scenario), from the global burden of diphtheria, pertussis and tetanus in 2021. Inequality by the Erreygers (primary), concentration, Wagstaff and Atkinson indices across household wealth groups.'],
  ['Reporting', 'TRIPOD+AI for the prediction model and CHEERS 2022 for the economic evaluation.'],
];

const LIMITS = [
  'The survey measured children at one point in time. The strongest predictor was recorded after DTP1 and seven others had uncertain timing; the implementation model still needs prospective evaluation.',
  'Discrimination was modest, predicted risks were poorly calibrated and did not consistently match observed dropout across zones, and detection differed between groups by up to 45.8 percentage points.',
  'Simulated coverage differed from observed coverage by more than the specified tolerance nationally and in five zones; two scenarios were reconstructed and one could not be evaluated.',
  'Intervention effects were entered as proportional reductions in dropout, whereas the cited trials report risk ratios or risk differences; the recall effect came from a secondary outcome of a trial whose primary outcome was null; no unit cost had a documented source or price year; the health gain per prevented dropout rests on global rather than Nigerian disease burden.',
];

const FILES = ['headline', 'cohort', 'models', 'timing', 'contributions', 'fairness', 'zones', 'simulation', 'economics', 'equity'];

export default function MethodsTab() {
  return (
    <div className="space-y-14">
      <Section eyebrow="Methods" title="How the results were produced">
        <div className="grid gap-4 md:grid-cols-2">
          {METHODS.map(([t, b]) => (
            <Card key={t} title={t}>
              <p className="text-sm leading-6 text-moonlight/80">{b}</p>
            </Card>
          ))}
        </div>
      </Section>

      <Section eyebrow="Supplementary analyses" title="Analyses reported only in the supplement">
        <Note tone="info" label="Supplement">
          Exploratory causal and reinforcement-learning analyses are reported in Supplementary S5 and S7: an exploratory analysis of a
          family-planning fieldworker visit to the mother (not an immunisation visit), and an outreach assignment learnt by offline
          reinforcement learning (scenario S4). Scenario S5, an adaptive allocation, could not be evaluated because no fitted allocator exists.
          These analyses are not shown on this site.
        </Note>
      </Section>

      <Section eyebrow="Limitations" title="What these results cannot show">
        <ul className="max-w-4xl list-disc space-y-3 pl-5 text-sm leading-6 text-moonlight/80">
          {LIMITS.map((l) => <li key={l}>{l}</li>)}
        </ul>
      </Section>

      <Section eyebrow="Data" title="Data availability and this site's files">
        <div className="grid gap-6 lg:grid-cols-2">
          <Card title="Survey data">
            <p className="text-sm leading-6 text-moonlight/80">
              NDHS 2024 data are available from the DHS Program (dhsprogram.com) under a standard data use agreement. Under that agreement the
              authors cannot redistribute the individual-level survey data. This site shows aggregate results only: the smallest group shown is
              a state of 27 children. The analysis code and outputs are available as described in the paper&apos;s Data Availability Statement.
            </p>
          </Card>
          <Card title="Download this site's data">
            <p className="mb-3 text-sm leading-6 text-moonlight/80">The aggregate JSON files behind every table and chart on this site:</p>
            <ul className="grid grid-cols-2 gap-2 text-sm">
              {FILES.map((f) => (
                <li key={f}>
                  <a href={withBase(`data/${f}.json`)} className="text-saffron hover:underline">{f}.json</a>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </Section>

      <Section eyebrow="About" title="About this site">
        <p className="max-w-3xl text-sm leading-6 text-moonlight/80">
          Updated on 27 November 2026 to the revised manuscript. Results are pre-computed and are not connected to live data. The site&apos;s
          source is public at{' '}
          <a className="text-saffron hover:underline" href="https://github.com/olaTechie/vaccine-dropout" target="_blank" rel="noreferrer">github.com/olaTechie/vaccine-dropout</a>.
        </p>
      </Section>
    </div>
  );
}
