// Funció de Vercel: porta el calendari públic de la Colla. Google no deixa que el
// navegador el llegeixi directament, i així no depenem d'un intermediari aliè.
import { CALENDAR_ID, icalUrl } from '../src/config/calendarId.js';

export default async function handler(req, res) {
  try {
    const r = await fetch(icalUrl(CALENDAR_ID), { signal: AbortSignal.timeout(8000) });
    const text = await r.text();
    if (!r.ok || !text.includes('BEGIN:VCALENDAR')) throw new Error(`Google Calendar: ${r.status}`);
    res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
    res.setHeader('Cache-Control', 's-maxage=900, stale-while-revalidate=86400');
    res.status(200).send(text);
  } catch (error) {
    res.status(502).json({ error: error.message });
  }
}
