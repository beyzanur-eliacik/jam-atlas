import type { ReactNode } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ContextSwitcher } from './ContextSwitcher';
import { ThemeToggle } from './ThemeToggle';

export function AppShell({ children }: { children: ReactNode }) {
  const { user, activeContext, logout } = useAuth();
  const navigate = useNavigate();

  const canAccessAdminPanel =
    activeContext.roleCode === 'system_admin' || activeContext.roleCode === 'organizer';

  const handleLogout = async () => {
    await logout();
    void navigate('/login');
  };

  return (
    <div className="app-shell">
      <a href="#main-content" className="skip-link">
        İçeriğe geç
      </a>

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
          <NavLink to="/events" className="nav-link">
            Etkinlikler
          </NavLink>
          <NavLink to="/tipografi-test" className="nav-link">
            Tipografi &amp; Tema
          </NavLink>

          {user ? (
            <>
              <NavLink to="/notifications" className="nav-link">
                Bildirimler
              </NavLink>
              <NavLink to="/profile" className="nav-link">
                Profil &amp; Oturumlar
              </NavLink>
              {canAccessAdminPanel && (
                <>
                  <NavLink to="/admin/events" className="nav-link">
                    Etkinlik &amp; Tema Stüdyosu
                  </NavLink>
                  <NavLink to="/admin/roles" className="nav-link">
                    Rol &amp; Yetki Yönetimi
                  </NavLink>
                </>
              )}
              <ContextSwitcher />
              <button type="button" className="btn" onClick={() => void handleLogout()}>
                Çıkış Yap
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login" className="nav-link">
                Giriş Yap
              </NavLink>
              <NavLink to="/register" className="nav-link">
                Kayıt Ol
              </NavLink>
            </>
          )}

          <ThemeToggle />
        </nav>
      </header>

      {user?.mustChangePassword && (
        <div className="banner banner-error" role="alert">
          Güvenliğiniz için ilk girişte geçici parolanızı değiştirmeniz zorunludur.
        </div>
      )}

      <div id="main-content" tabIndex={-1}>
        {children}
      </div>
    </div>
  );
}
