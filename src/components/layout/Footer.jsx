import { Link } from 'react-router-dom';

export const PAPER = {
  title:
    'Predicting DTP vaccination dropout across Nigeria: a machine-learning study with exploratory simulation of targeted outreach',
  authors: 'Olalekan A. Uthman, Muhammed M. B. Uthman, Abdu A. Adamu, Constance N. Wiysonge, Sanni Yaya, Charles S. Wiysonge',
  status: 'Manuscript under review',
};

export default function Footer() {
  return (
    <footer className="relative border-t border-white/8 bg-black/10 px-4 sm:px-6 py-10 text-sm text-muted">
      <div className="max-w-7xl mx-auto grid gap-8 md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
        <div>
          <div className="text-[0.7rem] uppercase tracking-[0.22em] text-saffron">The study</div>
          <div className="mt-3 max-w-3xl font-serif text-xl text-moonlight leading-snug">{PAPER.title}</div>
          <p className="mt-3 max-w-3xl leading-6">{PAPER.authors}. {PAPER.status}.</p>
          <p className="mt-2 max-w-3xl leading-6">
            Warwick Centre for Global Health Research, Warwick Medical School, University of Warwick, United Kingdom.
            Results are pre-computed from the 2024 Nigeria Demographic and Health Survey analysis and are not connected to live data.
          </p>
        </div>

        <div className="flex flex-wrap gap-3 md:justify-end">
          <Link to="/explorer?tab=methods" className="rounded-full border border-white/10 px-4 py-2 hover:border-saffron/40 hover:text-moonlight">
            Methods and data
          </Link>
          <a
            href="https://github.com/olaTechie/vaccine-dropout"
            className="rounded-full border border-white/10 px-4 py-2 hover:border-saffron/40 hover:text-moonlight"
            target="_blank"
            rel="noreferrer"
          >
            Dashboard source
          </a>
        </div>
      </div>
    </footer>
  );
}
