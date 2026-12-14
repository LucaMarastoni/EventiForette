import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { Shield, UserCircle } from 'lucide-react';
import { getCurrentUser, isAdminUser } from './lib/api.js';
import { BRAND_LOGO_URL, BRAND_NAME } from './lib/brand.js';
import { AUTH_ENABLED } from './lib/features.js';

import CookieNotice from './components/CookieNotice.jsx';

export default function App() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [user, setUser] = useState(() => getCurrentUser());
  const location = useLocation();

  useEffect(() => {
    setMenuOpen(false);
    const section = document.getElementById(location.hash.slice(1));
    if (section) section.scrollIntoView();
    else window.scrollTo({ top: 0, behavior: 'instant' });
  }, [location.key]);

  useEffect(() => {
    document.body.classList.toggle('nav-open', menuOpen);
    return () => document.body.classList.remove('nav-open');
  }, [menuOpen]);

  useEffect(() => {
    function handleUserChange(event) {
      setUser(event.detail || getCurrentUser());
    }
    window.addEventListener('eventi-forette-user', handleUserChange);
    window.addEventListener('storage', handleUserChange);
    return () => {
      window.removeEventListener('eventi-forette-user', handleUserChange);
      window.removeEventListener('storage', handleUserChange);
    };
  }, []);

  return (
    <div className="app-shell">
      <header className={`site-header ${menuOpen ? 'menu-is-open' : ''}`}>
        <NavLink to="/" className="brand" aria-label={`${BRAND_NAME} home`}>
          <img className="brand-logo" src={BRAND_LOGO_URL} alt="" />
          <span>associazione369</span>
        </NavLink>
        <button
          className="menu-toggle"
          type="button"
          aria-label={menuOpen ? 'Chiudi menu' : 'Apri menu'}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((open) => !open)}
        >
          <span />
          <span />
        </button>
        <div
          className={`nav-backdrop ${menuOpen ? 'open' : ''}`}
          onClick={() => setMenuOpen(false)}
          aria-hidden="true"
        />
        <nav
          className={`main-nav ${menuOpen ? 'open' : ''}`}
          aria-label="Navigazione principale"
          onClick={(event) => {
            if (event.target.closest('a')) setMenuOpen(false);
          }}
        >

          <NavLink to="/calendario">
            Calendario
          </NavLink>
          <NavLink to="/tornei">
            Tornei
          </NavLink>
          <Link to="/#chi-siamo">Chi siamo</Link>
          <Link to="/#contatti">Contatti</Link>
          {AUTH_ENABLED && <NavLink to="/account">
            <UserCircle size={18} />
            {user ? user.displayName : 'Accedi'}
          </NavLink>}
          {isAdminUser(user) && (
            <NavLink to="/admin">
              <Shield size={18} />
              Admin
            </NavLink>
          )}
        </nav>
      </header>
      <main>
        <Outlet />
      </main>
      <footer className="site-footer">
        <img src={BRAND_LOGO_URL} alt="" />
        <div>
          <strong>{BRAND_NAME}</strong>
          <span>Forette di Vigasio · Verona</span>
        </div>
        <Link to="/privacy">Privacy e cookie</Link>
        {location.pathname === "/" && <a href="https://images.unsplash.com/photo-1482517967863-00e15c9b44be">Foto di copertina da Unsplash</a>}
      </footer>
      <CookieNotice />
    </div>
  );
}
