import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { parseIcsFeed, properaFestaMajor, separa } from '../src/services/calendarService.js';
import { eventsData } from '../src/data/events.js';

const ics = (vevents) => `BEGIN:VCALENDAR\r\n${vevents.map(([t, a, b]) => `BEGIN:VEVENT\r\nDTSTART${a}\r\nDTEND${b}\r\nSUMMARY:${t}\r\nEND:VEVENT`).join('\r\n')}\r\nEND:VCALENDAR`;

test('les hores surten en hora de Cardona, a l\'estiu i a l\'hivern', () => {
  const [estiu, hivern, local, dia] = parseIcsFeed(ics([
    ['A', ':20260926T110000Z', ':20260926T130000Z'],
    ['B', ':20270115T110000Z', ':20270115T130000Z'],
    ['C', ';TZID=Europe/Madrid:20260926T183000', ';TZID=Europe/Madrid:20260926T200000'],
    ['D', ';VALUE=DATE:20270106', ';VALUE=DATE:20270107'],
  ]));
  assert.equal(estiu.time.ca, '13:00 h');
  assert.equal(hivern.time.ca, '12:00 h');
  assert.equal(local.time.ca, '18:30 h');
  assert.equal(local.startDate, '20260926T163000Z');
  assert.equal(dia.time.ca, 'Tot el dia');
  assert.match(dia.date.ca, /^6 de gener/);
});

test('primer el que ve, a part el que ja ha passat, i sense les proves', () => {
  const vius = parseIcsFeed(ics([['Test de Sortida', ':20261001T100000Z', ':20261001T110000Z'], ['Sant Antoni', ':20270117T100000Z', ':20270117T110000Z']]));
  const { propers, passats } = separa([...eventsData, ...vius], Date.UTC(2026, 8, 13));
  assert.deepEqual(propers.map((e) => e.title.ca.slice(0, 11)), ['Festa Major', 'Sortida de ', 'Sant Antoni']);
  assert.ok(passats.length === 3 && passats[0].id === 4);
});

test('la Festa Major següent es calcula sola', () => {
  assert.deepEqual([properaFestaMajor(Date.UTC(2026, 8, 1)).any, properaFestaMajor(Date.UTC(2026, 8, 1)).dies], [2026, '12-15']);
  assert.deepEqual([properaFestaMajor(Date.UTC(2026, 11, 24)).any, properaFestaMajor(Date.UTC(2026, 11, 24)).dies], [2027, '11-14']);
});

test('totes les imatges que demana la web hi són', () => {
  const codi = fs.readdirSync('src', { recursive: true }).filter((f) => /\.jsx?$/.test(f)).map((f) => fs.readFileSync(`src/${f}`, 'utf8')).join('\n');
  const rutes = [...new Set([...codi.matchAll(/\.\/(images\/[\w./-]+\.(?:jpg|png|webp|svg))/g)].map((m) => m[1]))];
  assert.ok(rutes.length > 15);
  assert.deepEqual(rutes.filter((r) => !fs.existsSync(`public/${r}`)), []);
});
