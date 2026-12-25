import { formatDate } from '../lib/date.js';

export default function EventCard({ event, onAttend, disabledAttend = false }) {
  return (
    <article className="programme-event">
      {event.image && (
        <a className="programme-poster" href={event.image} target="_blank" rel="noopener noreferrer">
          <img src={event.image} alt={`Locandina di ${event.title}`} />
          Ingrandisci la locandina ↗
        </a>
      )}
      <div>
        <time dateTime={event.date}>{formatDate(event.date)} · {event.timeLabel || `ore ${event.time}`}</time>
        <h2>{event.title}</h2>
        <strong>{event.location}</strong>
        <p>{event.description}</p>
        {event.participants != null && <p>{event.participants} presenti</p>}
        {event.schedule && <>
          <dl className="schedule369">
            {event.schedule.map(([time, activity]) => (
              <div key={time}><dt>{time}</dt><dd>{activity}</dd></div>
            ))}
          </dl>
        </>}
        {event.source && <a href={event.source}>Post su Instagram ↗</a>}
        {onAttend && event.participants != null && (
          <button className="programme-action" onClick={() => onAttend(event)} disabled={disabledAttend}>
            {disabledAttend ? 'Presenza registrata' : 'Parteciperò'}
          </button>
        )}
      </div>
    </article>
  );
}
