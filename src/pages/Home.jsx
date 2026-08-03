import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CalendarDays,
  Gamepad2,
  MapPin,
  Sparkles,
  Users,
} from 'lucide-react';
import SectionTitle from '../components/SectionTitle.jsx';
import { api } from '../lib/api.js';
import { BRAND_LOGO_URL } from '../lib/brand.js';
import { dayNumber, monthShort } from '../lib/date.js';

export default function Home() {
  const [events, setEvents] = useState([]);

  useEffect(() => {
    api.getEvents().then((data) => setEvents(data.slice(0, 3))).catch(() => setEvents([]));
  }, []);

  return (
    <div className="page">
      <section className="hero">
        <div className="hero-content">
          <div className="hero-badge">
            <Sparkles size={18} />
            Associazione 369
          </div>
          <h1>Idee che uniscono. Esperienze che restano.</h1>
          <p>Scopri eventi, tornei e iniziative nate per vivere il territorio insieme.</p>
          <div className="hero-actions">
            <Link className="primary-button" to="/calendario">
              <CalendarDays size={20} />
              Vedi calendario
            </Link>
            <Link className="secondary-button" to="/arcade">
              <Gamepad2 size={20} />
              Gioca arcade
            </Link>
          </div>
        </div>
        <div className="hero-panel" aria-label="Anteprima prossimi eventi">
          <img className="hero-logo-watermark" src={BRAND_LOGO_URL} alt="" />
          <div className="floating-ticket">
            <strong>Prossimi eventi</strong>
            <span>
              {events.length > 0
                ? `${events.length} ${events.length === 1 ? 'appuntamento' : 'appuntamenti'} in evidenza`
                : 'Nuove date in arrivo'}
            </span>
          </div>
          {events.length > 0 ? (
            <div className="hero-calendar">
              {events.map((event) => (
                <div key={event.id} className="mini-event">
                  <span>{event.date.slice(8, 10)}</span>
                  <div>
                    <strong>{event.title}</strong>
                    <small>
                      {event.time} · {event.location}
                    </small>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="hero-empty-calendar">
              <strong>Il prossimo incontro parte da qui.</strong>
              <span>Stiamo preparando il calendario di Associazione 369.</span>
            </div>
          )}
        </div>
      </section>

      {events[0] && (
        <Link className="home-flow-teaser" to="/calendario">
          <span className="teaser-label">Prossimo evento</span>
          <strong>{events[0].title}</strong>
          <span>
            {dayNumber(events[0].date)} {monthShort(events[0].date)} · {events[0].time}
          </span>
        </Link>
      )}

      <section className="content-section">
        <SectionTitle kicker="In evidenza" title="Prossimi appuntamenti">
          Le prossime occasioni per incontrarsi, partecipare e stare insieme.
        </SectionTitle>
        {events.length > 0 ? (
          <div className="featured-event-list">
            {events.map((event, index) => (
              <Link key={event.id} className={`featured-event featured-tone-${index + 1}`} to="/calendario">
                <span className="featured-date">
                  <strong>{dayNumber(event.date)}</strong>
                  {monthShort(event.date)}
                </span>
                <span className="featured-copy">
                  <strong>{event.title}</strong>
                  <small>
                    <CalendarDays size={14} />
                    {event.time}
                  </small>
                  <small>
                    <MapPin size={14} />
                    {event.location}
                  </small>
                </span>
                <span className="featured-arrow">
                  <ArrowRight size={17} />
                </span>
              </Link>
            ))}
          </div>
        ) : (
          <Link className="events-empty-card" to="/calendario">
            <span><CalendarDays size={22} /></span>
            <div>
              <strong>Calendario in aggiornamento</strong>
              <small>I nuovi eventi verranno pubblicati qui.</small>
            </div>
            <ArrowRight size={20} />
          </Link>
        )}
      </section>

      <section className="split-section">
        <div>
          <SectionTitle kicker="Community" title="Cos'è Associazione 369">
            Un punto di incontro per trasformare idee, passioni e occasioni di socialità in
            esperienze aperte a tutto il territorio.
          </SectionTitle>
          <div className="feature-list">
            <div>
              <Users size={22} />
              <span>Attivita per giovani, famiglie e gruppi locali</span>
            </div>
            <div>
              <CalendarDays size={22} />
              <span>Eventi aggiornati con presenze e dettagli pratici</span>
            </div>
            <div>
              <Gamepad2 size={22} />
              <span>Un arcade leggero con classifica settimanale</span>
            </div>
          </div>
        </div>
        <div className="cta-card">
          <h3>Scopri cosa succede questa settimana</h3>
          <p>Consulta il calendario, segnala la tua presenza e prova a scalare la classifica.</p>
          <Link className="primary-button" to="/calendario">
            Vai agli eventi
            <ArrowRight size={18} />
          </Link>
        </div>
      </section>
    </div>
  );
}
