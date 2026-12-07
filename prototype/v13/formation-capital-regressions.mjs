import test from 'node:test';
import assert from 'node:assert/strict';
import { assessFormationCapital } from './formation-capital.mjs';

test('UG mit einem Geschäftsanteil prüft volle Bareinzahlung und den Kapitalbereich', () => {
  assert.deepEqual(assessFormationCapital('ug', 1000, 99999),
    { minimumPaidCents: 100000, missingCents: 1, outstandingCents: 1 });
  assert.equal(assessFormationCapital('ug', 1, 100).missingCents, 0);
  assert.throws(() => assessFormationCapital('ug', 25000, 2500000), /unter 25.000/);
});

test('GmbH trennt Stammkapital, Mindesteinzahlung und ausstehende Einlage', () => {
  assert.deepEqual(assessFormationCapital('gmbh', 25000, 1250000),
    { minimumPaidCents: 1250000, missingCents: 0, outstandingCents: 1250000 });
  assert.equal(assessFormationCapital('gmbh', 60000, 1499999).missingCents, 1);
  assert.throws(() => assessFormationCapital('gmbh', 24999, 1250000), /mindestens 25.000/);
  assert.throws(() => assessFormationCapital('gmbh', 25000, 2500001), /zwischen null und Stammkapital/);
});
