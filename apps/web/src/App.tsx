import { BrowserRouter, NavLink, Route, Routes } from 'react-router-dom';
import { ThemeToggle } from './components/ThemeToggle';
import { HomePage } from './pages/HomePage';
import { TypographyTestPage } from './pages/TypographyTestPage';

export function App() {
  return (
    <BrowserRouter>
      <div className="app-shell">
        <header className="topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <span className="badge">BAÜN</span>
            <strong style={{ fontFamily: 'var(--font-display)', fontSize: '1.25rem' }}>
              Jam Atlas
            </strong>
          </div>

          <nav className="nav-links" aria-label="Ana gezinme">
            <NavLink to="/" end className="nav-link">
              Bölge Özeti
            </NavLink>
            <NavLink to="/tipografi-test" className="nav-link">
              Tipografi &amp; Tema
            </NavLink>
            <ThemeToggle />
          </nav>
        </header>

        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/tipografi-test" element={<TypographyTestPage />} />
        </Routes>
      </div>
    </BrowserRouter>
  );
}
