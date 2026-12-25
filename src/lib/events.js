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

const localEvents = [
  christmas,
  {
    id: 'santa-lucia-2026',
    title: 'Giro di Santa Lucia',
    date: '2026-12-12',
    time: '17:30',
    location: 'Vie di Forette di Vigasio',
    category: 'Famiglie',
    image: import.meta.env.BASE_URL + 'santa-lucia-2026.jpg',
    source: 'https://www.instagram.com/p/Dg5DbktoNYV/',
    description: 'Santa Lucia e il suo asinello hanno percorso le vie di Forette, dove le famiglie li aspettano ogni dicembre dal 1989. Grazie ai castaldi, alle associazioni, ai volontari e a chi ci ha accolto lungo il percorso con rinfreschi e bevande calde.',
  },
  {
    id: 'vigilia-2026',
    title: 'Brindisi della Vigilia di Natale',
    date: '2026-12-24',
    time: '',
    timeLabel: 'Dopo la Messa di mezzanotte',
    location: 'Piazzale della chiesa, Forette di Vigasio',
    category: 'Comunità',
    image: import.meta.env.BASE_URL + 'vigilia-2026.jpg',
    source: 'https://www.instagram.com/p/DhLgHAMoH7l/',
    description: 'Dopo la Messa di mezzanotte ci siamo ritrovati sul piazzale della chiesa per il rinfresco di Natale. Tra una fetta di pandoro e una tazza di tè caldo, abbiamo brindato e ci siamo scambiati gli auguri. Grazie alla Farmacia Forette per il sostegno.',
  },
];

export async function getPublicEvents() {
  const events = [...await api.getEvents().catch(() => [])];
  for (const local of localEvents) {
    const index = events.findIndex(e => e.date === local.date &&
      e.title.trim().toLowerCase() === local.title.toLowerCase());
    if (index < 0) events.push(local);
    else {
      const existing = events[index];
      events[index] = { ...local, ...existing, image: existing.image || local.image };
    }
  }
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Rome' }).format(new Date());
  return events.sort((a, b) => {
    const pastA = a.date < today;
    const pastB = b.date < today;
    if (pastA !== pastB) return pastA ? 1 : -1;
    return (pastA ? -1 : 1) * (a.date + a.time).localeCompare(b.date + b.time);
  });
}
