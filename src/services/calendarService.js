import { CALENDAR_CONFIG } from '../config/calendarConfig.js';
import { icalUrl } from '../config/calendarId.js';
import { eventsData } from '../data/events.js';

/**
 * Neteja i desempaqueta cadenes de text iCalendar (RFC 5545)
 */
function cleanIcsText(str) {
  if (!str) return '';
  return str
    .replace(/\\n/g, '\n')
    .replace(/\\,/g, ',')
    .replace(/\\;/g, ';')
    .replace(/\\\\/g, '\\')
    .trim();
}

/**
 * Analitza una data iCalendar (YYYYMMDD o YYYYMMDDTHHMMSSZ o YYYYMMDDTHHMMSS)
 */
function parseIcsDate(dateStr) {
  if (!dateStr) return null;
  const cleanStr = dateStr.includes(':') ? dateStr.split(':').pop() : dateStr;

  const dia = cleanStr.match(/^(\d{4})(\d{2})(\d{2})$/);
  if (dia) return horaDeCardona(+dia[1], +dia[2], +dia[3]);

  const match = cleanStr.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})(Z?)$/);
  if (match) {
    const [y, m, d, hh, mm] = match.slice(1, 6).map(Number);
    return match[7] ? new Date(Date.UTC(y, m - 1, d, hh, mm)) : horaDeCardona(y, m, d, hh, mm);
  }

  const parsed = new Date(cleanStr);
  return isNaN(parsed.getTime()) ? null : parsed;
}

const ZONA = 'Europe/Madrid';

/** Instant que correspon a una hora de rellotge de Cardona, sigui on sigui qui mira la web. */
function horaDeCardona(y, m, d, hh = 0, mm = 0) {
  const utc = Date.UTC(y, m - 1, d, hh, mm);
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: ZONA, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }).formatToParts(utc).map((x) => [x.type, +x.value]));
  return new Date(2 * utc - Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute));
}

const horaCurta = (date) => date.toLocaleTimeString('ca-ES', { hour: '2-digit', minute: '2-digit', timeZone: ZONA });

/** Quan s'acaba un acte (si no ho diu, al cap de quatre hores). */
export function finalDe(evt) {
  const fi = parseIcsDate(evt.endDate) || parseIcsDate(evt.startDate);
  return fi ? fi.getTime() + (evt.endDate ? 0 : 4 * 3600000) : Infinity;
}
const inici = (evt) => parseIcsDate(evt.startDate)?.getTime() ?? Infinity;

/** Separa el que ha de venir (el més proper primer) del que ja ha passat (el més recent primer). */
export function separa(events, ara = Date.now()) {
  const bons = events.filter((e) => !/^\s*(test|prova)\b/i.test(e.title.ca));
  return {
    propers: bons.filter((e) => finalDe(e) >= ara).sort((x, y) => inici(x) - inici(y)),
    passats: bons.filter((e) => finalDe(e) < ara).sort((x, y) => inici(y) - inici(x)),
  };
}

/** La Festa Major: del segon dissabte de setembre al dimarts. */
export function properaFestaMajor(ara = Date.now()) {
  for (let any = new Date(ara).getUTCFullYear(); ; any++) {
    const dissabte = 14 - new Date(Date.UTC(any, 8, 1)).getUTCDay();
    const evt = { any, dies: `${dissabte}-${dissabte + 3}`, startDate: `${any}09${String(dissabte).padStart(2, '0')}T100000Z`, endDate: `${any}09${dissabte + 3}T220000Z` };
    if (finalDe(evt) >= ara) return evt;
  }
}

/**
 * Infereix la categoria i l'etiqueta de la sortida segons el títol
 */
function inferCategory(title, description = '') {
  const text = `${title} ${description}`.toLowerCase();

  if (text.includes('festa major') || text.includes('correbous') || text.includes('gala')) {
    return {
      category: 'festa-major',
      type: { ca: 'Festa Major', es: 'Fiesta Mayor', en: 'Town Festival' },
      highlight: true
    };
  }
  if (text.includes('trobada') || text.includes('comarcal') || text.includes('intercanvi')) {
    return {
      category: 'trobades',
      type: { ca: 'Trobada', es: 'Encuentro', en: 'Gathering' },
      highlight: false
    };
  }
  if (text.includes('nocturn') || text.includes('minyona') || text.includes('especial')) {
    return {
      category: 'especial',
      type: { ca: 'Especial', es: 'Especial', en: 'Special' },
      highlight: true
    };
  }

  return {
    category: 'sortides',
    type: { ca: 'Sortida', es: 'Salida', en: 'Outing' },
    highlight: false
  };
}

/**
 * Converteix una data a formats multilingües llegibles
 */
function formatEventDateTime(startDate, endDate) {
  if (!startDate) {
    return {
      date: { ca: 'Properament', es: 'Próximamente', en: 'Coming soon' },
      time: { ca: 'Horari a confirmar', es: 'Horario a confirmar', en: 'Time TBC' }
    };
  }

  const hasTime = horaCurta(startDate) !== '00:00';

  // Format de la data en els 3 idiomes
  const dateCa = startDate.toLocaleDateString('ca-ES', { day: 'numeric', month: 'long', year: 'numeric', timeZone: ZONA });
  const dateEs = startDate.toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric', timeZone: ZONA });
  const dateEn = startDate.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: ZONA });

  // Format de l'hora
  let timeCa = 'Tot el dia';
  let timeEs = 'Todo el día';
  let timeEn = 'All day';

  if (hasTime) {
    const timeStr = horaCurta(startDate);
    timeCa = `${timeStr} h`;
    timeEs = `${timeStr} h`;
    timeEn = startDate.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: ZONA });
  }

  return {
    date: { ca: dateCa, es: dateEs, en: dateEn },
    time: { ca: timeCa, es: timeEs, en: timeEn }
  };
}

/**
 * Parser lleuger de fitxers iCalendar .ics natius de Google Calendar
 */
export function parseIcsFeed(icsText) {
  if (!icsText || !icsText.includes('BEGIN:VEVENT')) {
    return [];
  }

  // 1. Unfold lines (RFC 5545: línies que comencen amb espai continuen l'anterior)
  const unfolded = icsText.replace(/\r?\n[ \t]/g, '');
  const lines = unfolded.split(/\r?\n/);

  const events = [];
  let currentEvent = null;

  for (const line of lines) {
    if (line.startsWith('BEGIN:VEVENT')) {
      currentEvent = {};
    } else if (line.startsWith('END:VEVENT') && currentEvent) {
      if (currentEvent.summary) {
        events.push(currentEvent);
      }
      currentEvent = null;
    } else if (currentEvent) {
      const colonIdx = line.indexOf(':');
      if (colonIdx > 0) {
        const fullKey = line.substring(0, colonIdx);
        const val = line.substring(colonIdx + 1);
        const key = fullKey.split(';')[0].toUpperCase();

        if (key === 'SUMMARY') currentEvent.summary = cleanIcsText(val);
        else if (key === 'DESCRIPTION') currentEvent.description = cleanIcsText(val);
        else if (key === 'LOCATION') currentEvent.location = cleanIcsText(val);
        else if (key === 'DTSTART') currentEvent.dtstart = line;
        else if (key === 'DTEND') currentEvent.dtend = line;
        else if (key === 'UID') currentEvent.uid = val;
      }
    }
  }

  // Processar i transformar a estructura Cardona
  return events.map((raw, index) => {
    const startDate = parseIcsDate(raw.dtstart);
    const endDate = parseIcsDate(raw.dtend);
    const { date, time } = formatEventDateTime(startDate, endDate);
    const { category, type, highlight } = inferCategory(raw.summary, raw.description);

    const titleStr = raw.summary || 'Sortida Gegantera';
    const locStr = raw.location || 'Cardona (Bages, Catalunya)';
    const descStr = raw.description || 'Sortida oficial de la Colla de Geganters de Cardona.';

    return {
      id: raw.uid || `gcal-${index}-${Date.now()}`,
      title: { ca: titleStr, es: titleStr, en: titleStr },
      date,
      time,
      location: { ca: locStr, es: locStr, en: locStr },
      type,
      highlight,
      description: { ca: descStr, es: descStr, en: descStr },
      category,
      startDate: startDate ? startDate.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z' : '',
      endDate: endDate ? endDate.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z' : '',
      isFromGoogle: true
    };
  });
}

/**
 * Consulta els esdeveniments de Google Calendar mitjançant API v3
 */
async function fetchViaGoogleApi(calendarId, apiKey) {
  const url = `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(
    calendarId
  )}/events?key=${apiKey}&singleEvents=true&orderBy=startTime&timeMin=${new Date(
    Date.now() - 7 * 86400000
  ).toISOString()}`;

  const res = await fetch(url, { signal: AbortSignal.timeout(6000) });
  if (!res.ok) throw new Error(`Google API returned ${res.status}`);
  const data = await res.json();

  if (!data.items || !Array.isArray(data.items)) {
    return [];
  }

  return data.items.map((item, index) => {
    const startStr = item.start?.dateTime || item.start?.date;
    const endStr = item.end?.dateTime || item.end?.date;
    const startDate = startStr ? parseIcsDate(startStr.replace(/^(\d{4})-(\d{2})-(\d{2})$/, '$1$2$3')) : null;
    const endDate = endStr ? parseIcsDate(endStr.replace(/^(\d{4})-(\d{2})-(\d{2})$/, '$1$2$3')) : null;

    const { date, time } = formatEventDateTime(startDate, endDate);
    const titleStr = item.summary || 'Sortida Gegantera';
    const { category, type, highlight } = inferCategory(titleStr, item.description);

    const locStr = item.location || 'Cardona (Bages, Catalunya)';
    const descStr = item.description || 'Sortida oficial dels Gegants de Cardona.';

    return {
      id: item.id || `gcal-${index}`,
      title: { ca: titleStr, es: titleStr, en: titleStr },
      date,
      time,
      location: { ca: locStr, es: locStr, en: locStr },
      type,
      highlight,
      description: { ca: descStr, es: descStr, en: descStr },
      category,
      startDate: startDate ? startDate.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z' : '',
      endDate: endDate ? endDate.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z' : '',
      isFromGoogle: true
    };
  });
}

/**
 * Consulta els esdeveniments de Google Calendar mitjançant el canal públic .ics
 */
async function fetchViaPublicIcs(calendarId) {
  // A Vercel, la nostra funció; a GitHub Pages no n'hi ha i cal l'intermediari públic
  const adreces = ['/api/calendari', `https://api.allorigins.win/raw?url=${encodeURIComponent(icalUrl(calendarId))}`];
  for (const adreca of adreces) {
    const text = await fetch(adreca, { signal: AbortSignal.timeout(6000) }).then((r) => (r.ok ? r.text() : ''), () => '');
    if (text.includes('BEGIN:VCALENDAR')) return parseIcsFeed(text);
  }
  throw new Error('No s\'ha pogut llegir el calendari');
}

/**
 * Funció principal exportada: Carrega el calendari en temps real o aplica fallback
 */
export async function loadCalendarEvents() {
  if (!CALENDAR_CONFIG.syncEnabled || !CALENDAR_CONFIG.calendarId) return { events: eventsData, isLive: false };
  try {
    const live = CALENDAR_CONFIG.apiKey
      ? await fetchViaGoogleApi(CALENDAR_CONFIG.calendarId, CALENDAR_CONFIG.apiKey)
      : await fetchViaPublicIcs(CALENDAR_CONFIG.calendarId);
    return { events: [...live, ...eventsData], isLive: true };
  } catch {
    // Sense connexió o amb el calendari tancat, queden els actes que porta la web
    return { events: eventsData, isLive: false };
  }
}
