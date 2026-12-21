import test from 'node:test';
import assert from 'node:assert/strict';

class Element {
  constructor(tag) { this.tag = tag; this.children = []; this.events = {}; }
  set href(value) { this.hash = value; }
  set textContent(value) { this.text = value; this.children = []; }
  get textContent() { return this.text ?? ''; }
  append(...children) { this.children.push(...children); }
  prepend(...children) { this.children.unshift(...children); }
  replaceChildren(...children) { this.children = children; }
  addEventListener(event, callback) { this.events[event] = callback; }
  querySelectorAll(tag) { return this.walk().filter(child => child.tag === tag); }
  walk() { return [this, ...this.children.filter(child => child instanceof Element).flatMap(child => child.walk())]; }
  setAttribute() {}
  removeAttribute() {}
  focus() { globalThis.focused = this.id; }
  scrollIntoView() {}
}

test('Prüfungsoberfläche übernimmt Entwürfe bei Zeitablauf und verlinkt den geöffneten Beleg', async () => {
  const ids = Object.fromEntries(['workshopNav', 'viewBody', 'workshopStatus', 'viewTitle', 'workday']
    .map(id => [id, new Element('div')]));
  globalThis.document = {
    getElementById: id => ids[id] ?? Object.values(ids).flatMap(el => el.walk()).find(el => el.id === id),
    createElement: tag => new Element(tag),
  };
  globalThis.window = new Element('window');
  globalThis.location = { hash: '' };
  await import('./ui.mjs');
  const visit = route => { location.hash = '#' + route; window.events.hashchange(); };
  const find = (tag, pattern = /.*/) => ids.viewBody.walk().find(el => el.tag === tag && pattern.test(el.textContent));
  visit('exam');
  find('button', /beginnen/).events.click();
  const amount = find('input');
  amount.value = '20';
  amount.events.input();
  const proof = find('select');
  proof.value = 'W-A1';
  proof.events.input();
  visit('debrief');
  assert.ok(find('p', /erscheint nach der Abgabe/));
  visit('exam');
  for (let minute = 0; minute < 5; minute++) find('button', /Übungsminute/).events.click();
  visit('debrief:W-A1');
  assert.ok(find('p', /4 automatisch ermittelte Punkte von 4/));
  assert.equal(globalThis.focused, 'proof-W-A1');
  for (const route of ['cases','exam','catalog','framework','debrief','save']) {
    visit(route);
    assert.ok(ids.viewBody.children.length, route);
  }
  visit('framework');
  const eventLink = find('a', /Zugeordnetes Lernereignis/);
  eventLink.events.click();
  visit(eventLink.hash.slice(1));
  assert.ok(globalThis.focused.startsWith('proof-V12-EVT-V11-'));
  visit('study');
  const [subject, tier] = ids.viewBody.walk().filter(el => el.tag === 'select');
  assert.equal(subject.children.length, 10);
  assert.equal(tier.children.length, 4);
  subject.value = 'marketing-vertrieb';
  tier.value = 'transfer';
  find('button', /Fehlerschwerpunkte/).events.click();
  const questionCard = ids.viewBody.children[0];
  assert.ok(questionCard.children[1].textContent);
  questionCard.children[2].children[0].events.click();
  assert.ok(find('h3', /Richtig|Lösung prüfen/));
});
