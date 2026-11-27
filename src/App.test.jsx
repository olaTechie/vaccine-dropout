import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import App, { Loader } from './App.jsx';

function Where() {
  const loc = useLocation();
  return <div data-testid="where">{loc.pathname + loc.search}</div>;
}

describe('Loader', () => {
  it('names the page being loaded', () => {
    render(<Loader label="results explorer" />);
    expect(screen.getByRole('status')).toHaveTextContent('Loading results explorer');
  });
});

describe('links from the earlier site', () => {
  const cases = [
    ['/policy', '/explorer?tab=economics'],
    ['/simulation', '/explorer?tab=simulation'],
    ['/explorer/methods', '/explorer?tab=methods'],
    ['/story/transcript', '/'],
  ];
  it.each(cases)('%s redirects to %s', (from, to) => {
    render(
      <MemoryRouter initialEntries={[from]}>
        <App />
        <Routes><Route path="*" element={<Where />} /></Routes>
      </MemoryRouter>
    );
    expect(screen.getByTestId('where')).toHaveTextContent(to);
  });
});
