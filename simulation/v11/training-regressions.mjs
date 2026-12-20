import { test } from 'node:test';
import assert from 'node:assert/strict';
import { projectTraining } from './training.mjs';

test('Ausbildungsstätte und Ausbilder sind getrennte Voraussetzungen', () => {
  const events = ['site-skip', 'site-assess', 'trainer-unqualified'];
  const state = projectTraining(events);
  assert.equal(state.outcome.siteSuitable, true);
  assert.equal(state.outcome.trainerSuitable, false);
  assert.deepEqual(state.evidence.map(row => row.accepted), [false, true, false]);
  assert.deepEqual(state.actions.map(row => row.id), ['trainer-appoint']);
  assert.throws(() => projectTraining([...events, 'plan']), /nicht verfügbar/);
});

test('Lernauftrag wird zeitlich geplant, begleitet und genau einmal nachgewiesen', () => {
  const events = ['site-assess', 'trainer-appoint', 'plan'];
  assert.equal(projectTraining(events).outcome.reservedMinutes, 45);
  assert.equal(projectTraining(events).outcome.trainerMinutes, 0);
  assert.throws(() => projectTraining([...events, 'document']), /nicht verfügbar/);
  const completedEvents = [...events, 'conduct', 'document'];
  const state = projectTraining(completedEvents);
  assert.equal(state.complete, true);
  assert.equal(state.outcome.documented, true);
  assert.equal(state.outcome.learnerMinutes, 45);
  assert.equal(state.outcome.trainerMinutes, 45);
  assert.equal(state.outcome.reservedMinutes, 0);
  assert.ok(state.evidence.every(row => row.sourceUrls.length));
  assert.deepEqual(projectTraining([...completedEvents]), state);
  assert.throws(() => projectTraining([...completedEvents, 'conduct']), /nicht verfügbar/);
});
