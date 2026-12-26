import type { ReactNode } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  BellIcon,
  CompassIcon,
  KeyIcon,
  MapPinIcon,
  ShieldIcon,
  SlidersIcon,
  UserIcon,
} from './AtlasIcons';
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
        <NavLink to="/" className="brand-mark">
          <span className="brand-seal" aria-hidden="true">
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
            >
              <circle cx="12" cy="12" r="9" />
              <polygon
                points="15.5,8.5 13.5,13.5 8.5,15.5 10.5,10.5"
                fill="currentColor"
                stroke="none"
              />
              <line x1="12" y1="2" x2="12" y2="4" />
              <line x1="12" y1="20" x2="12" y2="22" />
              <line x1="2" y1="12" x2="4" y2="12" />
              <line x1="20" y1="12" x2="22" y2="12" />
            </svg>
          </span>
          <span>
            <strong
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: '1.2rem',
                display: 'block',
                lineHeight: 1.1,
              }}
            >
              Jam Atlas
            </strong>
            <span className="mono" style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>
              BAÜN · Oyun Kampı
            </span>
          </span>
        </NavLink>

        <nav className="nav-links" aria-label="Ana gezinme">
          <NavLink to="/" end className="nav-link">
            <CompassIcon size={15} />
            Bölge Özeti
          </NavLink>
          <NavLink to="/events" className="nav-link">
            <MapPinIcon size={15} />
            Etkinlikler
          </NavLink>

          {user ? (
            <>
              <NavLink to="/notifications" className="nav-link">
                <BellIcon size={15} />
                Bildirimler
              </NavLink>
              <NavLink to="/profile" className="nav-link">
                <UserIcon size={15} />
                Profil &amp; Oturumlar
              </NavLink>
              {canAccessAdminPanel && (
                <>
                  <NavLink to="/admin/events" className="nav-link">
                    <SlidersIcon size={15} />
                    Etkinlik &amp; Tema Stüdyosu
                  </NavLink>
                  <NavLink to="/admin/roles" className="nav-link">
                    <ShieldIcon size={15} />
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
            <NavLink to="/login" className="nav-link">
              <KeyIcon size={15} />
              Giriş Yap
            </NavLink>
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
