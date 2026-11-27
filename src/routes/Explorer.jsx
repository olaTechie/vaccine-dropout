import { useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import CohortTab from '../explorer/CohortTab.jsx';
import PredictionTab from '../explorer/PredictionTab.jsx';
import TwoModelsTab from '../explorer/TwoModelsTab.jsx';
import ContributionsTab from '../explorer/ContributionsTab.jsx';
import FairnessTab from '../explorer/FairnessTab.jsx';
import ZonesTab from '../explorer/ZonesTab.jsx';
import SimulationTab from '../explorer/SimulationTab.jsx';
import EconomicsTab from '../explorer/EconomicsTab.jsx';
import EquityTab from '../explorer/EquityTab.jsx';
import MethodsTab from '../explorer/MethodsTab.jsx';

export const TABS = [
  { id: 'cohort', label: 'Cohort', title: 'Who was studied', Component: CohortTab },
  { id: 'prediction', label: 'Prediction', title: 'How well the models predict dropout', Component: PredictionTab },
  { id: 'models', label: 'Two models', title: 'Predictor timing and the implementation model', Component: TwoModelsTab },
  { id: 'contributions', label: 'Contributions', title: 'What the models relied on', Component: ContributionsTab },
  { id: 'fairness', label: 'Fairness', title: 'Which dropouts the model identifies', Component: FairnessTab },
  { id: 'zones', label: 'Zones', title: 'Performance across geopolitical zones', Component: ZonesTab },
  { id: 'simulation', label: 'Simulation', title: 'Exploratory simulation of outreach', Component: SimulationTab },
  { id: 'economics', label: 'Economics', title: 'Exploratory economic analysis', Component: EconomicsTab },
  { id: 'equity', label: 'Equity', title: 'Inequality across household wealth', Component: EquityTab },
  { id: 'methods', label: 'Methods and data', title: 'Methods, limitations and data', Component: MethodsTab },
];

export default function Explorer() {
  const [params, setParams] = useSearchParams();
  const active = TABS.find((t) => t.id === params.get('tab')) || TABS[0];
  const refs = useRef({});

  const select = (id, focus = false) => {
    setParams({ tab: id }, { replace: false });
    if (focus) refs.current[id]?.focus();
  };

  const onKeyDown = (e) => {
    const i = TABS.findIndex((t) => t.id === active.id);
    let n = i;
    if (e.key === 'ArrowRight') n = (i + 1) % TABS.length;
    else if (e.key === 'ArrowLeft') n = (i - 1 + TABS.length) % TABS.length;
    else if (e.key === 'Home') n = 0;
    else if (e.key === 'End') n = TABS.length - 1;
    else return;
    e.preventDefault();
    select(TABS[n].id, true);
  };

  const { Component } = active;
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 md:py-12">
      <header className="mb-6">
        <div className="text-xs uppercase tracking-[0.22em] text-saffron">Results explorer</div>
        <h1 className="mt-3 font-serif text-4xl md:text-5xl leading-tight">{active.title}</h1>
        <p className="mt-3 max-w-3xl text-sm leading-6 text-muted">
          Results of the study, pre-computed from the 2024 Nigeria Demographic and Health Survey.
          Tables follow the manuscript; intervals are 95% confidence intervals unless stated.
        </p>
      </header>

      <div className="mb-8 overflow-x-auto">
        <div role="tablist" aria-label="Results sections" onKeyDown={onKeyDown} className="flex w-max gap-2 rounded-full border border-white/10 bg-white/5 p-1.5">
          {TABS.map((t) => {
            const selected = t.id === active.id;
            return (
              <button
                key={t.id}
                ref={(el) => { refs.current[t.id] = el; }}
                type="button"
                role="tab"
                id={`tab-${t.id}`}
                aria-selected={selected}
                aria-controls="tabpanel"
                tabIndex={selected ? 0 : -1}
                onClick={() => select(t.id)}
                className={`whitespace-nowrap rounded-full px-4 py-2 text-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron/60 ${
                  selected ? 'bg-saffron font-semibold text-abyss' : 'text-muted hover:bg-white/7 hover:text-moonlight'
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      <section role="tabpanel" id="tabpanel" aria-labelledby={`tab-${active.id}`} tabIndex={0} className="focus:outline-none">
        <Component />
      </section>
    </div>
  );
}
