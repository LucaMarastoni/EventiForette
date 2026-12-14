import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';

const key = '369-cookie-notice-v1';

export default function CookieNotice() {
  const { pathname } = useLocation();
  const [closed, setClosed] = useState(() => {
    try { return localStorage.getItem(key) === '1'; }
    catch { return false; }
  });
  if (closed || pathname === '/privacy') return null;

  function dismiss() {
    setClosed(true);
    try { localStorage.setItem(key, '1'); }
    catch { /* Storage disabled. Keep the notice closed for this visit. */ }
  }

  return (
    <aside className="notice369" aria-label="Informazioni sui cookie">
      <strong>Cookie e memoria locale</strong>
      <p>Salviamo sul dispositivo le partecipazioni e la chiusura di questo avviso. Il sito non usa cookie pubblicitari o di profilazione.</p>
      <div>
        <Link to="/privacy">Privacy e cookie</Link>
        <button type="button" onClick={dismiss}>Chiudi</button>
      </div>
    </aside>
  );
}
