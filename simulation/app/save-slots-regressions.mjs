import test from 'node:test';
import assert from 'node:assert/strict';
import { fingerprintV4Json } from '../accounting/v4-run-save.js';
import { exportRun, garageStart, importRun } from '../game/run.mjs';
import { createSaveSlots, slotIds, slotStorageKey } from './save-slots.mjs';

class StorageDouble {
  records = new Map();
  full = false;

  getItem(key) {
    return this.records.get(key) ?? null;
  }

  setItem(key, value) {
    if (this.full) throw new DOMException('Speicher voll', 'QuotaExceededError');
    this.records.set(key, value);
  }

  removeItem(key) {
    this.records.delete(key);
  }
}

const start = [garageStart];
const nextDay = { domain: 'clock', action: 'next-day' };
const operating = [...start, nextDay, nextDay, nextDay, { domain: 'swiss-export', action: 'request' }];
const mockTime = () => 1_800_000_000_000;

test('sechs Plätze und getrennte Replays nach Neustart in erfolgreicher Speicherreihenfolge', async () => {
  const storage = new StorageDouble();
  const slots = createSaveSlots(storage, mockTime);
  assert.deepEqual(slotIds, [1, 2, 3, 4, 5, 6]);
  assert.deepEqual(await slots.list(), slotIds.map(id => ({ id, status: 'empty', revision: null })));
  await assert.rejects(slots.save(7, start, 'Ungültig', null), RangeError);
  const previous = await slots.save(6, start, 'Werkstatt Alt', null);
  const latest = await slots.save(1, operating, 'Werkstatt Neu', null);
  assert.equal(latest.savedAt, previous.savedAt);
  assert.ok(latest.sequence > previous.sequence);
  const reopened = await createSaveSlots(storage, () => mockTime() - 1000).list();
  assert.deepEqual(reopened[0], latest);
  assert.deepEqual(reopened[5], previous);
  assert.equal(latest.date, latest.projection.date);
  assert.equal(latest.period, latest.date.slice(0, 7));
  assert.notEqual(latest.date, previous.date);
  assert.notDeepEqual(latest.projection.operations.orders, previous.projection.operations.orders);
  assert.deepEqual(latest.projection, (await importRun(await exportRun(operating))).projection);
  assert.deepEqual(latest.events, operating);
});

test('defekte Hüllen und ungültige V13-Nachweise lassen gültige Nachbarplätze intakt', async () => {
  const storage = new StorageDouble();
  const slots = createSaveSlots(storage, mockTime);
  const old = await slots.save(1, start, 'Werkstatt Alt', null);
  await slots.save(2, operating, 'Werkstatt Neu', null);
  const key = slotStorageKey(2);
  const { fingerprint, ...data } = JSON.parse(storage.getItem(key));
  data.run = data.run.replace('swiss-export', 'bad-export');
  storage.setItem(key, JSON.stringify({ ...data, fingerprint: await fingerprintV4Json(data) }));
  const [first, damaged] = await slots.list();
  assert.deepEqual(first, old);
  assert.equal(damaged.status, 'damaged');
  assert.ok(damaged.sequence > first.sequence);
  assert.equal(damaged.revision, (await createSaveSlots(storage).list())[1].revision);
  await assert.rejects(slots.save(2, start, 'Ersatz', null), { code: 'SLOT_CONFLICT' });

  storage.setItem(key, 'abgeschnitten');
  await assert.rejects(slots.remove(2, damaged.revision), { code: 'SLOT_CONFLICT' });
  const unreadable = (await slots.list())[1];
  assert.equal(unreadable.status, 'damaged');
  assert.equal(unreadable.sequence, null);
  const recovered = await slots.save(2, start, 'Ersatz', unreadable.revision);
  assert.equal(recovered.status, 'valid');
  assert.equal(recovered.company, 'Ersatz');
  assert.deepEqual((await slots.list())[0], old);
});

test('fehlgeschlagenes Speichern, konkurrierende Bestätigungen und Löschen', async () => {
  const storage = new StorageDouble();
  const slots = createSaveSlots(storage, mockTime);
  const original = await slots.save(3, start, 'Original', null);
  storage.full = true;
  await assert.rejects(slots.save(3, operating, 'Ersatz', original.revision), { name: 'QuotaExceededError' });
  assert.deepEqual((await slots.list())[2], original);
  storage.full = false;
  await assert.rejects(slots.save(3, [{ domain: 'clock', action: 'bad-action' }], 'Ersatz', original.revision));
  assert.deepEqual((await slots.list())[2], original);

  const otherApp = createSaveSlots(storage, mockTime);
  const competing = await Promise.allSettled([
    slots.save(3, operating, 'Ersatz A', original.revision),
    otherApp.save(3, operating, 'Ersatz B', original.revision),
  ]);
  const successes = competing.filter(row => row.status === 'fulfilled');
  const failures = competing.filter(row => row.status === 'rejected');
  assert.equal(successes.length, 1);
  assert.equal(failures[0].reason.code, 'SLOT_CONFLICT');
  const winner = successes[0].value;
  assert.equal(winner.sequence, original.sequence + 1);
  await assert.rejects(otherApp.remove(3, original.revision), { code: 'SLOT_CONFLICT' });
  assert.deepEqual((await otherApp.list())[2], winner);
  assert.deepEqual(await otherApp.remove(3, winner.revision), { id: 3, status: 'empty', revision: null });
  const recreated = await slots.save(3, operating, winner.company, null);
  assert.notEqual(recreated.revision, winner.revision);
  await assert.rejects(slots.remove(3, winner.revision), { code: 'SLOT_CONFLICT' });
});
