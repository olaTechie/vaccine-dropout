import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import App from './App.jsx';
import './styles/globals.css';

// HashRouter (URLs of the form /vaccine-dropout/#/explorer?tab=economics)
// needs no GitHub Pages 404.html fallback and no inline routing script, so
// the site can keep a strict content-security policy (see index.html).
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <HashRouter>
      <App />
    </HashRouter>
  </StrictMode>
);
