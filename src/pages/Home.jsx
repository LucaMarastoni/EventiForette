import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowDown, Instagram } from 'lucide-react';
import { getPublicEvents } from '../lib/events.js';

import { INSTAGRAM } from '../lib/brand.js';
const dateLabel = new Intl.DateTimeFormat('it-IT', { weekday: 'short', day: 'numeric', month: 'long' });

export default function Home() {
  const [events, setEvents] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    getPublicEvents().then(data => {
      const now = new Date();
      setEvents(data.filter(event => new Date(event.date + 'T23:59:59') >= now)
        .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
        .slice(0, 3));
    }).catch(() => setFailed(true));
  }, []);

  return (
    <div className="forette">
      <section className="cover369">
        <img fetchPriority="high" src={import.meta.env.BASE_URL + 'festa.webp'} alt="Persone riunite per una festa all’aperto sotto le luminarie" />
        <div>
          <h1>Forette</h1>
          <span>Associazione TreSeiNove APS</span>
        </div>
        <Link to="/#eventi">Prossimi eventi <ArrowDown /></Link>
      </section>
      <section className="agenda369" id="eventi">
        <header>
          <h2>Calendario</h2>
          <Link to="/calendario">Tutti gli eventi <ArrowRight size={19}/></Link>
        </header>
        <div role="status">
          {failed ? 'Non riusciamo a caricare il calendario. Riprova più tardi.'
            : !events ? 'Caricamento…'
            : events.length === 0 ? 'Al momento non ci sono appuntamenti in programma.'
            : events.map(event => (
              <Link key={event.id} to={'/calendario?evento=' + encodeURIComponent(event.id)}>
                <time dateTime={event.date}>{dateLabel.format(new Date(event.date + 'T12:00'))}</time>
                <b>{event.schedule && <img src={event.image} alt="" />}{event.title}</b>
                <span>{event.time} · {event.location}</span>
                <ArrowRight/>
              </Link>
            ))}
        </div>
      </section>
      <section className="story369" id="chi-siamo">
        <img loading="lazy" src={import.meta.env.BASE_URL + 'fondatori.webp'} alt="I dodici fondatori dell’associazione a Forette" />
        <div>
          <h2>Chi siamo</h2>
          <p>Abbiamo fondato l’Associazione TreSeiNove in dodici, a Forette di Vigasio. Organizziamo feste, tornei e incontri in parrocchia per chi vive qui, a ogni età.</p>
          <p>Una delle tradizioni a cui teniamo di più è il giro di Santa Lucia. Dal 1989, ogni dicembre, le famiglie si ritrovano lungo le vie del paese per aspettare il suo passaggio.</p>
        </div>
      </section>
      <section className="story369 contact369" id="contatti">
        <div>
          <h2>Contatti</h2>
          <p>Per informazioni su un evento, per proporre un’attività o per dare una mano in parrocchia, scrivici su Instagram.</p>
          <a href={INSTAGRAM}><Instagram size={21}/> @associazione.369</a>
          <p>Associazione TreSeiNove APS<br/>Forette di Vigasio (VR)</p>
        </div>
        <img loading="lazy" src={import.meta.env.BASE_URL + 'banchetto.webp'} alt="Volontari dell’associazione al banchetto" />
      </section>
    </div>
  );
}
