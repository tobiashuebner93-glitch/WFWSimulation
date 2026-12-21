import assert from 'node:assert/strict';
import { projectV4WorkshopJournal } from './v4-t0136-workshop-journal.js';

const runId = 'V4|workshop-journal-regression';
const cost = (sourceRef, date, amountCents) => ({ type: 'cost', fields: { sourceRef, date, amountCents } });
const invoice = cost('RE-WK-1', '2027-01-28', 2000);
const area = { type: 'area', fields: { sourceRef: 'FL-1', date: '2027-01-28' } };
const zero = cost('NULL-1', '2027-01-28', 0);
const babRecords = [invoice, area, zero];
const babRecordedDates = ['2027-02-02', '2027-02-02', '2027-02-02'];
const project = (throughDate, overrides = {}) =>
  projectV4WorkshopJournal({ runId, throughDate, babRecords, babRecordedDates, ...overrides });

assert.deepEqual(project('2027-01-29'),
  { status: 'PASS', postings: [], payableCents: 0, pendingSourceRefs: [] });
const february = project('2027-02-02');
assert.deepEqual(february, {
  status: 'PASS', payableCents: 2000, pendingSourceRefs: [],
  postings: [{
    runId, source: 'workshop', sourceEventId: 'werkstattkosten:RE-WK-1', sourceRef: 'RE-WK-1', date: '2027-02-02',
    lines: [
      { account: 'Übrige Gemeinkosten', debitCents: 2000, creditCents: 0 },
      { account: 'Werkstattverbindlichkeiten', debitCents: 0, creditCents: 2000 },
    ],
  }],
});
assert.deepEqual(project('2027-02-28', { babRecords: [...babRecords].reverse() }), february);
assert.deepEqual(project('2027-02-02', { babRecordedDates: [null, null, null] }),
  { status: 'PENDING', postings: [], payableCents: 0, pendingSourceRefs: ['RE-WK-1'] });
assert.throws(() => project('2027-02-02', { babRecords: [invoice, invoice, zero] }), /eindeutige Belegquellen/);
assert.throws(() => project('2027-02-02', { babRecordedDates: ['2027-01-27', null, null] }), /ab dem Belegdatum/);
assert.throws(() => project('2027-02-02', { babRecordedDates: ['2027-02-30', null, null] }), /Erfassungsdaten/);
assert.throws(() => project('2027-02-02', { runId: 'V3|foreign' }), /Lauf/);
assert.throws(() => project('2027-02-02', {
  babRecords: [cost('BIG-1', '2027-01-28', Number.MAX_SAFE_INTEGER), cost('BIG-2', '2027-01-28', 1), zero],
}), /Centbereich/);
console.log('V4 workshop journal: capture period, exact payable, no cash posting, legacy and duplicate protection PASS');
