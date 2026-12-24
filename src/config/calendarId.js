// ID del Google Calendar públic de la Colla. El fan servir la web i api/calendari.js.
export const CALENDAR_ID = '1dee0b200a711fdff96cf021892fceb3ba29ccd8c80fa18f2716c5c5851de623@group.calendar.google.com';
export const icalUrl = (id) => `https://calendar.google.com/calendar/ical/${encodeURIComponent(id)}/public/basic.ics`;
