import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createV3ProductState, planV3PersonnelAbsence, cancelV3PersonnelAbsence, planV3SyntheticSkillCourse, advanceV3ProductDate, validateV3ProductWorkdayAssignments } from '../operations/v3-product-lifecycle.js';

let state = createV3ProductState({ runId:'t0132-absence', currentDate:'2027-01-04', people:[{id:'P1',displayName:'Mara',hoursPerDay:8,skills:[],skillLevels:{},qualifications:[]}], equipment:[], materials:[], finishedGoodsCapacity:0, finishedGoodsUsed:0, commitments:[] });
state = planV3PersonnelAbsence(state,{absenceId:'leave-1',personId:'P1',date:'2027-01-05',absenceType:'vacation'});
assert.equal(state.commitments.find(row=>row.kind==='personnel_absence').hours,8,'planned leave reserves the full day capacity');
state = advanceV3ProductDate(state);
assert.equal(state.currentDate,'2027-01-05');
assert.throws(()=>planV3SyntheticSkillCourse(state,{planId:'course-on-leave',courseId:'synthetic-course-technical-drawing-basics',personId:'P1',plannedDate:'2027-01-05'}),/not enough free work capacity/);
assert.equal(validateV3ProductWorkdayAssignments(JSON.parse(JSON.stringify(state))),true,'planned absence survives save/restore');
state=cancelV3PersonnelAbsence(state,'leave-1');
assert.equal(state.commitments.find(row=>row.kind==='personnel_absence').status,'cancelled','cancellation releases capacity');
state=planV3SyntheticSkillCourse(state,{planId:'course-after-cancel',courseId:'synthetic-course-technical-drawing-basics',personId:'P1',plannedDate:'2027-01-05'});
state=advanceV3ProductDate(state);
assert.equal(state.currentDate,'2027-01-06');
state=planV3PersonnelAbsence(state,{absenceId:'leave-2',personId:'P1',date:'2027-01-07',absenceType:'illness'});
state=advanceV3ProductDate(state);
assert.equal(state.currentDate,'2027-01-07');
state=advanceV3ProductDate(state);
assert.equal(state.personnelAbsences.find(row=>row.absenceId==='leave-2').status,'completed','absence is closed after its scheduled day');
const completedAbsence = state.events.find(row=>row.type==='personnel_absence_completed'&&row.absenceId==='leave-2');
assert.ok(completedAbsence);
assert.equal(completedAbsence.payrollEffect,'none');
assert.equal(completedAbsence.leaveEntitlementEffect,'none');
assert.equal(validateV3ProductWorkdayAssignments(JSON.parse(JSON.stringify(state))),true,'completed absence and its audit evidence survive restore');
console.log('T-0132 personnel absence capacity planning, cancellation and restore: PASS');
const ui = await readFile(new URL('../economy/run.js', import.meta.url), 'utf8');
const css = await readFile(new URL('../economy/run.css', import.meta.url), 'utf8');
function cssMediaBody(source, marker) {
  const start = source.indexOf(marker);
  assert.notEqual(start, -1, `missing responsive rule ${marker}`);
  const open = source.indexOf('{', start);
  let depth = 0;
  for (let index = open; index < source.length; index += 1) {
    if (source[index] === '{') depth += 1;
    if (source[index] === '}') {
      depth -= 1;
      if (depth === 0) return source.slice(open + 1, index);
    }
  }
  assert.fail(`unterminated responsive rule ${marker}`);
}
const phoneRules = cssMediaBody(css, '@media(max-width:700px)');
assert.match(phoneRules, /\.form-grid,\.grid\{grid-template-columns:1fr\}/, 'personnel forms collapse to one column on phones');
assert.match(phoneRules, /\.primary\{width:100%\}/, 'primary actions remain full-width and reachable on phones');
const helpRules = cssMediaBody(css, '@media(max-width:700px){.offer-learning-help');
assert.match(helpRules, /\.offer-learning-help dl\{grid-template-columns:1fr\}/, 'cost explanations collapse to a readable phone layout');
assert.match(css, /\.material-supply li\{[^}]*overflow-wrap:anywhere/, 'long material names may wrap instead of forcing horizontal overflow');
assert.match(css, /@media\(min-width:701px\) and \(max-width:850px\)/, 'tablet navigation has an explicit compact-layout breakpoint');
assert.match(ui, /personnel-absence-form/);
assert.match(ui, /personnel-absence-cancel-form/);
assert.match(ui, /Planungsmarker berechnen weder Urlaubsverbrauch noch Urlaubsanspruch/);
assert.match(ui, /Krankheitsnachweis oder Meldepflicht/);
assert.match(ui, /Entgeltfortzahlung oder Lohnlauf/);
assert.match(ui, /vergangener Planungstag/);
console.log('T-0132 personnel view and user-facing scope labels: PASS');

