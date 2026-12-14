import { X } from 'lucide-react';
import './programme.css';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import { api, getCurrentUser, isStaticMode } from '../lib/api.js';
import { AUTH_ENABLED } from '../lib/features.js';

const tournaments = [
  {
    id: 'calcetto-estate',
    name: 'Torneo Calcetto Estate',
    status: 'Iscrizioni aperte',
    teams: 8,
    date: '15 Giu',
    time: '20:30',
    location: 'Campo sportivo Forette',
    leader: 'Forette Blu',
    format: 'Gironi + semifinali',
    description:
      'Partite serali da 20 minuti, squadre da 5 giocatori e finale durante la serata conclusiva.',
    accent: 'tournament-tone-1',
    bracket: [
      {
        title: 'Semifinali',
        matches: [
          { teamA: 'Forette Blu', scoreA: 3, teamB: 'San Pietro', scoreB: 1 },
          { teamA: 'I Solari', scoreA: 2, teamB: 'Bar Centrale', scoreB: 0 },
        ],
      },
      {
        title: 'Finale',
        matches: [{ teamA: 'Forette Blu', scoreA: '-', teamB: 'I Solari', scoreB: '-' }],
      },
      {
        title: 'Podio',
        matches: [{ teamA: '1° Forette Blu', scoreA: '', teamB: '2° I Solari', scoreB: '' }],
      },
    ],
  },
  {
    id: 'beach-volley',
    name: 'Beach Volley in Piazza',
    status: 'Semifinali',
    teams: 6,
    date: '22 Giu',
    time: '18:00',
    location: 'Piazza centrale',
    leader: 'I Solari',
    format: 'Eliminazione diretta',
    description:
      'Coppie miste, set ai 21 punti e rotazione rapida per tenere il torneo vivace fino alla finale.',
    accent: 'tournament-tone-2',
    bracket: [
      {
        title: 'Quarti',
        matches: [
          { teamA: 'I Solari', scoreA: 21, teamB: 'Volley Bar', scoreB: 14 },
          { teamA: 'Forette Beach', scoreA: 18, teamB: 'Team Sprint', scoreB: 21 },
        ],
      },
      {
        title: 'Semifinali',
        matches: [{ teamA: 'I Solari', scoreA: '-', teamB: 'Team Sprint', scoreB: '-' }],
      },
      {
        title: 'Finale',
        matches: [{ teamA: 'Vincente SF1', scoreA: '', teamB: 'Vincente SF2', scoreB: '' }],
      },
    ],
  },
  {
    id: 'burraco-sagra',
    name: 'Burraco della Sagra',
    status: 'Finale pronta',
    teams: 12,
    date: '29 Giu',
    time: '21:00',
    location: 'Sala civica',
    leader: 'Coppia Neri',
    format: 'Classifica a punti',
    description:
      'Tavoli sorteggiati, tre turni di qualificazione e finale tra le due coppie con punteggio migliore.',
    accent: 'tournament-tone-3',
    bracket: [
      {
        title: 'Qualifica',
        matches: [
          { teamA: 'Coppia Neri', scoreA: 1240, teamB: 'Coppia Rizzi', scoreB: 980 },
          { teamA: 'Coppia Blu', scoreA: 1110, teamB: 'Coppia Festa', scoreB: 1040 },
        ],
      },
      {
        title: 'Finale',
        matches: [{ teamA: 'Coppia Neri', scoreA: '-', teamB: 'Coppia Blu', scoreB: '-' }],
      },
      {
        title: 'Premi',
        matches: [{ teamA: '1° Buono cena', scoreA: '', teamB: '2° Cesto festa', scoreB: '' }],
      },
    ],
  },
];

export default function TournamentsPage() {
  const [tournamentList, setTournamentList] = useState(tournaments);
  const [selectedId, setSelectedId] = useState(tournaments[0].id);
  const [infoOpen, setInfoOpen] = useState(false);
  const [user, setUser] = useState(() => getCurrentUser());
  const [registrations, setRegistrations] = useState([]);
  const [teamName, setTeamName] = useState(() => getCurrentUser()?.displayName || '');
  const [notes, setNotes] = useState('');
  const [message, setMessage] = useState('');
  const selectedTournament =
    tournamentList.find((tournament) => tournament.id === selectedId) || tournamentList[0];

  useEffect(() => {
    api.getTournaments().then((data) => {
      if (!data.length) return;
      setTournamentList(data);
      setSelectedId((current) => data.some((tournament) => tournament.id === current) ? current : data[0].id);
    }).catch(() => {});
  }, []);

  useEffect(() => {
    function refreshUser(event) {
      const nextUser = event.detail || getCurrentUser();
      setUser(nextUser);
      setTeamName((current) => current || nextUser?.displayName || '');
    }
    window.addEventListener('eventi-forette-user', refreshUser);
    return () => window.removeEventListener('eventi-forette-user', refreshUser);
  }, []);

  useEffect(() => {
    if (!user) {
      setRegistrations([]);
      return;
    }
    api.getTournamentRegistrations(user.id).then(setRegistrations).catch(() => setRegistrations([]));
  }, [user]);

  useEffect(() => {
    document.body.classList.toggle('drawer-open', infoOpen);
    return () => document.body.classList.remove('drawer-open');
  }, [infoOpen]);

  async function handleRegister(event) {
    event.preventDefault();
    setMessage('');
    try {
      await api.registerTournament(selectedTournament.id, { teamName, notes });
      setMessage('Iscrizione salvata.');
      setNotes('');
      setRegistrations(await api.getTournamentRegistrations(user.id));
    } catch (error) {
      setMessage(error.message);
    }
  }

  const isRegistered = registrations.some((registration) => registration.tournament_id === selectedTournament?.id);

  return (
    <div className="programme">
      <header className="programme-heading">
        <h1>Tornei</h1>
        {(isStaticMode || tournamentList === tournaments) && <span>Dati di esempio</span>}
      </header>
      <div className="programme-list">
        {tournamentList.map(tournament => (
          <button key={tournament.id} type="button" aria-pressed={selectedTournament.id === tournament.id}
            onClick={() => setSelectedId(tournament.id)}>
            <span>{tournament.date_label || tournament.date}</span>
            <strong>{tournament.name}</strong>
            <span>{tournament.teams} squadre · {tournament.status}</span>
          </button>
        ))}
      </div>
      <section aria-live="polite">
        <div className="results-heading">
          <div>
            <h2>{selectedTournament.name}</h2>
            <span>In testa · {selectedTournament.leader}</span>
          </div>
          <button className="programme-action" type="button" onClick={() => setInfoOpen(true)}>
            Informazioni ↗
          </button>
        </div>
        <div className="results-rounds">
          {(selectedTournament.bracket || []).map(round => (
            <section key={round.title}>
              <h3>{round.title}</h3>
              {round.matches.map(match => (
                <div key={match.teamA} className="results-match">
                  <div>{match.teamA}<b>{match.scoreA}</b></div>
                  <div>{match.teamB}<b>{match.scoreB}</b></div>
                </div>
              ))}
            </section>
          ))}
        </div>
      </section>
      {infoOpen && (
        <dialog className="programme-dialog" ref={node => { if (node && !node.open) node.showModal(); }}
          aria-labelledby="tournament-modal-title" onClose={() => setInfoOpen(false)}
          onClick={event => { if (event.target === event.currentTarget) event.currentTarget.close(); }}>
          <div>
            <button type="button" aria-label="Chiudi informazioni torneo"
              onClick={() => setInfoOpen(false)}><X /></button>
            <span>{selectedTournament.status}</span>
            <h2 id="tournament-modal-title">{selectedTournament.name}</h2>
            <p>{selectedTournament.description}</p>
            <p>{selectedTournament.date_label || selectedTournament.date} · {selectedTournament.time}
              <br/>{selectedTournament.location}</p>
            <p>{selectedTournament.teams} squadre · {selectedTournament.format}</p>
            <strong>Iscrizione</strong>
                {!AUTH_ENABLED ? (
                  <p>
                    Le iscrizioni online sono temporaneamente sospese.
                  </p>
                ) : !user ? (
                  <Link className="programme-action" to="/account">
                    Accedi per iscriverti
                  </Link>
                ) : isRegistered ? (
                  <p className="alert success">Sei gia iscritto a questo torneo.</p>
                ) : (
                  <form className="stack-form" onSubmit={handleRegister}>
                    <label>
                      Nome squadra o coppia
                      <input value={teamName} onChange={(event) => setTeamName(event.target.value)} required />
                    </label>
                    <label>
                      Note opzionali
                      <textarea value={notes} onChange={(event) => setNotes(event.target.value)} rows="3" />
                    </label>
                    {message && <p className={`alert ${message.includes('salvata') ? 'success' : ''}`}>{message}</p>}
                    <button className="programme-action" type="submit">
                      Iscriviti
                    </button>
                  </form>
                )}
          </div>
        </dialog>
      )}
    </div>
  );
}
