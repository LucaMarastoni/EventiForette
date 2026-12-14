import { api } from './api.js';

const christmas = {
  id: 'babbo-natale-2026',
  title: 'Aspettando Babbo Natale',
  date: '2026-12-18',
  time: '16:00',
  location: 'Bar Il Punto · Via San Martino 14, Forette di Vigasio',
  category: 'Famiglie',
  image: import.meta.env.BASE_URL + 'aspettando-babbo-natale-2026.jpg',
  source: 'https://www.instagram.com/p/DgAZFbEiDk4/',
  description: 'Organizzato dal Bar Il Punto e dal Comitato per Forette San Martino, in collaborazione con Associazione TreSeiNove APS.',
  schedule: [
    ['16:00', 'Scriviamo le letterine a Babbo Natale'],
    ['16:30', 'Merenda con pandorini e cioccolata calda per i bambini, vin brulè per i genitori'],
    ['17:00', 'Giochi e animazione per bambini'],
    ['17:30', 'Caccia al tesoro in piazza sulle orme di Babbo Natale'],
    ['18:00', 'Incontro con Babbo Natale nella sua casa e consegna delle letterine. A seguire, nevicata magica'],
    ['18:30', 'Christmas Party con DJ set, street food e bevande'],
  ],
};

export async function getPublicEvents() {
  const events = await api.getEvents().catch(() => []);
  const existing = events.find(e => e.date === christmas.date &&
    e.title.trim().toLowerCase() === christmas.title.toLowerCase());
  return existing
    ? events.map(e => e === existing ? { ...christmas, ...e, image: e.image || christmas.image } : e)
    : [...events, christmas].sort((a,b) => (a.date + a.time).localeCompare(b.date + b.time));
}
