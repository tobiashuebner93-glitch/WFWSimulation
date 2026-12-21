import assert from 'node:assert/strict';
import { createV3ProductState, planV3SyntheticSkillCourse, cancelV3SyntheticSkillCoursePlan, completeV3SyntheticSkillCourse, advanceV3ProductDate, validateV3ProductWorkdayAssignments } from '../operations/v3-product-lifecycle.js';

const state = createV3ProductState({
  runId: 't0130-training', currentDate: '2027-01-04',
  people: [{ id: 'P1', displayName: 'Mara', hoursPerDay: 8, skills: [], skillLevels: {}, qualifications: [], trainerQualified: false }],
  equipment: [], materials: [], finishedGoodsCapacity: 0, finishedGoodsUsed: 0,
  commitments: [],
});
assert.throws(() => completeV3SyntheticSkillCourse(state, { completionId: 'instant', courseId: 'synthetic-course-technical-drawing-basics', personId: 'P1' }), /scheduled training plan/);
assert.equal(state.people[0].skillLevels.technical_drawing, undefined, 'a direct click cannot unlock a skill');

const planned = planV3SyntheticSkillCourse(state, { planId: 'plan-1', courseId: 'synthetic-course-technical-drawing-basics', personId: 'P1', plannedDate: '2027-01-04' });
assert.equal(planned.people[0].skillLevels.technical_drawing, undefined, 'skill stays unavailable while the course is in progress');
assert.equal(planned.syntheticTrainingPlans[0].costBasisStatus, 'pending_A03');
assert.equal(planned.events.find(row => row.type === 'synthetic_skill_course_started').financialEffect, 'none');
assert.equal(planned.commitments.find(row => row.id === 'training-block:plan-1').hours, 8, 'training occupies the full workday');
assert.throws(() => planV3SyntheticSkillCourse(planned, { planId: 'plan-2', courseId: 'synthetic-course-technical-drawing-basics', personId: 'P1', plannedDate: '2027-01-04' }), /not enough free work capacity/);
assert.equal(validateV3ProductWorkdayAssignments(JSON.parse(JSON.stringify(planned))), true, 'in-progress training survives save/restore validation');

const nextDay = advanceV3ProductDate(planned);
assert.equal(nextDay.currentDate, '2027-01-05');
assert.equal(nextDay.people[0].skillLevels.technical_drawing, 2, 'skill becomes available only after the training day elapses');
assert.equal(nextDay.people[0].trainerQualified, false, 'a game course cannot confer trainer eligibility');
assert.equal(nextDay.syntheticTrainingCompletions[0].financialEffect, 'none');
assert.equal(nextDay.syntheticTrainingPlans[0].costBasisStatus, 'pending_A03');
assert.equal(nextDay.syntheticTrainingPlans[0].status, 'completed');
assert.equal(nextDay.commitments.find(row => row.id === 'training-block:plan-1').status, 'completed');
assert.equal(validateV3ProductWorkdayAssignments(JSON.parse(JSON.stringify(nextDay))), true, 'completed training survives save/restore validation');
assert.deepEqual(completeV3SyntheticSkillCourse(nextDay, { completionId: nextDay.syntheticTrainingCompletions[0].completionId, courseId: 'synthetic-course-technical-drawing-basics', personId: 'P1' }), nextDay, 'completion replay is idempotent');
const cancelledPlan = cancelV3SyntheticSkillCoursePlan(planned, 'plan-1', 'test-cancel');
assert.equal(cancelledPlan.people[0].skillLevels.technical_drawing, undefined, 'cancelling training cannot unlock a skill');
assert.equal(cancelledPlan.commitments.find(row => row.id === 'training-block:plan-1').status, 'cancelled');
assert.equal(validateV3ProductWorkdayAssignments(JSON.parse(JSON.stringify(cancelledPlan))), true, 'cancellation survives save/restore validation');
console.log('T-0130 training planning, capacity, completion and restore: PASS');
