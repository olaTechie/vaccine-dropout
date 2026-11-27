import { describe, it, expect } from 'vitest';
import { fixed, thousands, pct, pctOf, ciText, ciOnly, naira } from './format.js';

describe('format', () => {
  it('rounds to fixed digits and never prints -0', () => {
    expect(fixed(0.752668, 3)).toBe('0.753');
    expect(fixed(-0.0001, 3)).toBe('0.000');
    expect(fixed(null)).toBe('n/a');
  });
  it('separates thousands the UK way', () => {
    expect(thousands(3194)).toBe('3,194');
    expect(naira(314507.94)).toBe('314,508');
    expect(thousands(148212.95, 2)).toBe('148,212.95');
  });
  it('formats proportions and percentages', () => {
    expect(pct(0.868833, 1)).toBe('86.9%');
    expect(pctOf(14.6165, 1)).toBe('14.6%');
  });
  it('writes intervals as "95% CI X to Y" with no dashes', () => {
    const c = { est: 0.752668, lo: 0.710736, hi: 0.796257 };
    expect(ciText(c, 3)).toBe('0.753 (95% CI 0.711 to 0.796)');
    expect(ciText({ est: 0.614407, lo: 0.558187, hi: 0.649169 }, 1, { scale: 100, unit: '%' }))
      .toBe('61.4% (95% CI 55.8 to 64.9)');
    expect(ciOnly({ lo: 13.0294, hi: 16.2037 }, 1)).toBe('95% CI 13.0 to 16.2');
    expect(ciText(c, 3)).not.toMatch(/[\u2013\u2014]/);
  });
});
