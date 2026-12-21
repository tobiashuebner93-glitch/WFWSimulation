import assert from 'node:assert/strict';
import { catalog, catalogAreas, catalogCoverage, events, regularQuestions, selectedEventIds } from './catalog.mjs';

const originalRegular = 540;
assert.equal(catalog.regular.length, 810);
assert.deepEqual(catalog.regular.slice(0, originalRegular), regularQuestions);
assert.equal(catalog.events, events);
assert.equal(regularQuestions.length, originalRegular);
assert.equal(catalogAreas.length, 9);
assert.equal(catalogCoverage.length, 9);
assert.equal(new Set(catalogAreas.map(area => area.id)).size, 9);
assert.ok(catalogAreas.every(area => area.id && area.label));
const items = [...regularQuestions, ...events];
const correctKeys = 'ABCD';
assert.equal(new Set(items.map(item => item.id)).size, items.length);
for (const item of items) {
  for (const field of ['areaId', 'difficulty', 'competenceId', 'context', 'question', 'explanation', 'companyEffect', 'source', 'contentReview']) {
    assert.ok(typeof item[field] === 'string' && item[field].trim(), item.id + ' missing ' + field);
  }
  assert.ok(catalogAreas.some(area => area.id === item.areaId), item.id + ' area');
  assert.ok(['basic', 'applied', 'transfer'].includes(item.difficulty), item.id + ' tier');
  assert.ok(item.options.length >= 3 && item.options.length <= 4, item.id + ' answer length');
  assert.ok(item.options.every(option => typeof option === 'string' && option.trim()), item.id + ' all answers populated');
  assert.equal(new Set(item.options.map(option => option.trim().toLocaleLowerCase('de-DE'))).size, item.options.length, item.id + ' unique answers');
  assert.equal(correctKeys.indexOf(item.correctOption), item.correct);
  assert.ok(item.correct >= 0 && item.correct < item.options.length, item.id + ' valid key');
}
const caseKeys = events.map(event => (event.context + ' ' + event.question).toLocaleLowerCase('de-DE').replace(/\s+/g, ' '));
assert.equal(new Set(caseKeys).size, events.length, 'unique event contexts and questions');
assert.equal(selectedEventIds.length, 9);
assert.equal(new Set(selectedEventIds.map(id => events.find(event => event.id === id)?.areaId)).size, 9);
for (const event of events) {
  const keys = Object.keys(event.effects.correct);
  assert.equal(keys.length, 1, 'positive effect must touch only one metric');
  assert.deepEqual(Object.keys(event.effects.incorrect), keys, 'matched effect metric');
  assert.ok(['reputation', 'motivation', 'competence'].includes(keys[0]), 'supported effect metric');
  assert.equal(event.effects.correct[keys[0]], 0.1);
  assert.equal(event.effects.incorrect[keys[0]], -0.1);
}

for (const area of catalogCoverage) {
  assert.deepEqual(area.regular, { basic: 20, applied: 20, transfer: 20 });
  assert.equal(area.existingEvents + area.reviewedEvents + area.pendingEventReview, area.events);
  assert.equal(area.missingEvents, Math.max(50 - area.events, 0));
}
assert.equal(events.length, 450);
assert.equal(events.filter(item => item.contentReview === 'reviewed-v12').length, 400);
for (const { id: areaId } of catalogAreas) {
  assert.equal(catalogCoverage.find(area => area.areaId === areaId)?.events, 50);
}
console.log('PASS V12 catalog structure, reviewed regular-question tier counts, unique event situations, featured event coverage and effect bounds.');
console.table(catalogCoverage.map(({ areaId, events, existingEvents, pendingEventReview, missingEvents }) => ({
  areaId, events, existingEvents, pendingEventReview, missingEvents,
})));
