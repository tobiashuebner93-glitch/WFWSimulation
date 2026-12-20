import test from 'node:test';
import assert from 'node:assert/strict';
import { advanceOperations, applyOperation, createOperations, planningWorkdays } from './operations.mjs';
import { exportRun, garageStart, importRun, projectRun } from './run.mjs';

const nextDay = { domain: 'clock', action: 'next-day' };
const op = action => ({ domain: 'operations', action });
const plan = [garageStart, nextDay, nextDay, nextDay, op('order-O001-offer-value'),
  nextDay, nextDay, nextDay, op('order-O001-buy-local')];
const selected = (minutes, day) => op('order-O001-assign-E01-' + minutes + '-on-' + day);

test('V13-I04: Zwei datierte Blöcke reservieren Arbeit und laufen an den gewählten Werktagen', async () => {
  const opening = projectRun(plan);
  assert.equal(opening.day, 6);
  assert.deepEqual(planningWorkdays(opening.day), [7, 10, 11, 12, 13]);
  for (const day of [6, 8, 9, 14]) {
    assert.throws(() => projectRun([...plan, selected(60, day)]), /zukünftigen Arbeitstag/);
  }
  const dated = [...plan, selected(60, 10), selected(120, 12)];
  const day8 = projectRun([...dated, nextDay, nextDay]);
  const order = state => state.operations.orders.find(row => row.id === 'O001');
  const blocks = state => state.operations.assignments.map(row => [row.day, row.status, row.completedMinutes]);
  assert.equal(order(day8).workMinutes, 140);
  assert.deepEqual(blocks(day8), [[10, 'planned', 0], [12, 'planned', 0]]);

  const actual = projectRun([...dated, ...Array(6).fill(nextDay)]);
  assert.deepEqual(blocks(actual), [[10, 'completed', 60], [12, 'completed', 120]]);
  assert.equal(order(actual).status, 'manufactured');
  assert.equal(order(actual).manufacturedDay, 12);
  assert.equal(order(actual).workMinutes, 320);
  assert.deepEqual(actual.operations.work.filter(row => row.blockId).map(row => [row.day, row.minutes]),
    [[10, 60], [12, 120]]);
  assert.deepEqual((await importRun(await exportRun(dated))).projection, projectRun(dated));
  assert.deepEqual((await importRun(await exportRun([...dated, ...Array(6).fill(nextDay)]))).projection, actual);

  const legacy = projectRun([...plan, op('order-O001-assign-E01-60'), nextDay]);
  assert.equal(order(legacy).manufacturedDay, 7);
  assert.deepEqual(blocks(legacy), [[7, 'completed', 60]]);
});


function extendedOrder(solo) {
  const operations = createOperations({ solo });
  operations.market.demandIndex = 400;
  applyOperation(operations, 'order-request-kauf', 3);
  for (const action of ['offer', 'accept', 'buy']) applyOperation(operations, 'order-O001-' + action, 3);
  return operations;
}

test('V13-I04: Manuelle Mehrarbeit grenzt Personal und Inhaber ab und mindert nur dessen Motivation', () => {
  for (const [solo, personId, blockCount, expectedMotivation] of [[false, 'E02', 5, 65], [true, 'E01', 6, 67]]) {
    const operations = extendedOrder(solo);
    const assign = minutes => applyOperation(operations, 'order-O001-assign-' + personId + '-' + minutes + '-on-7', 3);
    for (let block = 0; block < blockCount; block++) assign(120);
    assert.throws(() => assign(60), /Tageskapazität/);
    assert.equal(operations.assignments.length, blockCount);
    for (let day = 4; day <= 8; day++) advanceOperations(operations, day);
    assert.deepEqual(advanceOperations(operations, 8), []);
    const worked = operations.work.filter(row => row.day === 7 && row.employeeId === personId);
    assert.equal(worked.length, blockCount);
    assert.ok(worked.every(row => row.blockId && row.minutes === 120));
    assert.equal(operations.people.find(person => person.id === personId).motivation, expectedMotivation);
    assert.equal(operations.notes.filter(note => note.id.startsWith('PE-INHABER-MEHRARBEIT-')).length, solo ? 1 : 0);
  }
});

test('V13-I04: Automatische Mehrtagesplanung bleibt innerhalb der Normalarbeitszeit', () => {
  const operations = extendedOrder(true);
  for (let day = 4; day <= 8; day++) {
    advanceOperations(operations, day);
    const worked = operations.work.filter(row => row.day === day && row.employeeId === 'E01');
    assert.ok(worked.every(row => !row.blockId));
    assert.ok(worked.reduce((sum, row) => sum + row.minutes, 0) <= 480);
  }
  assert.equal(operations.orders[0].workMinutes, 1280);
  assert.equal(operations.orders[0].status, 'manufactured');
  assert.equal(operations.people[0].motivation, 70);
});

class Element {
  constructor(tag) { this.tag = tag; this.children = []; this.events = {}; }
  append(...children) { this.children.push(...children); }
  replaceChildren(...children) { this.children = children; }
  addEventListener(event, callback) { this.events[event] = callback; }
  querySelectorAll(tag) { return this.walk().filter(child => child.tag === tag); }
  walk() { return [this, ...this.children.filter(row => row instanceof Element).flatMap(row => row.walk())]; }
  setAttribute() {}
  removeAttribute() {}
}

test('V13-I04: Werkstatt und Personal zeigen denselben gewählten Arbeitsblock und nur Werktage', async () => {
  const ids = Object.fromEntries(['workshopNav', 'viewBody', 'workshopStatus', 'viewTitle', 'workday']
    .map(id => [id, new Element('div')]));
  globalThis.document = { getElementById: id => ids[id], createElement: tag => new Element(tag) };
  globalThis.window = new Element('window');
  globalThis.location = { hash: '#storage' };
  await import('./ui.mjs');
  const all = () => ids.viewBody.walk();
  const file = all().find(node => node.tag === 'input' && node.type === 'file');
  file.files = [{ text: () => exportRun(plan) }];
  await file.events.change();
  location.hash = '#workshop';
  window.events.hashchange();
  const date = all().find(node => node.tag === 'select' && node.children.some(child => child.value === '10'));
  assert.deepEqual(date.children.map(row => row.value), ['7', '10', '11', '12', '13']);
  date.value = '10';
  const minutes = all().find(node => node.tag === 'select' && node.children.some(child => child.value === '120'));
  minutes.value = '120';
  all().find(node => node.textContent === 'Arbeitsblock zum Termin einplanen').events.click();
  const block = () => all().find(node => node.id?.startsWith('proof-PL-'));
  assert.match(block().textContent, /2027-01-11.*120 min.*geplant/);
  const proofId = block().id;
  location.hash = '#personnel';
  window.events.hashchange();
  assert.equal(block().id, proofId);
});
