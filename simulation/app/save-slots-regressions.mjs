import test from 'node:test';
import assert from 'node:assert/strict';
import { fingerprintV4Json } from '../accounting/v4-run-save.js';
import { exportRun, garageStart, importRun } from '../game/run.mjs';
import { createBackup, readBackup, createSaveSlots, slotIds, slotStorageKey } from './save-slots.mjs';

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

test('Inkompatible Spielstände bleiben bei Laden, Import, Überschreiben und Löschen geschützt', async () => {
  const storage = new StorageDouble();
  const slots = createSaveSlots(storage, mockTime);
  const valid = await slots.save(1, start, 'Werkstatt', null);
  const { fingerprint, ...slot } = JSON.parse(valid.revision);
  const { integrityFingerprint, ...run } = JSON.parse(slot.run);
  for (const [changes, code] of [
    [{ rulesVersion: 'Fremde Version' }, 'RUN_VERSION_MISMATCH'],
    [{ resultFingerprint: 'sha256:' + '0'.repeat(64) }, 'RUN_REPLAY_MISMATCH'],
  ]) {
    const payload = { ...run, ...changes };
    const text = JSON.stringify({ ...payload, integrityFingerprint: await fingerprintV4Json(payload) });
    const data = { ...slot, run: text };
    const raw = JSON.stringify({ ...data, fingerprint: await fingerprintV4Json(data) });
    storage.setItem(slotStorageKey(1), raw);
    const [row] = await slots.list();
    assert.equal(row.status, 'incompatible');
    assert.equal(row.revision, raw);
    assert.equal(row.sequence, valid.sequence);
    assert.equal(row.projection, undefined);
    const backup = { format: 'gruenderkurs.backup.v2', company: slot.company, run: text };
    await assert.rejects(readBackup(JSON.stringify({ ...backup, fingerprint: await fingerprintV4Json(backup) })), { code });
    await assert.rejects(slots.remove(1, valid.revision), { code: 'SLOT_CONFLICT' });
    await assert.rejects(slots.remove(1, raw), { code: 'SLOT_INCOMPATIBLE' });
    await assert.rejects(slots.save(1, start, 'Ersatz', raw), { code: 'SLOT_INCOMPATIBLE' });
    assert.equal(storage.getItem(slotStorageKey(1)), raw);
    storage.setItem(slotStorageKey(1), JSON.stringify({ ...data, fingerprint }));
    assert.equal((await slots.list())[0].status, 'damaged');
  }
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

test('Sicherung v2 bindet Firmenname und Spielstand, ältere Formate bleiben lesbar', async () => {
  const events = [garageStart];
  await assert.rejects(createBackup('A'.repeat(101), events), /100 Zeichen/);
  const raw = await createBackup('Müller & Söhne', events);
  const data = JSON.parse(raw);
  const restored = await readBackup(raw);
  assert.equal(restored.company, 'Müller & Söhne');
  assert.deepEqual(restored.events, events);
  await assert.rejects(readBackup(JSON.stringify({ ...data, company: 'Fremd' })));
  await assert.rejects(readBackup(JSON.stringify({ ...data, run: '{}' })));
  const legacy = { format: 'gruenderkurs.backup.v1', company: 'Fremd', run: data.run };
  assert.equal((await readBackup(JSON.stringify(legacy))).company, undefined);
  assert.deepEqual((await readBackup(await exportRun(events))).events, events);
});

test('Doppelte Übernahme in getrennte Speicher erzeugt keine weiteren Buchungen', async () => {
  const events = [...operating];
  const backup = await createBackup('Werkstatt Nord', events);
  const expected = await readBackup(backup);
  for (const storage of [new StorageDouble(), new StorageDouble()]) {
    const slots = createSaveSlots(storage, mockTime);
    const previous = await slots.save(1, start, 'Alt', null);
    const imported = await slots.save(6, expected.events, expected.company, null);
    const again = await readBackup(backup);
    await slots.save(6, again.events, again.company, imported.revision);
    const reopened = await createSaveSlots(storage).list();
    assert.deepEqual(reopened[0], previous);
    assert.deepEqual(reopened[5].projection, expected.projection);
    assert.deepEqual(reopened[5].events, events);
    const bookings = reopened[5].projection.finance.evidence.map(entry => entry.id);
    assert.ok(bookings.length);
    assert.equal(new Set(bookings).size, bookings.length);
  }
});

test('Übernahme bei vollem Speicher bewahrt Quellstand und vorhandenen Zielplatz', async () => {
  const storage = new StorageDouble();
  const slots = createSaveSlots(storage, mockTime);
  const previous = await slots.save(4, start, 'Alt', null);
  const backup = await readBackup(await createBackup('Werkstatt Nord', operating));
  const before = new Map(storage.records);
  storage.full = true;
  for (const [id, revision] of [[4, previous.revision], [6, null]]) {
    await assert.rejects(slots.save(id, backup.events, backup.company, revision), { name: 'QuotaExceededError' });
    assert.deepEqual(storage.records, before);
  }
  assert.deepEqual((await createSaveSlots(storage).list())[3], previous);
});
