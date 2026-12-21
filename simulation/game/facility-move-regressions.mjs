import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FACILITIES } from '../operations/facility-catalog.js';
import { exportRun, garageStart, importRun, projectRun } from './run.mjs';

const day = { domain: 'clock', action: 'next-day' };
const rent = id => ({ domain: 'operations', action: 'machine-rent-' + id });

test('V13-I02: gemeinsamer Standortkatalog und Mietwechsel wirken nach Monatsbeginn einmalig', async () => {
  const opening = [garageStart];
  assert.equal(FACILITIES.filter(site => site.tenureOptions.includes('rent')).length, 10);
  assert.equal(FACILITIES.filter(site => site.tenureOptions.includes('purchase')).length, 10);
  assert.throws(() => projectRun([...opening, rent('site-11')]), /Mietobjekt/);
  const target = FACILITIES.find(row => row.id === 'site-3');
  const pending = [...opening, rent(target.id)];
  assert.equal(projectRun(pending).operations.premises.name, 'Mietgarage Altstadt');
  assert.throws(() => projectRun([...pending, rent('site-4')]), /Mietobjekt/);
  const feb = projectRun([...pending, ...Array(31).fill(day)]);
  assert.equal(feb.operations.premises.name, target.name);
  assert.equal(feb.operations.premises.area, target.workshop);
  assert.equal(feb.operations.inventory.capacity, target.warehouse * 4);
  assert.ok(feb.operations.premises.demandFactor < 1);
  assert.equal(feb.effects.find(row => row.id === 'MIETE:2027-01').amount, 63800);
  const observed = [...pending, ...Array(59).fill(day)];
  const march = projectRun(observed);
  const febRent = march.effects.filter(row => row.id === 'MIETE:2027-02');
  assert.equal(febRent.length, 1);
  assert.equal(febRent[0].amount, target.rent * 100);
  assert.equal(febRent[0].layoutId, 'SITE-3-LAYOUT-1');
  assert.ok(march.closes.every(row => row.reconciliation === 'PASS'));
  assert.deepEqual((await importRun(await exportRun(observed))).projection, march);
});


test('V13-I02: Rückumzug in die Garage sperrt den CNC-Optionskauf vor Bank- und Anlagenbuchung', () => {
  const events = JSON.parse(readFileSync(new URL('./annual-workload.json', import.meta.url), 'utf8'));
  const rental = events.findIndex(event => event.action === 'machine-rent-mill');
  assert.ok(rental > 0);
  const lease = action => ({ domain: 'cnc-lease', action });
  events.splice(rental, 1, rent('site-1'), lease('start'));
  const duringLease = projectRun(events);
  assert.equal(duringLease.operations.premises.name, 'Werkstatt Sendling');
  events.push(...Array(duringLease.millLease.optionDay - duringLease.day).fill(day));
  const optionDay = projectRun(events);
  assert.equal(optionDay.operations.premises.name, 'Mietgarage Altstadt');
  assert.equal(optionDay.millLease.status, 'option');
  assert.throws(() => projectRun([...events, lease('exercise')]), /Platz für die CNC/);
  const returned = projectRun([...events, lease('return')]);
  assert.deepEqual(returned.balances, optionDay.balances);
  assert.deepEqual(returned.effects, optionDay.effects);
});
