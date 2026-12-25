import { getPublicEvents } from '../lib/events.js';
import { useSearchParams } from 'react-router-dom';
import { useEffect, useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import EventCard from '../components/EventCard.jsx';
import './programme.css';
import { api } from '../lib/api.js';
import { dayNumber, monthShort } from '../lib/date.js';

export default function CalendarPage() {
  const [params] = useSearchParams();
  const requestedId = params.get("evento");
  const [events, setEvents] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [query, setQuery] = useState('');
  const [attended, setAttended] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('eventi-forette-attended') || '[]');
    } catch {
      return [];
    }
  });
  const [error, setError] = useState('');

  useEffect(() => {
    getPublicEvents().then((data) => {
      setEvents(data);
      const requested = data.find(event => String(event.id) === requestedId);
      setSelectedId(requested?.id ?? data[0]?.id ?? null);
    }).catch(() => setError("Impossibile caricare il calendario."));
  }, [requestedId]);

  const filteredEvents = useMemo(() => {
    const normalized = query.toLowerCase();
    return events.filter((event) =>
      [event.title, event.description, event.location, event.category]
        .join(' ')
        .toLowerCase()
        .includes(normalized)
    );
  }, [events, query]);

  const selectedEvent = filteredEvents.find((event) => event.id === selectedId) || filteredEvents[0];

  async function handleAttend(event) {
    if (attended.includes(event.id)) return;
    setError('');
    try {
      const updated = await api.attendEvent(event.id);
      setEvents((current) => current.map((item) => (item.id === updated.id ? updated : item)));
      const next = [...attended, event.id];
      setAttended(next);
      localStorage.setItem('eventi-forette-attended', JSON.stringify(next));
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="programme">
      <header className="programme-heading">
        <h1>Calendario</h1>
        <label className="programme-search">
          <Search size={20} />
          <input type="search" aria-label="Cerca eventi" value={query}
            onChange={event => setQuery(event.target.value)} placeholder="Cerca eventi o luoghi" />
        </label>
      </header>
      {error && <p role="alert">{error}</p>}
      {filteredEvents.length > 1 && (
        <div className="programme-list">
          {filteredEvents.map(event => (
            <button type="button" key={event.id} aria-pressed={selectedEvent?.id === event.id}
              onClick={() => setSelectedId(event.id)}>
              <time dateTime={event.date}>{dayNumber(event.date)} {monthShort(event.date)}</time>
              <strong>{event.title}</strong>
              <span>{event.timeLabel || event.time} · {event.location}</span>
            </button>
          ))}
        </div>
      )}
      {selectedEvent ? (
        <EventCard event={selectedEvent} onAttend={handleAttend}
          disabledAttend={attended.includes(selectedEvent.id)} />
      ) : <p role="status">Nessun evento trovato.</p>}
    </div>
  );
}
