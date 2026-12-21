import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { performance } from 'node:perf_hooks';
import { exportRun, importRun, projectRun } from './run.mjs';
import { encodeV5CaseSave } from '../legal-tax/case-save.mjs';

const { events } = JSON.parse(readFileSync(new URL('./benchmark-regular-workload.json', import.meta.url), 'utf8'));
const checkpoints = [
  { id: 'Eröffnung', length: 1, check: state => state.date === '2027-01-01' && state.balances.bank === 1000000 },
  { id: 'Laufende Qualifizierung', length: 3, check: state => state.operations.employees[0].training?.completedDay === null },
  { id: 'Standort gewechselt', length: 34, check: state => state.operations.premises.name === 'Werkstatt Sendling' },
  { id: 'Angebot ohne Vertragsannahme', length: 39, check: state => state.operations.orders.some(order => order.offer && !order.contractId) },
  { id: 'Laufende Fertigung mit Reservierung', length: 48, resumeCount: 2, check: state => state.operations.orders.some(order =>
    order.id === 'O011' && order.status === 'contract' && order.reservedUnits > 0 && order.workMinutes > 0 &&
    order.workMinutes < order.spec.minutesPerUnit * order.offer.units),
    after: state => state.operations.orders.some(order => order.id === 'O011' && order.status === 'manufactured') },
  { id: 'Pflichtlernereignis mit offenem Kundenposten', length: 56, check: state => state.learning.pending && state.balances.receivable > 0,
    after: state => !state.learning.pending && state.learning.answered.some(row => row.kind === 'stop') },
  { id: 'Gebuchte Kundenzahlung', length: 98, check: state => state.operations.orders.some(order => order.status === 'paid') },
  { id: 'Vor Monatsabschluss', length: 102, check: state => state.date === '2027-02-28' && !state.closes.some(row => row.period === '2027-02'),
    after: state => state.closes.filter(row => row.period === '2027-02' && row.reconciliation === 'PASS').length === 1 },
  { id: 'Nach Monatsabschluss', length: 103, check: state => state.date === '2027-03-01' && state.closes.some(row => row.period === '2027-02' && row.reconciliation === 'PASS') },
];

const exam = action => ({ domain: 'exam', action });
const examStart = [
  exam({ type: 'start' }),
  exam({ type: 'answer', id: 'VWL-1', value: 20 }),
  exam({ type: 'tick', minutes: 1 }),
];
const examFinish = exam({ type: 'submit' });

test('Spielstand der vorigen Regelversion wird beim Import eindeutig erkannt', async () => {
  const history = events.slice(0, 1);
  const { caseId } = JSON.parse(await exportRun(history));
  const old = await encodeV5CaseSave({ caseId, rulesVersion: 'V13-BETRIEB-17', events: history },
    { project: projectRun });
  await assert.rejects(importRun(old), /anderen Regelversion/);
});

test('V13-O7: zehn Wiederherstellungspunkte setzen denselben Betriebsverlauf fort', async t => {
  const cases = checkpoints.map(({ id, length, check, after, resumeCount = 1 }) => ({
    id, history: events.slice(0, length), next: events.slice(length, length + resumeCount), check, after,
  }));
  cases.push({ id: 'Pausierte WBQ-Prüfung', history: [...events, ...examStart], next: [examFinish],
    check: state => state.exam.active && state.exam.remainingMinutes === 4 &&
      state.exam.tasks.some(row => row.id === 'VWL-1' && row.value === 20),
    after: state => !state.exam.active && state.exam.debrief[0]?.autoPoints === 2 });
  for (const { id, history, next, check, after } of cases) {
    const expected = projectRun(history);
    assert.ok(check(expected), id + ': Falscher Wiederherstellungszustand.');

    const beforeExport = performance.now();
    const saved = await exportRun(history);
    const exportMs = performance.now() - beforeExport;
    const beforeImport = performance.now();
    const restored = await importRun(saved);
    const importMs = performance.now() - beforeImport;
    assert.deepEqual(restored.projection, expected, id + ': Fachprojektion weicht nach dem Laden ab.');
    assert.deepEqual(restored.events, history);
    const resumed = projectRun([...restored.events, ...next]);
    assert.deepEqual(resumed, projectRun([...history, ...next]), id + ': Fortsetzen weicht nach dem Laden ab.');
    if (after) assert.ok(after(resumed), id + ': Fortsetzen hat den Sollzustand nicht erreicht.');
    assert.equal(await exportRun(restored.events), saved, id + ': Wiederholter Export stimmt nicht überein.');
    t.diagnostic(JSON.stringify({ id, actions: history.length, saveBytes: Buffer.byteLength(saved),
      exportMs: Number(exportMs.toFixed(3)), importMs: Number(importMs.toFixed(3)) }));
  }
});
