import { useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';

const navItems = [
  { to: '/', label: 'Summary', match: (p, s) => p === '/' },
  { to: '/explorer', label: 'Explorer', match: (p, s) => p === '/explorer' && !s.includes('tab=methods') },
  { to: '/explorer?tab=methods', label: 'Methods and data', match: (p, s) => p === '/explorer' && s.includes('tab=methods') },
];

export default function Nav() {
  const [open, setOpen] = useState(false);
  const { pathname, search } = useLocation();
  const close = () => setOpen(false);
  const cls = (active) =>
    `inline-flex rounded-full px-4 py-2 transition ${
      active ? 'bg-saffron text-abyss font-semibold' : 'text-muted hover:bg-white/6 hover:text-moonlight'
    }`;

  return (
    <nav aria-label="Main" className="fixed top-0 inset-x-0 z-50 border-b border-white/8 bg-abyss/80 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3">
        <div className="flex items-center justify-between gap-4 rounded-full border border-white/10 bg-white/5 px-4 py-2.5">
          <Link to="/" className="min-w-0" onClick={close}>
            <div className="text-[0.65rem] uppercase tracking-[0.22em] text-saffron">NDHS 2024 · Nigeria</div>
            <div className="truncate font-serif text-base sm:text-lg leading-tight">DTP vaccination dropout</div>
          </Link>

          <ul className="hidden md:flex items-center gap-2 text-sm">
            {navItems.map((item) => (
              <li key={item.to}>
                <NavLink to={item.to} className={() => cls(item.match(pathname, search))} end>
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>

          <div className="hidden lg:block rounded-full border border-white/12 px-3 py-1 text-xs text-muted">
            Pre-computed results
          </div>

          <button
            type="button"
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? 'Close menu' : 'Open menu'}
            onClick={() => setOpen((o) => !o)}
            className="md:hidden rounded-full border border-white/10 bg-white/5 p-2 text-muted hover:text-moonlight focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron/60"
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              {open ? (
                <>
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </>
              ) : (
                <>
                  <line x1="3" y1="6" x2="21" y2="6" />
                  <line x1="3" y1="12" x2="21" y2="12" />
                  <line x1="3" y1="18" x2="21" y2="18" />
                </>
              )}
            </svg>
          </button>
        </div>

        {open && (
          <div id="mobile-nav" className="mt-3 rounded-3xl border border-white/10 bg-night/95 p-4 md:hidden">
            <ul className="space-y-2 text-base">
              {navItems.map((item) => (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    onClick={close}
                    className={`block rounded-2xl px-4 py-3 ${
                      item.match(pathname, search) ? 'bg-saffron text-abyss font-semibold' : 'bg-white/4 text-muted'
                    }`}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </nav>
  );
}
