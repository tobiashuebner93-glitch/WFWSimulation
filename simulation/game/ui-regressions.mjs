import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { exportRun, garageStart, importRun, projectRun } from './run.mjs';
import { catalog, catalogAreas } from '../learning/catalog.mjs';

class Node {
  constructor(tag) { this.tag = tag; this.children = []; this.events = {}; }
  set href(value) { this.hash = value; }
  set textContent(value) { this.text = value; this.children = []; }
  get textContent() { return this.text ?? ''; }
  append(...children) { this.children.push(...children); }
  replaceChildren(...children) { this.children = children; }
  addEventListener(event, callback) { this.events[event] = callback; }
  querySelectorAll(tag) { return this.walk().filter(child => child.tag === tag); }
  walk() { return [this, ...this.children.filter(child => child instanceof Node).flatMap(child => child.walk())]; }
  click() { if (this.tag === "a") globalThis.testDownload = this.hash; }
  focus() { globalThis.focused = this.id; }
  scrollIntoView() {}
  setAttribute() {}
  removeAttribute() {}
}

test('Eine gemeinsame Navigation verbindet Auftrag, Lager, Finanzen und Prüfungsentwurf', async () => {
  const ids = Object.fromEntries(['workshopNav', 'viewBody', 'workshopStatus', 'viewTitle', 'workday']
    .map(id => [id, new Node('div')]));
  globalThis.document = { getElementById: id => ids[id] ?? Object.values(ids).flatMap(el => el.walk()).find(el => el.id === id), createElement: tag => new Node(tag) };
  globalThis.window = new Node('window');
  globalThis.location = { hash: '' };
  const { connectWorkshop } = await import('./ui.mjs');
  const visit = route => { location.hash = '#' + route; window.events.hashchange(); };
  const button = regex => ids.viewBody.walk().find(el => el.tag === 'button' && regex.test(el.textContent));
  visit('market');
  assert.ok(ids.viewBody.walk().some(el => /Dispozins 8,15 % p\.a\./.test(el.textContent)));
  visit('dashboard');
  const dailyPanel = () => ids.viewBody.children.find(article => article.children.some(el => el.textContent === 'Tagesfragen'));
  assert.ok(dailyPanel().walk().some(el => el.textContent === '0 von 5 heute beantwortet'));
  dailyPanel().walk().find(el => el.tag === 'button').events.click();
  assert.ok(dailyPanel().walk().some(el => el.textContent === '1 von 5 heute beantwortet'));
  visit('storage');
  globalThis.confirm = () => true;
  button(/Neuen Betrieb starten/).events.click();
  visit('orders');
  for (let day = 0; day < 3; day++) button(/Nächsten Tag/).events.click();
  visit('mail');
  assert.ok(ids.viewBody.walk().some(el => el.tag === 'strong' && el.textContent.includes('Roth')));
  button(/Als gelesen/).events.click();
  assert.ok(ids.viewBody.walk().some(el => el.tag === 'span' && el.textContent.includes('Roth')));
  visit('orders:O001');
  const terms = ids.viewBody.querySelectorAll('select').find(field => field.children.some(option => option.value === 'extended'));
  assert.equal(terms.children[0].textContent, '14 Kalendertage');
  terms.value = 'extended';
  button(/O001.*10 % Preisnachlass/).events.click();
  assert.ok(ids.viewBody.walk().some(el => /Angebot AN-O001.*Zahlungsziel 30 Kalendertage/.test(el.textContent)));
  for (let day = 0; day < 3; day++) button(/Nächsten Tag/).events.click();
  visit('purchasing');
  const compare = button(/^Vertretung prüfen$/);
  assert.ok(compare);
  ids.viewBody.querySelectorAll('select').find(field => field.children.some(option => option.value === 'ag-aussen')).value = 'ag-aussen';
  const dateBeforeComparison = ids.workday.textContent;
  compare.events.click();
  assert.ok(ids.viewBody.walk().some(el => /Bestellung möglich.*dokumentierte Gesamtvertretung/.test(el.textContent)));
  assert.ok(ids.viewBody.walk().some(el => /Bestellung gesperrt.*Einzelvertretung/.test(el.textContent)));
  assert.equal(ids.workday.textContent, dateBeforeComparison);
  visit('orders:O001');
  button(/O001.*Material beim Lieferanten/).events.click();
  button(/O001.*60 min zuweisen/).events.click();
  const workBlock = () => ids.viewBody.walk().find(el => el.id?.startsWith('proof-PL-'));
  visit('workshop:O001');
  const block = workBlock();
  assert.ok(block?.textContent.includes('geplant'));
  visit('personnel');
  assert.equal(workBlock()?.id, block.id);
  assert.equal(workBlock()?.textContent, block.textContent);
  visit('orders:O001');
  for (let day = 0; day < 3; day++) button(/Nächsten Tag/).events.click();
  visit('workshop:O001');
  assert.equal(workBlock()?.id, block.id);
  assert.ok(workBlock()?.textContent.includes('erledigt'));
  visit('orders:O001');
  assert.ok(ids.viewBody.walk().some(el => el.hash === '#finance:O001'));
  visit('inventory');
  assert.ok(ids.viewBody.walk().some(el => el.textContent.includes('L-O001-receipt')));
  visit('finance:O001');
  assert.ok(ids.viewBody.walk().some(el => el.id === 'proof-O001:purchase-receipt'));
  const receiptLink = ids.viewBody.walk().find(el => el.hash === '#inventory:L-O001-receipt');
  assert.ok(receiptLink);
  visit(receiptLink.hash.slice(1));
  assert.equal(globalThis.focused, 'proof-L-O001-receipt');
  for (const route of ['dashboard', 'workshop:O001', 'personnel', 'products', 'market', 'learning:O001', 'examination', 'storage']) {
    visit(route);
    assert.ok(ids.viewBody.children.length >= 2, route);
  }
  visit('learning:O001');
  assert.equal(catalog.regular.length, 810);
  assert.equal(catalog.events.length, 450);
  assert.ok(ids.viewBody.walk().some(el => el.textContent === '810 Fragen · 450 Lernereignisse'));
  const catalogSelects = ids.viewBody.querySelectorAll('select');
  const eventSubject = catalogSelects.at(-1);
  assert.deepEqual(eventSubject.children.map(option => option.value), catalogAreas.map(area => area.id));
  for (const area of catalogAreas) {
    eventSubject.value = area.id;
    eventSubject.events.change();
    const expected = catalog.events.filter(event => event.areaId === area.id);
    assert.ok(expected.length > 0);
    assert.deepEqual(ids.viewBody.querySelectorAll('details').map(item => item.children[0].textContent),
      expected.map(event => event.question));
  }
  assert.ok(ids.viewBody.walk().some(el => el.hash === '#examination' && /WBQ.*HQ/.test(el.textContent)));
  const [subject, tier, mode] = catalogSelects;
  subject.value = catalogAreas[0].id;
  tier.value = 'basic';
  mode.value = 'transfer';
  mode.events.change();
  assert.equal(tier.disabled, true);
  assert.equal(tier.value, 'transfer');
  button(/Nächste Lernfrage/).events.click();
  const question = catalog.regular.find(item => item.areaId === subject.value && item.difficulty === 'transfer');
  assert.ok(ids.viewBody.walk().some(el => el.textContent === question.question));
  button(new RegExp('^' + question.options[question.correct].replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$')).events.click();
  assert.ok(ids.viewBody.walk().some(el => el.textContent === 'Richtig. ' + question.explanation));
  const drawLogistics = modeValue => {
    const [subjectSelect, tierSelect, modeSelect] = ids.viewBody.querySelectorAll('select');
    subjectSelect.value = 'logistik';
    tierSelect.value = 'applied';
    modeSelect.value = modeValue;
    modeSelect.events.change();
    assert.equal(tierSelect.disabled, false);
    button(/Nächste Lernfrage/).events.click();
  };
  const logistics = catalog.regular.filter(item => item.areaId === 'logistik' && item.difficulty === 'applied');
  const first = logistics[0];
  drawLogistics('rotation');
  assert.ok(ids.viewBody.walk().some(el => el.textContent === first.question));
  const wrongAnswer = first.options[(first.correct + 1) % first.options.length];
  ids.viewBody.walk().find(el => el.tag === 'button' && el.textContent === wrongAnswer).events.click();
  drawLogistics('weakness');
  const repeat = logistics.slice(1).find(item => item.competenceId === first.competenceId);
  assert.ok(ids.viewBody.walk().some(el => el.textContent === repeat.question));
  const proofButtons = id => ids.viewBody.walk().find(el => el.id === 'proof-' + id)
    .walk().filter(el => el.tag === 'button');
  assert.match(proofButtons('AV-O001')[1].textContent, /freigegebene Angebotsfassung/);
  const receiptChoices = proofButtons('O001:purchase-receipt').map(el => el.textContent);
  assert.match(receiptChoices[1], /Physischer Materialzugang/);
  visit('inventory');
  visit('learning:O001');
  assert.deepEqual(proofButtons('O001:purchase-receipt').map(el => el.textContent), receiptChoices);
  proofButtons('O001:purchase-receipt')[1].events.click();
  const receiptFeedback = ids.viewBody.walk().find(el => el.id === 'proof-O001:purchase-receipt');
  assert.ok(receiptFeedback.walk().some(el => el.textContent.startsWith('Richtig.')));
  proofButtons('O001:supplier-invoice')[0].events.click();
  const invoiceFeedback = ids.viewBody.walk().find(el => el.id === 'proof-O001:supplier-invoice');
  assert.ok(invoiceFeedback.walk().some(el => el.textContent.startsWith('Prüfe den Beleg.')));

  visit('orders:O001');
  button(/Qualitätsprotokoll/).events.click();
  button(/Versandblock/).events.click();
  for (let day = 0; day < 5; day++) button(/Nächsten Tag/).events.click();
  button(/Kundenrechnung stellen/).events.click();
  visit('learning:O001');
  const stop = ids.viewBody.children.find(el => el.walk().some(sub => sub.textContent.includes('Offenes Lernereignis · O001')));
  const stopChoices = stop.walk().filter(el => el.tag === 'button');
  assert.match(stopChoices[2].textContent, /Der Beleg eröffnet eine Forderung/);
  stopChoices[2].events.click();
  visit('orders:O001');
  assert.ok(ids.viewBody.walk().some(el => /Rechnung R-O001 · vom 2027-01-\d{2}.*fällig 2027-02-\d{2}/.test(el.textContent)));
  assert.ok(!ids.viewBody.walk().some(el => el.textContent.startsWith('Zahlung eingegangen am')));
  assert.equal(button(/vereinbarte Rücknahme zur Prüfung/), undefined);
  button(/Kundenvereinbarung zur Prüfrücknahme dokumentieren/).events.click();
  button(/vereinbarte Rücknahme zur Prüfung/).events.click();
  const returnLink = ids.viewBody.walk().find(el => el.hash === '#inventory:RT-O001');
  assert.ok(returnLink);
  visit(returnLink.hash.slice(1));
  assert.equal(globalThis.focused, 'proof-RT-O001');
  assert.ok(ids.viewBody.walk().some(el => /RT-O001.*Kundenware.*gesperrt/.test(el.textContent)));
  visit('orders:O001');
  assert.equal(button(/Rückgabe nach Prüfung an den Kunden/), undefined);
  button(/Prüfung der Kundenware dokumentieren/).events.click();
  button(/Rückgabe nach Prüfung an den Kunden/).events.click();
  visit('inventory:RT-O001');
  assert.ok(ids.viewBody.walk().some(el => /RT-O001.*zurückgegeben/.test(el.textContent)));
  assert.ok(ids.viewBody.walk().some(el => /RT-O001-PRUEFUNG · Prüfung erfasst am 2027-01-\d{2}/.test(el.textContent)));
  assert.ok(button(/Nächsten Tag/));
  visit('examination');
  button(/beginnen/).events.click();
  const amount = ids.viewBody.walk().find(el => el.tag === 'input');
  amount.value = '20';
  amount.events.input();
  const examTime = () => ids.viewBody.walk().find(el => /Verbleibend: .* Übungsminuten/.test(el.textContent))?.textContent;
  const beforeEvidence = examTime();
  const evidenceLink = ids.viewBody.walk().find(el => el.hash === '#finance:O001:examination');
  assert.ok(evidenceLink, ids.viewBody.walk().filter(el => el.tag === 'a').map(el => el.hash + ' ' + el.textContent).join(', '));
  visit(evidenceLink.hash.slice(1));
  assert.ok(ids.viewBody.walk().some(el => el.id === 'proof-O001:customer-invoice'));
  const returnToExam = ids.viewBody.walk().find(el => el.textContent === 'Zurück zur Prüfungsübung');
  assert.equal(returnToExam.hash, '#examination');
  visit(returnToExam.hash.slice(1));
  assert.equal(examTime(), beforeEvidence);
  assert.equal(ids.viewBody.walk().find(el => el.tag === 'input').value, '20');
  visit('storage');
  await button(/Spielstand exportieren/).events.click();
  const examSave = await (await fetch(globalThis.testDownload)).text();
  const examPicker = ids.viewBody.walk().find(el => el.tag === 'input' && el.type === 'file');
  examPicker.files = [{ text: async () => examSave }];
  await examPicker.events.change();
  visit('examination');
  assert.equal(examTime(), beforeEvidence);
  assert.equal(ids.viewBody.walk().find(el => el.tag === 'input').value, '20');
  button(/Verbindlich abgeben/).events.click();
  assert.ok(ids.viewBody.walk().some(el => /2 automatisch ermittelte Punkte/.test(el.textContent)));

  const expectedDay = ids.workday.textContent;
  visit('storage');
  await button(/Spielstand exportieren/).events.click();
  const saved = await (await fetch(globalThis.testDownload)).text();
  globalThis.confirm = () => true;
  button(/Neuen Betrieb starten/).events.click();
  visit('orders');
  assert.ok(!ids.viewBody.walk().some(el => /O001/.test(el.textContent)));
  visit('storage');
  const upload = ids.viewBody.walk().find(el => el.tag === 'input' && el.type === 'file');
  upload.files = [{ text: async () => saved }];
  await upload.events.change();
  assert.match(ids.workshopStatus.textContent, /wiederhergestellt/);
  assert.equal(ids.workday.textContent, expectedDay);
  const foreign = JSON.parse(saved);
  foreign.caseId = 'V12-WERKSTATT-TRANSFER';
  for (const invalid of ['{"truncated":', JSON.stringify(foreign)]) {
    upload.files = [{ text: async () => invalid }];
    await upload.events.change();
    assert.match(ids.workshopStatus.textContent, /Spielstand|JSON|unerwartet/i);
    assert.doesNotMatch(ids.workshopStatus.textContent, /wiederhergestellt/);
    assert.equal(ids.workday.textContent, expectedDay);
    await button(/Spielstand exportieren/).events.click();
    assert.equal(await (await fetch(globalThis.testDownload)).text(), saved);
  }
  visit('finance:O001');
  assert.ok(ids.viewBody.walk().some(el => el.id === 'proof-O001:purchase-receipt'));
  visit('management');
  const formation = ids.viewBody.children.find(panel => panel.walk().some(el => el.textContent === 'UG oder GmbH gründen'));
  formation.querySelectorAll('select')[0].value = 'ug';
  button(/Kapitalbedarf prüfen/).events.click();
  assert.ok(formation.walk().some(el => /Kapitalanforderung für die Anmeldung erfüllt/.test(el.textContent)));
  formation.querySelectorAll('select')[0].value = 'gmbh';
  const [capital, paid] = formation.querySelectorAll('input');
  capital.value = '25000';
  paid.value = '12499.99';
  button(/Kapitalbedarf prüfen/).events.click();
  assert.ok(formation.walk().some(el => /Noch einzuzahlen: 0,01/.test(el.textContent)));
  const record = () => ids.viewBody.children.find(panel => panel.walk().some(el => el.textContent === 'Gründungsakte'));
  record().querySelectorAll('select')[0].value = 'ug';
  button(/Separate Gründungsakte anlegen/).events.click();
  record().querySelectorAll('input')[0].value = 'Beleg-N';
  button(/Notarielle Urkunde erfassen/).events.click();
  assert.ok(record().walk().some(el => /Privatkonto für die Gründung 15.000/.test(el.textContent)));
  const [depositAmount] = record().querySelectorAll('input');
  depositAmount.value = '999.99';
  button(/Gründungseinlage einzahlen/).events.click();
  assert.match(ids.workshopStatus.textContent, /reicht für die Anmeldung nicht aus/);
  depositAmount.value = '1000';
  button(/Gründungseinlage einzahlen/).events.click();
  assert.ok(record().walk().some(el => /Privatkonto für die Gründung 14.000/.test(el.textContent)));
  assert.ok(record().walk().some(el => /Bank der Gesellschaft 1.000/.test(el.textContent)));
  visit('finance:GESELLSCHAFT-01-EINLAGE');
  assert.equal(globalThis.focused, 'proof-GESELLSCHAFT-01-EINLAGE');
  assert.ok(ids.viewBody.walk().some(el => /Bank Soll 1.000.*Eröffnungskapital Haben 1.000/.test(el.textContent)));
  visit('management');
  record().querySelectorAll('input')[0].value = 'Beleg-A';
  button(/Handelsregisteranmeldung erfassen/).events.click();
  const [registerCourt, registerNumber] = record().querySelectorAll('input');
  registerCourt.value = 'Amtsgericht München';
  registerNumber.value = 'HRB-SPIEL-01';
  button(/Registerbeleg im Spiel erfassen/).events.click();
  assert.ok(record().walk().some(el => /Registerbeleg im Spiel erfasst.*Einkauf durch Geschäftsführung verfügbar/.test(el.textContent)));
  button(/Privatangebot für Ständerbohrmaschine ansehen/).events.click();
  button(/Als Geschäftsführung annehmen und bei Übergabe bezahlen/).events.click();
  assert.ok(record().walk().some(el => /Bank der Gesellschaft 200,00/.test(el.textContent)));
  visit('inventory:GESELLSCHAFT-01-MASCHINE-01');
  assert.equal(globalThis.focused, 'proof-GESELLSCHAFT-01-MASCHINE-01');
  assert.ok(ids.viewBody.walk().some(el => /Ständerbohrmaschine.*Anschaffungskosten 800,00/.test(el.textContent)));
  visit('finance:GESELLSCHAFT-01-MASCHINE-01');
  assert.ok(ids.viewBody.walk().some(el => /Maschinen Soll 800,00.*Bank Haben 800,00/.test(el.textContent)));
  visit('management');
  assert.equal(ids.viewBody.querySelectorAll('details').length, 12);
  button(/50\.000 € Grundkapital in die notarielle Satzungsvorbereitung/).events.click();
  assert.ok(ids.viewBody.walk().some(el => el.textContent.startsWith('Freigegeben.')));
  assert.equal(ids.workday.textContent, expectedDay);

  visit('storage');
  button(/Neuen Betrieb starten/).events.click();
  visit('personnel');
  assert.equal(button(/Jonas Weber einstellen/), undefined);
  visit('workshop');
  button(/Werkstatt Sendling ab nächstem Monat mieten/).events.click();
  for (let day = 0; day < 31; day++) button(/Nächsten Tag/).events.click();
  visit('finance');
  visit('workshop');
  const blockedPurchase = button(/CNC-Fräse kaufen.*16\.660/);
  assert.equal(blockedPurchase.disabled, true);
  assert.ok(ids.viewBody.walk().some(el => /Barkauf fehlen.*7\.298/.test(el.textContent)));
  assert.equal(button(/auf Raten kaufen/), undefined);
  assert.ok(ids.viewBody.walk().some(el => /Verschuldungsrahmen.*reicht für den Fehlbetrag nicht aus/.test(el.textContent)));
  visit('finance');
  const beforeRentComparison = ids.workday.textContent;
  button(/Finanzierungsvarianten vergleichen/).events.click();
  const financePreview = ids.viewBody.walk();
  assert.ok(financePreview.some(el => /heutige Bank.*9.362/.test(el.textContent)));
  assert.ok(financePreview.some(el => /Sofortige Deckungslücke.*4.638/.test(el.textContent)));
  assert.ok(financePreview.some(el => el.textContent === 'Annuitätendarlehen'));
  assert.ok(financePreview.some(el => el.textContent === 'Leasingangebot'));
  for (const label of ['Annuitätendarlehen', 'Leasingangebot']) {
    const schedule = financePreview.find(el => el.tag === 'details' && el.children[0].textContent === 'Zahlungsplan · ' + label);
    assert.equal(schedule.walk().filter(el => /^Monat \d+ ·/.test(el.textContent)).length, 24);
  }
  assert.equal(ids.workday.textContent, beforeRentComparison);
  button(/Bank mit und ohne CNC-Miete berechnen/).events.click();
  assert.ok(ids.viewBody.walk().some(el => /Ohne Miete.*8.225/.test(el.textContent)));
  assert.ok(ids.viewBody.walk().some(el => /Mit Miete.*7.805.*CNC verfügbar/.test(el.textContent)));
  assert.ok(ids.viewBody.walk().some(el => /CNC-MIETE:2027-02.*420.*bezahlt/.test(el.textContent)));
  assert.equal(ids.workday.textContent, beforeRentComparison);
  visit('personnel');
  assert.ok(!ids.viewBody.walk().some(el => el.textContent === 'Sara Neumann'));
  button(/RheinPersonal Technik.*Logistikeinsatz/).events.click();
  assert.ok(ids.viewBody.walk().some(el => el.textContent === 'Sara Neumann'));
  assert.equal(button(/Jonas Weber einstellen/), undefined);
  button(/Sara Neumann.*zurückgeben/).events.click();
  assert.ok(!ids.viewBody.walk().some(el => el.textContent === 'Sara Neumann'));
  button(/Jonas Weber einstellen/).events.click();
  assert.ok(ids.viewBody.walk().some(el => el.textContent.includes('Eintritt 2027-02-02')));
  button(/Nächsten Tag/).events.click();
  button(/Jonas am nächsten Arbeitstag freistellen/).events.click();
  button(/Nächsten Tag/).events.click();
  const employee = ids.viewBody.children.find(el => el.walk().some(sub => sub.textContent === 'Jonas Weber'));
  assert.ok(employee.walk().some(el => el.textContent === 'Heute nicht verfügbar'));
  assert.ok(employee.walk().some(el => el.textContent.endsWith('Kalenderjahr 1')));
  for (let day = 0; day < 26; day++) button(/Nächsten Tag/).events.click();
  visit('finance');
  const feb = ids.viewBody.children.find(el => el.walk().some(sub => sub.textContent === 'Monatsabschluss · 2027-02'));
  assert.ok(feb.walk().some(el => el.textContent === 'Betriebsabrechnungsbogen'));
  assert.ok(feb.walk().some(el => el.textContent.startsWith('Leerkosten')));
  const next = { domain: 'clock', action: 'next-day' };
  const aprilSave = await exportRun([garageStart, ...Array(90).fill(next)]);
  visit('storage');
  const aprilPicker = ids.viewBody.walk().find(el => el.tag === 'input' && el.type === 'file');
  aprilPicker.files = [{ text: async () => aprilSave }];
  await aprilPicker.events.change();
  visit('market');
  assert.ok(ids.viewBody.walk().some(el => /Dispozins 8,40 % p\.a\./.test(el.textContent)));

  const op = action => ({ domain: 'operations', action });
  const illness = [garageStart, next, next, next, op('order-O001-offer-value'), next, next, next,
    op('machine-move-sendling')];
  const advanceTo = date => {
    for (let count = 0; count < 80; count++) {
      if (projectRun(illness).date === date) return;
      illness.push(next);
    }
    assert.fail('Datum für den Krankheitsfall nicht erreicht: ' + date);
  };
  advanceTo('2027-02-01');
  illness.push(op('employee-hire-jonas'));
  advanceTo('2027-03-18');
  illness.push(op('order-O001-buy-local'), op('order-O001-assign-E02-120'), next);
  const illnessSave = await exportRun(illness);
  const snapshot = projectRun(illness);
  const replacement = snapshot.operations.work.find(row => row.kind === 'manufacturing' && row.orderId === 'O001');
  const owner = snapshot.operations.employees.find(row => row.id === replacement.employeeId);
  visit('storage');
  const picker = ids.viewBody.walk().find(el => el.tag === 'input' && el.type === 'file');
  picker.files = [{ text: async () => illnessSave }];
  await picker.events.change();
  for (const route of ['workshop:O001', 'personnel']) {
    visit(route);
    const entries = ids.viewBody.walk();
    const planned = entries.find(el => el.id === 'proof-' + snapshot.operations.assignments[0].id);
    assert.match(planned.textContent, /Jonas Weber.*unterbrochen.*anwesende/);
    const actual = entries.find(el => el.id === 'proof-' + replacement.id);
    assert.equal(actual.textContent, owner.name + ' · O001 · 2027-03-19 · 320 min');
  }

  const annual = JSON.parse(readFileSync(new URL('./annual-workload.json', import.meta.url), 'utf8'));
  const purchase = annual.findIndex(event => event.action === 'order-O001-buy');
  assert.ok(purchase > 0);
  const instructionSave = await exportRun(annual.slice(0, purchase + 1)
    .filter(event => event.action !== 'employee-train-E01'));
  visit('storage');
  const instructionPicker = ids.viewBody.walk().find(el => el.tag === 'input' && el.type === 'file');
  instructionPicker.files = [{ text: async () => instructionSave }];
  await instructionPicker.events.change();
  visit('workshop:O001');
  button(/Arbeitsanweisung vorbereiten/).events.click();
  const instruction = () => ids.viewBody.walk().find(el => el.id?.startsWith('proof-AA-O001-R'));
  assert.match(instruction()?.textContent ?? '', /Soll .* min · Ist 0 min · Prüfziel .*Freigabe offen/);
  button(/Arbeitsanweisung prüfen und freigeben/).events.click();
  assert.match(instruction()?.textContent ?? '', /freigegeben für Inhaber am 2027-/);
  assert.equal(button(/Arbeitsanweisung prüfen und freigeben/), undefined);

  let dayCount = 0;
  const cut = annual.findIndex(event => event.domain === 'clock' && ++dayCount === 61);
  const studySave = await exportRun(annual.slice(0, cut));
  visit('storage');
  const studyPicker = ids.viewBody.walk().find(el => el.tag === 'input' && el.type === 'file');
  studyPicker.files = [{ text: async () => studySave }];
  await studyPicker.events.change();
  visit('learning');
  const caseLinks = ids.viewBody.walk().filter(el => el.tag === 'a' && el.hash?.startsWith('#learning:lernfall-'));
  assert.ok(caseLinks.some(el => el.hash === '#learning:lernfall-personal'));
  const nextTask = caseLinks.find(el => el.textContent === 'Nächste passende Aufgabe');
  assert.equal(nextTask.hash, '#learning:lernfall-auftrag:V-01');
  visit(nextTask.hash.slice(1));
  assert.equal(globalThis.focused, 'proof-lernfrage-V-01');
  visit('learning:lernfall-fertigung');
  const proofLink = ids.viewBody.walk().find(el => el.hash === '#inventory:L-O001-receipt:lernfall-fertigung');
  assert.ok(proofLink);
  visit(proofLink.hash.slice(1));
  assert.equal(globalThis.focused, 'proof-L-O001-receipt');
  const returnToLearningCase = ids.viewBody.walk().find(el => el.textContent === 'Zurück zum Lernfall');
  assert.equal(returnToLearningCase.hash, '#learning:lernfall-fertigung');
  visit(returnToLearningCase.hash.slice(1));
  assert.equal(globalThis.focused, 'proof-lernfall-fertigung');
  const prompts = [/Welche Menge ging/, /Welche Auswertung entscheidet/, /Welche Übergabe hilft/, /Ab wann ist laut Zustellbeleg/];
  for (const prompt of prompts) {
    const field = ids.viewBody.children.find(article => article.children.some(el => prompt.test(el.textContent)));
    field.querySelectorAll('button')[0].events.click();
  }
  assert.ok(ids.viewBody.walk().some(el => /Auswertung.*Lieferzeit/.test(el.textContent)));

  const openInvoice = [garageStart, next, next, next, op('order-O001-offer-value'), next, next, next,
    op('order-O001-buy-local')];
  const pendingSupply = await exportRun(openInvoice.slice(0, -1));
  visit('storage');
  const contractPicker = ids.viewBody.walk().find(el => el.tag === 'input' && el.type === 'file');
  contractPicker.files = [{ text: async () => pendingSupply }];
  await contractPicker.events.change();
  visit('purchasing');
  const localBuy = button(/^Bei Baumarkt bestellen$/);
  const localQuote = ids.viewBody.walk().find(el => el.tag === 'section' && el.children.includes(localBuy));
  localQuote.querySelectorAll('select').find(field => field.children.some(option => option.value === 'extended')).value = 'extended';
  localBuy.events.click();
  assert.ok(ids.viewBody.walk().some(el => el.textContent === 'Zahlungsziel 30 Kalendertage'));
  assert.ok(ids.viewBody.walk().some(el => /LR-O001.*fällig am 2027-02-05/.test(el.textContent)));

  const supplierSave = await exportRun(openInvoice);
  visit('storage');
  const supplierPicker = ids.viewBody.walk().find(el => el.tag === 'input' && el.type === 'file');
  supplierPicker.files = [{ text: async () => supplierSave }];
  await supplierPicker.events.change();
  visit('purchasing');
  button(/Automatische Zahlung freigeben/).events.click();
  assert.ok(button(/Automatische Zahlung widerrufen/));
  button(/Automatische Zahlung widerrufen/).events.click();
  assert.ok(button(/Automatische Zahlung freigeben/));
  for (let days = 0; days < 22; days++) button(/Nächsten Tag/).events.click();
  assert.ok(!ids.viewBody.walk().some(el => /Zahlungserinnerung seit/.test(el.textContent)));
  button(/Nächsten Tag/).events.click();
  assert.ok(ids.viewBody.walk().some(el => el.textContent === 'Zahlungserinnerung seit 2027-01-30'));
  for (let days = 0; days < 14; days++) button(/Nächsten Tag/).events.click();
  assert.ok(ids.viewBody.walk().some(el => el.textContent === 'Mahnung seit 2027-02-13'));

  const firstInvoice = annual.findIndex(event => event.action === 'order-O001-invoice');
  assert.ok(firstInvoice > 0);
  const caseSave = await exportRun(annual.slice(0, firstInvoice + 1));
  visit('storage');
  const casePicker = ids.viewBody.walk().find(el => el.tag === 'input' && el.type === 'file');
  casePicker.files = [{ text: async () => caseSave }];
  await casePicker.events.change();
  visit('orders:O001');
  button(/Ausfallfall für diese Rechnung starten/).events.click();
  visit('learning');
  ids.viewBody.children.find(article => article.walk().some(el => el.textContent === 'Welche Aussage passt zur eben gestellten Rechnung?'))
    .querySelectorAll('button')[0].events.click();
  visit('mail');
  for (let days = 0; days < 40 && !button(/Geprüften Ausfall buchen/); days++) button(/Nächsten Tag/).events.click();
  assert.ok(ids.viewBody.walk().some(el => el.tag === 'strong' && el.textContent.includes('Ausfallnachweis R-O001')));
  assert.ok(ids.viewBody.walk().some(el => el.hash === '#finance:O001' && el.textContent === 'Zur Rechnung R-O001'));
  button(/Geprüften Ausfall buchen/).events.click();
  assert.equal(button(/Geprüften Ausfall buchen/), undefined);
  assert.ok(ids.viewBody.walk().some(el => el.textContent.startsWith('Ausfall gebucht am ')));
  for (let days = 0; days < 17; days++) button(/Nächsten Tag/).events.click();
  assert.ok(ids.viewBody.walk().some(el => el.textContent.startsWith('Auf den offenen Posten gezahlt ')));
  assert.ok(ids.viewBody.walk().some(el => el.textContent.startsWith('Auf den abgeschriebenen Betrag nachträglich eingegangen ')));

  const advanceSave = await exportRun([garageStart, next, next, next]);
  visit('storage');
  const advancePicker = ids.viewBody.walk().find(el => el.tag === 'input' && el.type === 'file');
  advancePicker.files = [{ text: async () => advanceSave }];
  await advancePicker.events.change();
  visit('orders:O001');
  const prepaidOffer = ids.viewBody.querySelectorAll('select')
    .find(field => field.children.some(option => option.value === 'prepaid'));
  prepaidOffer.value = 'prepaid';
  button(/O001.*10 % Preisnachlass/).events.click();
  assert.ok(ids.viewBody.walk().some(el => /AN-O001.*Vorkasse mit Abbruchfrist von 14 Tagen/.test(el.textContent)));
  for (let days = 0; days < 3; days++) button(/Nächsten Tag/).events.click();
  assert.equal(button(/O001.*Material beim Lieferanten/), undefined);
  for (let days = 0; days < 4; days++) button(/Nächsten Tag/).events.click();
  assert.ok(ids.viewBody.walk().some(el => /VK-O001.*vorausbezahlt am/.test(el.textContent)));
  visit('purchasing');
  const advanceBuy = button(/^Bei Baumarkt bestellen$/);
  const advanceQuote = ids.viewBody.walk().find(el => el.tag === 'section' && el.children.includes(advanceBuy));
  advanceQuote.querySelectorAll('select').find(field => field.children.some(option => option.value === 'prepaid')).value = 'prepaid';
  advanceBuy.events.click();
  assert.ok(ids.viewBody.walk().some(el => /Vorauszahlungsrechnung VL-O001.*offen bis/.test(el.textContent)));
  button(/Vorauszahlung leisten/).events.click();
  assert.ok(ids.viewBody.walk().some(el => /Vorauszahlungsrechnung VL-O001.*vorausbezahlt am/.test(el.textContent)));
  assert.equal(button(/Vorauszahlung leisten/), undefined);
  button(/Nächsten Tag/).events.click();
  visit('finance:O001');
  assert.ok(ids.viewBody.walk().some(el => el.id === 'proof-supplier-prepayment:VL-O001'));

  let contactDays = 0;
  const contactCut = annual.findIndex(event => event.domain === 'clock' && ++contactDays === 72);
  const contactSave = await exportRun(annual.slice(0, contactCut));
  visit('storage');
  const contactPicker = ids.viewBody.walk().find(el => el.tag === 'input' && el.type === 'file');
  contactPicker.files = [{ text: async () => contactSave }];
  await contactPicker.events.change();
  visit('orders:O015');
  button(/Kundenkontakt nach Abschluss dokumentieren/).events.click();
  assert.ok(ids.viewBody.walk().some(el => el.textContent === 'Kundenkontakt dokumentiert · Beziehung 58 → 59'));
  assert.equal(button(/Kundenkontakt nach Abschluss dokumentieren/), undefined);
  for (let days = 0; days < 3; days++) button(/Nächsten Tag/).events.click();
  visit('orders:O036');
  assert.ok(ids.viewBody.walk().some(el => el.textContent === 'Kundenbeziehung zum Zeitpunkt der Anfrage 59/100'));

  visit('storage');
  const toolPicker = ids.viewBody.walk().find(el => el.tag === 'input' && el.type === 'file');
  toolPicker.files = [{ text: async () => supplierSave }];
  await toolPicker.events.change();
  visit('inventory');
  assert.equal(ids.viewBody.querySelectorAll('select').filter(field => field.children.length === 10).length, 10);
  button(/^Werkbank und Spannmittel kaufen$/).events.click();
  button(/^Handwerkzeug kaufen$/).events.click();
  assert.ok(ids.viewBody.walk().some(el => /Werkbank & Spannmittel.*Zustand 100,00 %/.test(el.textContent)));
  visit('workshop:O001');
  button(/Spannmittel.*3 Arbeitstage mieten/).events.click();
  assert.ok(ids.viewBody.walk().some(el => /gemietet für 3 Arbeitstag/.test(el.textContent)));
  button(/Nächsten Tag/).events.click();
  assert.ok(ids.viewBody.walk().some(el => /Arbeitsmittel für den Arbeitsgang.*statt 320 min/.test(el.textContent)));
  visit('inventory');
  assert.ok(ids.viewBody.walk().some(el => /Werkbank & Spannmittel.*Zustand 99,9/.test(el.textContent)));

  visit('storage');
  const pilotPicker = ids.viewBody.walk().find(el => el.tag === 'input' && el.type === 'file');
  pilotPicker.files = [{ text: async () => advanceSave }];
  await pilotPicker.events.change();
  visit('products');
  button(/Entwicklungsziel für die Montageplatte/).events.click();
  assert.equal(button(/Geprüfte Montageplattenrevision/), undefined);
  button(/Entwurf zur Pilotfertigung freigeben/).events.click();
  visit('orders:O001');
  button(/Angebot für geprüftes Pilotlos/).events.click();
  for (let days = 0; days < 3; days++) button(/Nächsten Tag/).events.click();
  button(/Baumarktbesorgung mit Arbeitsblock/).events.click();
  button(/Nächsten Tag/).events.click();
  button(/Qualitätsprotokoll erfassen/).events.click();
  visit('products');
  assert.ok(ids.viewBody.walk().some(el => /Pilotnachweis QP-O001.*240 min/.test(el.textContent)));
  button(/Geprüfte Montageplattenrevision/).events.click();
  assert.ok(ids.viewBody.walk().some(el => /Fassung 2 · 2 Material je Stück/.test(el.textContent)));

  const teamPlan = [garageStart, op('machine-move-sendling'), next, next, next, op('order-O001-offer-value')];
  for (let days = 0; days < 10 && !projectRun(teamPlan).actions.operations.some(row => row.id === 'order-O002-offer-value'); days++) {
    teamPlan.push(next);
  }
  teamPlan.push(op('order-O002-offer-value'));
  for (let days = 0; days < 40 && projectRun(teamPlan).date !== '2027-02-01'; days++) teamPlan.push(next);
  teamPlan.push(op('employee-hire-jonas'), next, op('order-O001-buy-local'), op('order-O002-buy-local'));
  const developmentSave = await exportRun(teamPlan);
  visit('storage');
  const developmentPicker = ids.viewBody.walk().find(el => el.tag === 'input' && el.type === 'file');
  developmentPicker.files = [{ text: async () => developmentSave }];
  await developmentPicker.events.change();
  visit('orders:O002');
  button(/Förderplan und konkurrierenden/).events.click();
  button(/Rollen vereinbaren und Arbeitsprobe/).events.click();
  assert.equal(button(/Arbeitsprobe mit Prüfprotokoll/), undefined);
  for (let days = 0; days < 10 && !button(/Qualitätsprotokoll erfassen/); days++) button(/Nächsten Tag/).events.click();
  button(/Qualitätsprotokoll erfassen/).events.click();
  button(/Arbeitsprobe mit Prüfprotokoll/).events.click();
  visit('personnel');
  assert.ok(ids.viewBody.walk().some(el => /Soll 60 min · Ist 60 min ·.*QP-O002/.test(el.textContent)));

  const leaseSave = await exportRun([garageStart, op('machine-move-sendling'), ...Array(31).fill(next)]);
  visit('storage');
  const leasePicker = ids.viewBody.walk().find(el => el.tag === 'input' && el.type === 'file');
  leasePicker.files = [{ text: async () => leaseSave }];
  await leasePicker.events.change();
  visit('workshop');
  button(/CNC-Leasingvertrag annehmen/).events.click();
  assert.ok(ids.viewBody.walk().some(el => /36 Monate.*174,22.*400,00.*8.000,00/.test(el.textContent)));
  assert.equal(button(/Kaufoption .* ausüben/), undefined);
  visit('finance');
  button(/Investitionskredit für die Kaufoption anfragen/).events.click();
  button(/Kreditzusage zur Kaufoption annehmen/).events.click();
  assert.ok(ids.viewBody.walk().some(el => /Investitionskredit zugesagt bis 634,00/.test(el.textContent)));
  assert.equal(button(/Kreditzusage zur Kaufoption annehmen/), undefined);

  const buyInstead = await exportRun([garageStart, next, next, next, op('order-O001-offer-value'), next, next, next]);
  visit('storage');
  const tradePicker = ids.viewBody.walk().find(el => el.tag === 'input' && el.type === 'file');
  tradePicker.files = [{ text: async () => buyInstead }];
  await tradePicker.events.change();
  visit('orders:O001');
  assert.ok(ids.viewBody.walk().some(el => /Fertigwarenbezug.*4 Stück.*567,00.*153,00/.test(el.textContent)));
  button(/Passende Fertigware zukaufen/).events.click();
  assert.equal(button(/Material beim Lieferanten bestellen/), undefined);
  for (let days = 0; days < 7 && !button(/Qualitätsprotokoll erfassen/); days++) button(/Nächsten Tag/).events.click();
  assert.ok(button(/Qualitätsprotokoll erfassen/));
  visit('inventory');
  assert.ok(ids.viewBody.walk().some(el => /Zugekaufte Fertigware O001.*4 Stück im Lager/.test(el.textContent)));

  visit('workshop');
  assert.equal(button(/Annahme durch Wellenbau Süd erfassen/), undefined);
  button(/Modellangebot unterbreiten/).events.click();
  assert.ok(ids.viewBody.walk().some(el => /Angebot befristet bis einschließlich/.test(el.textContent)));
  button(/Annahme durch Wellenbau Süd erfassen/).events.click();
  assert.ok(ids.viewBody.walk().some(el => /V13-LIZ-EINRAEUMUNG-01.*Nutzung von/.test(el.textContent)));
  assert.equal(button(/Annahme durch Wellenbau Süd erfassen/), undefined);

  for (let days = 0; days < 14; days++) button(/Nächsten Tag/).events.click();
  assert.ok(ids.viewBody.walk().some(el => /240,00.*45,60.*285,60/.test(el.textContent)));
  button(/Vollständigen Lizenzeingang erfassen/).events.click();
  assert.equal(button(/Vollständigen Lizenzeingang erfassen/), undefined);
  visit('finance:V13-LIZ-EINRAEUMUNG-01');
  assert.ok(ids.viewBody.walk().some(el => /Lizenzvergütung erhalten/.test(el.textContent)));

  visit('personnel');
  assert.ok(ids.viewBody.walk().some(el => /Ausbildung über zwei Lernphasen/.test(el.textContent)));
  button(/Drei Monate mit Zwischenfeedback/).events.click();
  assert.ok(button(/Erklären, vormachen/));

  connectWorkshop({ displayText: value => value }, [garageStart], projectRun([garageStart]));
  const labels = () => ids.viewBody.walk().map(el => el.textContent);
  const nav = () => ids.workshopNav.walk().map(el => el.textContent);
  assert.ok(nav().includes('Standorte'));
  assert.ok(nav().includes('Lernen und Prüfung'));
  assert.ok(!nav().includes('Spielstand') && !nav().includes('Prüfungsübung'));
  visit('workshop');
  assert.ok(!labels().includes('Fertigungslizenz') && !labels().includes('Standorte in München und Umland'));
  assert.equal(button(/Werkstatt Sendling.*mieten/), undefined);
  visit('location');
  const [tenure, sorting, locationList] = ids.viewBody.querySelectorAll('select');
  assert.equal(sorting.id, 'siteSort');
  assert.equal(locationList.id, 'siteChoice');
  assert.equal(locationList.children.length, 20);
  tenure.value = 'purchase';
  tenure.events.change();
  assert.equal(locationList.children.length, 10);
  sorting.value = 'price-desc';
  sorting.events.change();
  assert.match(locationList.children[0].textContent, /194.000,00/);
  const maximum = ids.viewBody.querySelectorAll('input').find(field => field.id === 'siteMaxPrice');
  maximum.valueAsNumber = 1;
  maximum.events.input();
  assert.equal(locationList.children.length, 0);
  assert.equal(locationList.disabled, true);
  visit('location:standortkauf');
  assert.ok(labels().includes('Werkstatt Garching kaufen'));
  visit('finance');
  assert.ok(labels().includes('Offene Forderungen 0,00\u00a0€'));
  assert.ok(labels().includes('Alle Belege und Buchungen öffnen'));
  assert.ok(!labels().includes('Werkstatt Garching kaufen'));
  visit('finance:belege');
  assert.ok(labels().includes('Belege und Buchungen'));
  visit('purchasing');
  assert.ok(labels().includes('Arbeitsplatzausstattung'));
  visit('inventory');
  assert.ok(!labels().includes('Arbeitsplatzausstattung'));
  visit('personnel');
  assert.ok(labels().some(label => /^In dieser Werkstatt ist eine Ausbildung gesperrt/.test(label)));
  visit('management');
  assert.ok(!labels().includes('Gründungsakte'));
  assert.ok(button(/Gesellschaftsformwechsel vorbereiten/));
  visit('management:rechtsform');
  assert.ok(labels().includes('Gründungsakte'));
  visit('products');
  assert.ok(labels().includes('Fertigungslizenz') && labels().includes('Marketing und Kundenansprache'));
  visit('market');
  assert.ok(!labels().includes('Marketing und Kundenansprache'));
  visit('examination');
  assert.equal(ids.viewTitle.textContent, 'Lernen und Prüfung');

  const goal = { domain: 'operating-goals', action: { type: 'set-goal', level: 'operational',
    metric: 'new-purchase-inquiries', target: 3, dueDate: '2027-01-31' } };
  const campaignEvents = [garageStart, goal];
  const before = projectRun(campaignEvents);
  let planned;
  const campaignSession = { displayText: value => value, persist: async (events, projection) => {
    planned = projection;
    assert.deepEqual((await importRun(await exportRun(events))).projection, projection);
  } };
  connectWorkshop(campaignSession, campaignEvents, before);
  visit('management');
  assert.ok(labels().some(label => /650,00.*90 Minuten.*\+8 Punkte/.test(label)));
  button(/Kampagnen für Inhaber vergleichen/).events.click();
  assert.ok(labels().some(label => /7 Kaufanfragen · 3 Werkanfragen · Zusätzlich insgesamt: 1/.test(label)));
  assert.ok(labels().some(label => /1.100,00.*180 Minuten/.test(label)));
  assert.equal(planned, undefined);
  await button(/Direktansprache mit Inhaber planen/).events.click();
  assert.equal(planned.directApproach.plan.assignment.employeeId, 'E01');
  assert.deepEqual(planned.balances, before.balances);
  assert.deepEqual(planned.operations, before.operations);
  assert.ok(labels().some(label => /Geplant für heute/.test(label)));
  assert.equal(button(/Direktansprache mit Inhaber planen/), undefined);

  const budget = ids.viewBody.querySelectorAll('input').find(input => input.max === '975');
  budget.value = '850';
  budget.events.input();
  assert.equal(button(/Direktansprache ausführen und buchen/).disabled, true);
  await button(/Budget übernehmen/).events.click();
  assert.equal(planned.directApproach.plan.budgetCents, 85000);
  assert.ok(labels().some(label => /850,00.*\+9 Punkte/.test(label)));
  await button(/Planung zurücknehmen/).events.click();
  assert.equal(planned.directApproach.plan, null);
  await button(/Direktansprache mit Inhaber planen/).events.click();
  await button(/Direktansprache ausführen und buchen/).events.click();
  assert.ok(labels().some(label => /Am Freigabetag: 451 Minuten.*Marketing: 90 Minuten.*frei: 361 Minuten/.test(label)));
  assert.ok(labels().some(label => /Mit Direktansprache: 0.*Ohne Direktansprache: 0.*Unterschied: 0/.test(label)));
  assert.ok(labels().some(label => /Zuschläge: 0.*90 Minuten.*650,00/.test(label)));
  assert.ok(labels().some(label => /Wirkung 2027-01-04 bis 2027-01-17/.test(label)));

  assert.ok(labels().some(label => /Rückblick öffnet sich/.test(label)));
  assert.equal(button(/Zusätzlicher Deckungsbeitrag/), undefined);
  for (let day = 0; day < 17; day++) await button(/Nächsten Tag starten/).events.click();
  await button(/Zusätzlicher Deckungsbeitrag/).events.click();
  assert.ok(labels().some(label => /Deine Antwort: Zusätzlicher Deckungsbeitrag/.test(label)));
  assert.ok(labels().some(label => /kein Deckungsbeitrag aus gewonnenen Aufträgen/.test(label)));
  assert.equal(button(/Zusätzlicher Deckungsbeitrag/), undefined);

  const formationEvent = (type, fields) => ({ domain: 'formation-record', action: { type, ...fields } });
  const transferHistory = [garageStart, formationEvent('prepare', { form: 'ug', capitalEuros: 12500,
    name: 'Testwerkstatt', seat: 'München', businessPurpose: 'Metallverarbeitung' }),
  formationEvent('notarize', { reference: 'NOTAR-SPIEL-01' }), formationEvent('fund-contribution', { paidCents: 1250000 }),
  formationEvent('submit-register', { reference: 'ANMELDUNG' }), next, next, next, op('order-O001-offer-value'),
  next, next, next, formationEvent('record-register', { court: 'Amtsgericht München', number: 'HRB-SPIEL-01' })];
  const blocked = [...transferHistory, op('order-O001-buy-local')];
  connectWorkshop(campaignSession, blocked, projectRun(blocked));
  visit('management:rechtsform');
  assert.ok(labels().some(label => /Übernahme gesperrt/.test(label)));
  assert.ok(labels().some(label => /Die bestehenden Verträge bleiben bei dir/.test(label)));
  assert.ok(!labels().some(label => /Bank danach|Die Spielakte weist sie nach/.test(label)));
  assert.equal(button(/Betrieb für 510 € übernehmen/), undefined);
  connectWorkshop(campaignSession, transferHistory, projectRun(transferHistory));
  visit('management:rechtsform');
  const comparison = ids.viewBody.querySelectorAll('table').find(row => row.className === 'transfer-comparison');
  assert.deepEqual(comparison.querySelectorAll('th').map(row => row.textContent),
    ['Einzelunternehmen', 'UG (haftungsbeschränkt)', 'Haftung', 'Vertretung', 'Kapital und Zahlung', 'Laufende Verträge']);
  assert.ok(labels().some(label => /Privatvermögen/.test(label)));
  assert.ok(labels().some(label => /12.500,00.*Stammkapital vollständig/.test(label)));
  assert.ok(labels().some(label => /Musterprotokoll Nr. 4.*§ 181 BGB.*NOTAR-SPIEL-01/.test(label)));
  assert.ok(labels().some(label => /AV-O001.*720,00/.test(label)));
  assert.ok(labels().some(label => /Mietgarage Altstadt.*638,00/.test(label)));
  assert.ok(labels().some(label => /Bank danach.*11.990,00.*10.510,00/.test(label)));
  await button(/Betrieb für 510 € übernehmen/).events.click();
  assert.equal(planned.balances.bank, 1199000);
  assert.ok(labels().some(label => /O001 und Garagenmiete übernommen/.test(label)));
  assert.ok(labels().some(label => /Bank Einzelunternehmen.*10.000,00.*10.510,00/.test(label)));
  assert.ok(labels().some(label => /Bank UG.*12.500,00.*11.990,00/.test(label)));
  assert.ok(labels().some(label => /Erwerbsaufwand UG.*420,00/.test(label)));
  assert.equal(button(/Betrieb für 510 € übernehmen/), undefined);
  visit('orders:O001');
  assert.ok(labels().some(label => /Vertragspartner seit.*Testwerkstatt/.test(label)));
  visit('finance');
  assert.ok(labels().some(label => /10.510,00/.test(label)));
  assert.equal(button(/privat entnehmen/), undefined);

  let stockRun = projectRun([garageStart]);
  const stockSession = { displayText: value => value, persist: async (events, projection) => { stockRun = projection; } };
  connectWorkshop(stockSession, [garageStart], stockRun);
  visit('purchasing');
  assert.ok(labels().some(label => /Gesamt 17,64/.test(label)));
  assert.equal(button(/4 kg Stahl online bestellen/), undefined);
  await button(/9 kg Stahl lokal bestellen/).events.click();
  await button(/4 kg Stahl online bestellen/).events.click();
  assert.equal(stockRun.operations.orders.length, 0);
  visit('inventory');
  await button(/Wareneingang für VORRAT-1/).events.click();
  await button(/Modellrechnung für VORRAT-1 buchen/).events.click();
  assert.equal(stockRun.balances.payable, -2099);
  for (let day = 0; day < 3; day++) await button(/Nächsten Tag/).events.click();
  visit('orders:O001');
  await button(/O001.*10 % Preisnachlass/).events.click();
  for (let day = 0; day < 2; day++) await button(/Nächsten Tag/).events.click();
  visit('purchasing');
  await button(/Wareneingang für VORRAT-2/).events.click();
  await button(/Nächsten Tag/).events.click();
  assert.equal(button(/für Auftrag O001 reservieren/), undefined);
  await button(/Modellrechnung für VORRAT-2 buchen/).events.click();
  await button(/12 Einheiten für Auftrag O001 reservieren/).events.click();
  assert.ok(labels().some(label => /12 Einheiten für Auftrag O001 reserviert/.test(label)));
  const bankBeforeStockPayment = stockRun.balances.bank;
  await button(/Modellrechnung M1-LR-1 vollständig bezahlen/).events.click();
  assert.equal(stockRun.balances.bank, bankBeforeStockPayment - 2099);
  assert.equal(stockRun.balances.payable, -1630);
  assert.equal(button(/Modellrechnung M1-LR-1 vollständig bezahlen/), undefined);

  const unsupported = [garageStart,
    { domain: 'stock', action: { kind: 'order', material: 'steel', units: 3, supplierId: 'local' } },
    { domain: 'stock', action: { kind: 'receive', id: 'VORRAT-1' } }];
  connectWorkshop(stockSession, unsupported, projectRun(unsupported));
  visit('inventory');
  assert.ok(labels().some(label => /kein buchbarer Modellbeleg/.test(label)));
  assert.equal(button(/Modellrechnung.*buchen/), undefined);
  assert.equal(button(/Modellrechnung.*vollständig bezahlen/), undefined);

  const late = [garageStart,
    { domain: 'stock', action: { kind: 'order', material: 'steel', units: 9, supplierId: 'local' } },
    { domain: 'stock', action: { kind: 'receive', id: 'VORRAT-1' } },
    { domain: 'stock', action: { kind: 'post-invoice', id: 'VORRAT-1' } },
    { domain: 'stock', action: { kind: 'order', material: 'steel', units: 4, supplierId: 'online' } },
    ...Array.from({ length: 6 }, () => ({ domain: 'clock', action: 'next-day' })),
    { domain: 'stock', action: { kind: 'receive', id: 'VORRAT-2' } }];
  connectWorkshop(stockSession, late, projectRun(late));
  visit('inventory');
  await button(/Modellrechnung für VORRAT-2 buchen/).events.click();
  assert.equal(stockRun.stockPurchasing.purchases[1].invoiceEvidence.dueDay, 19);
  assert.ok(labels().some(label => /fällig am 2027-01-20/.test(label)));

  const monthEnd = [...late.slice(0, 5), ...Array(30).fill(next), late.at(-1), next,
    { domain: 'stock', action: { kind: 'post-invoice', id: 'VORRAT-2' } }, ...Array(28).fill(next)];
  const restoredMonthEnd = (await importRun(await exportRun(monthEnd))).projection;
  connectWorkshop(stockSession, monthEnd, restoredMonthEnd);
  visit('finance');
  const january = document.getElementById('proof-MONATSABSCHLUSS-2027-01');
  assert.ok(january.walk().some(el => el.textContent.includes('Wertabschluss offen')));
  assert.ok(january.walk().some(el => el.textContent.includes('2027-01-31 · 4 kg Stahl · Wareneingang VORRAT-2:WE')));
  assert.ok(!january.walk().some(el => el.textContent === 'Abgestimmt'));
  const february = document.getElementById('proof-MONATSABSCHLUSS-2027-02');
  assert.ok(february.walk().some(el => el.textContent === 'Abgestimmt'));
  assert.ok(!february.walk().some(el => el.textContent.includes('Wertabschluss offen')));
});
