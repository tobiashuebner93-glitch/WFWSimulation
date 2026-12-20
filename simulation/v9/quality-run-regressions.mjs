import test from 'node:test';
import assert from 'node:assert/strict';
import { projectRun, exportRun, importRun } from './run.mjs';

const actions = (domain, ...ids) => ids.map(action => ({ domain, action }));
const quality = (...ids) => actions('qualityOperation', ...ids);
const original = (...ids) => actions('operation', ...ids);
const legal = (...ids) => actions('qualityLegal', ...ids);

test('O8 · Gemeinsamer Replay mit sechs Qualitätsaufträgen, Rechtsbeleg und Mindestbestand', async () => {
  const events = [
    ...original('buy-local-steel', 'receive-PO-001'), ...quality('supply-buffered', 'ship-partial'),
    ...legal('freight', 'freight-wrong', 'freight-right'), ...quality('measure-checklist', 'reason-service'),
    ...Array.from({ length: 3 }, () => quality('close-period')[0]),
  ];
  const snapshot = await exportRun(events);
  const loaded = await importRun(snapshot);
  assert.deepEqual(loaded.projection, projectRun(events));
  assert.equal(await exportRun(loaded.events), snapshot);
  const remaining = Array.from({ length: 3 }, () => quality('close-period')[0]);
  const final = projectRun([...loaded.events, ...remaining]);
  assert.deepEqual(final, projectRun([...events, ...remaining]));
  assert.equal(final.qualityOperation.orders.length, 6);
  assert.equal(final.qualityOperation.periods.length, 6);
  assert.equal(final.qualityLegal.evidence.length, 2);
  assert.equal(final.operation.capacity.rawCount, 7);
});

const denied = [
  ['01 · Montage ohne Zuschnitt', original('assemble-A')],
  ['02 · Lieferung vor dem Termin', original('buy-online-steel', 'receive-PO-001')],
  ['03 · Doppelte Einlagerung', original('buy-local-steel', 'receive-PO-001', 'receive-PO-001')],
  ['04 · Rückfluss vor Empfängerempfang', original('return-A')],
  ['06 · Nicht vorhandene Mängelrüge', original('notify-PO-001')],
  ['08 · Entscheidung ohne geöffneten Rechtsfall', legal('freight-right')],
  ['09 · Wiederholung desselben falschen Rechtsentscheids', legal('open', 'open-wrong', 'open-wrong')],
  ['10 · Unbekanntes Optimierungsprofil', quality('stress-random')],
];
for (const [title, events] of denied) test('O8-' + title, () => assert.throws(() => projectRun(events)));
test('O8-05 · Fertigware allein berechtigt nicht zum Versand', () => {
  const built = original('buy-local-steel', 'buy-local-fasteners', 'receive-PO-001', 'receive-PO-002', 'reserve-A',
    'cut-A', 'next-day', 'assemble-A');
  assert.equal(projectRun(built).operation.orders[0].stage, 'finished');
  assert.throws(() => projectRun([...built, ...original('send-standard-A')]), /nicht verfügbar/);
  assert.equal(projectRun([...built, ...original('prepare-A', 'send-standard-A')]).operation.orders[0].stage, 'transit');
});
test('O8-07 · Ersatzfreigabe setzt bei geprüftem Mangel die Rüge voraus', () => {
  const inspected = original('buy-wholesale-steel', 'next-day', 'next-day', 'next-day', 'receive-PO-001');
  assert.equal(projectRun(inspected).operation.purchases[0].status, 'defect');
  assert.throws(() => projectRun([...inspected, ...original('confirm-PO-001')]), /nicht verfügbar/);
  assert.equal(projectRun([...inspected, ...original('notify-PO-001', 'confirm-PO-001')]).operation.purchases[0].status, 'replacement');
});
test('O8-11 · Siebter Abschluss nach sechs gültigen Abschlüssen', () => {
  const valid = [...quality('reason-service'), ...Array.from({ length: 6 }, () => quality('close-period')[0])];
  assert.equal(projectRun(valid).qualityOperation.periods.length, 6);
  assert.throws(() => projectRun([...valid, ...quality('close-period')]), /Keine freigegebene Periode/);
});
test('O8-12 · Manipulation der gewählten Versandstrategie', async () => {
  const save = JSON.parse(await exportRun(quality('ship-partial')));
  save.events[0].action = 'ship-priority';
  await assert.rejects(importRun(JSON.stringify(save)), /Integritätsprüfung/);
});
