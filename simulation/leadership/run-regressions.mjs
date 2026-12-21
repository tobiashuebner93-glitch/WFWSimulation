import test from 'node:test';
import assert from 'node:assert/strict';
import { projectRun, exportRun, importRun } from './run.mjs';

const team = (...actions) => actions.map(action => ({ domain: 'team', action }));
const training = (...actions) => actions.map(action => ({ domain: 'training', action }));
const learning = (...actions) => actions.map(action => ({ domain: 'learning', action }));
const course = training('site-assess', 'trainer-appoint', 'plan', 'conduct', 'document');
const normal = team('team-standard', 'handover-structured');
const alternative = team('team-mixed', 'handover-oral');

async function restore(events) {
  const projection = projectRun(events);
  const loaded = await importRun(await exportRun(events));
  assert.deepEqual(loaded.events, events);
  assert.deepEqual(loaded.projection, projection);
  return projection;
}

test('Betriebsverlauf: Übergabe, Mitarbeitergespräch und Ausbildungsnachweis im gemeinsamen Save', async () => {
  const state = await restore([...normal, ...team('observe', 'prepare', 'talk-feedback', 'advance', 'advance', 'follow-up'), ...course]);
  assert.equal(state.training.outcome.complete, true);
  assert.ok(state.team.views.talk.evidence.length >= 2);
});

test('Betriebsverlauf: alternatives Team, Konflikt und nachgeprüfte Förderung', async () => {
  const state = await restore([...alternative, ...team('hear', 'mediate', 'settle', 'development-mentoring',
    'advance', 'advance', 'development-verify')]);
  assert.ok(state.team.views.conflict.evidence.length >= 2);
  assert.ok(state.team.views.development.evidence.length >= 2);
});

test('Betriebsverlauf: Projektentscheidung mit dokumentierter Umsetzung und separatem Eignungsversuch', async () => {
  const state = await restore([...normal, ...team('agenda', 'compare', 'minutes', 'present-board', 'project-execute'),
    ...training('site-skip'), ...course]);
  assert.ok(state.team.views.project.evidence.length >= 2);
  assert.equal(state.training.evidence.find(row => row.id === 'site-skip').accepted, false);
  assert.equal(state.training.outcome.documented, true);
});

const invalid = [
  ['Gespräch ohne Vorbereitung', [...normal, ...team('observe')], team('talk-feedback')],
  ['Folgetermin ohne verstrichene Zeit', [...normal, ...team('observe', 'prepare', 'talk-feedback')], team('follow-up')],
  ['Fördernachweis ohne Übungszeit', [...normal, ...team('development-mentoring')], team('development-verify')],
  ['Projektfreigabe ohne Protokoll', [...normal, ...team('agenda', 'compare')], team('present-board')],
  ['Lernauftrag ohne ausbildende Person', training('site-assess', 'trainer-unqualified'), training('plan')],
  ['Doppelter Ausbildungsnachweis', course, training('document')],
];
for (const [title, base, extra] of invalid) {
  test(title, () => {
    const before = projectRun(base);
    assert.throws(() => projectRun([...base, ...extra]));
    assert.deepEqual(projectRun(base), before);
  });
}
test('Beschädigter gemeinsamer Spielstand wird verworfen', async () => {
  const data = JSON.parse(await exportRun([...normal, ...course]));
  data.events[0].action = 'team-mixed';
  await assert.rejects(() => importRun(JSON.stringify(data)));
});
