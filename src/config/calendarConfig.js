import { CALENDAR_ID, icalUrl } from './calendarId.js';

/**
 * Configuració del Google Calendar de la Colla de Geganters de Cardona
 * 
 * COM CANVIAR DE CALENDARI:
 * -----------------------------------
 * 1. Canvieu l'ID a 'calendarId.js' (Google Calendar -> Configuració del calendari -> "Integra el calendari").
 * 2. Assegureu-vos que el calendari és públic:
 *    - A "Permisos d'accés als esdeveniments", marqueu "Compartir amb el públic" (Veure tots els detalls).
 * La web només ensenya les sortides que encara han de venir, i amaga les que comencen per "Test" o "Prova".
 */

export const CALENDAR_CONFIG = {
  // Correu o ID del Google Calendar públic
  calendarId: CALENDAR_ID,

  // Clau d'API de Google Cloud (opcional, per a connexió directa v3 sense servidors proxy)
  apiKey: import.meta.env?.VITE_GOOGLE_CALENDAR_API_KEY || '',

  // Activar o desactivar la sincronització en temps real
  syncEnabled: true,

  // Nom oficial del calendari
  calendarName: 'Sortides Gegants Cardona',

  // Enllaç directe per subscriure's o afegir-lo a Google Calendar personal
  get subscribeUrl() {
    return `https://calendar.google.com/calendar/render?cid=${encodeURIComponent(this.calendarId)}`;
  },

  // Enllaç de subscripció iCal per a mòbils (Apple Calendar / Android / Outlook)
  get icalUrl() {
    return icalUrl(this.calendarId);
  }
};
