import { test } from 'node:test';
import assert from 'node:assert/strict';
import { organizationCases, organizationEvent as event, projectOrganization as project } from './organization.mjs';

const allTasks = ['prepare', 'machine', 'check'];
const completeTask = id => ['assign-' + id, 'approve-' + id, 'complete-' + id];
const played = (id, actions) => project(id, actions.map(event));

for (const variant of ['central', 'distributed']) {
  test('M2 · ' + variant + ' routes the same order through three authorized tasks', () => {
    const prefix = [variant, 'report-absence', 'wrong-approval', ...completeTask('prepare')];
    const pending = played('organization', prefix);
    assert.deepEqual(pending.actions.map(row => row.id), ['activate-backup']);
    const events = [...prefix, 'activate-backup', ...completeTask('machine'), ...completeTask('check')];
    const result = played('organization', events);
    assert.equal(result.complete, true);
    assert.deepEqual(result.completed, allTasks);
    assert.equal(result.tasks[1].owner, 'machinist');
    assert.equal(result.tasks[1].deputy, 'deputy');
    assert.match(result.tasks[1].assignedTo, /Lina/);
    assert.equal(result.tasks.every(task => task.owner && task.competence && task.deputy && task.approver && task.deputyApprover), true);
    assert.equal(result.evidence.filter(row => row.id === 'SPERRE-620').length, 1);
    assert.equal(result.evidence.filter(row => row.id === 'SO-620').length, 1);
    const approvals = result.evidence.filter(row => row.id.startsWith('FR-620-'));
    assert.deepEqual(approvals.map(row => row.detail.split(' · ')[0]),
      variant === 'central' ? ['Mara', 'Mara', 'Mara'] : ['Nina', 'Lina', 'Sam']);
    assert.equal(result.evidence.every(row => row.id && row.title && row.detail), true);
    assert.deepEqual(project('organization', JSON.parse(JSON.stringify(events.map(event)))), result);
  });
}

test('M2 · wrong approver leaves the task unapproved, replay cannot skip the absence or deputy', () => {
  const beginning = ['central', 'report-absence'];
  const before = played('organization', beginning);
  const after = played('organization', [...beginning, 'wrong-approval']);
  assert.deepEqual(after.approved, []);
  assert.deepEqual(after.tasks, before.tasks);
  assert.throws(() => played('organization', [...beginning, 'approve-prepare']), /nicht zulässig/);
  assert.throws(() => played('organization', [...beginning, ...completeTask('prepare'), 'assign-machine']), /nicht zulässig/);
  assert.throws(() => played('organization', [...beginning, 'wrong-approval', 'wrong-approval']), /nicht zulässig/);
  assert.throws(() => project('organization', [{ actionId: 'central', actor: 'admin' }]), /nicht zulässig/);
});

test('M3 · delegation and feedback each have two tangible, divergent outcomes', () => {
  const successful = played('delegation', ['delegate-skilled']);
  const denied = played('delegation', ['delegate-unskilled']);
  assert.deepEqual([successful.responsible, successful.followUpDate, successful.delegationRecorded],
    ['scheduler', '2027-05-04', true]);
  assert.deepEqual([denied.responsible, denied.followUpDate, denied.delegationRecorded], [null, null, false]);
  assert.deepEqual([successful.evidence[0].id, denied.evidence[0].id], ['DE-621', 'DE-SPERRE-621']);
  const specific = played('feedback', ['feedback-specific']);
  const vague = played('feedback', ['feedback-vague']);
  assert.equal(specific.feedbackDocumented, true);
  assert.equal(vague.feedbackDocumented, false);
  assert.equal(specific.checksOutstanding, 3);
  assert.equal(vague.checksOutstanding, 3);
  assert.deepEqual([specific.evidence[0].id, vague.evidence[0].id], ['FB-622', 'FB-OFFEN-622']);
});

test('M3 · course books capacity and cost once; competency appears only after attendance and proof', () => {
  const baseline = played('training', []);
  const booked = played('training', ['book-course']);
  const attended = played('training', ['book-course', 'advance-training']);
  const finished = played('training', ['book-course', 'advance-training', 'certify-training']);
  const deferred = played('training', ['defer-course']);

  for (const state of [baseline, booked, attended, deferred]) {
    assert.deepEqual(state.competencies, ['Materialtransport']);
  }
  for (const state of [booked, attended, finished]) {
    assert.equal(state.trainingCostsCents, 18000);
    assert.equal(state.blockedMinutes, 240);
    assert.deepEqual(state.reservations.map(row => [row.date, row.minutes]), [['2027-05-03', 120], ['2027-05-04', 120]]);
  }
  assert.equal(finished.complete, true);
  assert.equal(finished.competencies[1], 'Maßprüfung (interner Szenarionachweis)');
  assert.deepEqual(finished.evidence.map(row => row.id), ['BU-623', 'TE-623', 'KN-623']);
  assert.equal(deferred.complete, true);
  assert.equal(deferred.trainingCostsCents, 0);
  assert.equal(deferred.blockedMinutes, 0);
  assert.throws(() => played('training', ['book-course', 'certify-training']), /nicht zulässig/);
  assert.throws(() => played('training', ['book-course', 'book-course']), /nicht zulässig/);
  assert.throws(() => played('training', ['book-course', 'advance-training', 'certify-training', 'certify-training']), /nicht zulässig/);
});

test('all four lessons use unique keyed cases and traceable competency sources', () => {
  assert.deepEqual(organizationCases.map(row => row.id), ['organization', 'delegation', 'feedback', 'training']);
  assert.equal(new Set(organizationCases.map(row => row.reference)).size, 4);
  assert.ok(organizationCases.every(row => row.source.startsWith('https://www.gesetze-im-internet.de/')));
  assert.throws(() => project('unknown', []), /Unbekannter/);
});
