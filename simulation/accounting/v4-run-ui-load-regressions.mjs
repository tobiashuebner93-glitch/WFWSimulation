import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createV4MacroRun, openV4MacroDay, closeV4MacroDay, createV4MacroSaveInput, restoreV4MacroRun } from './v4-run-kernel.js';
import { createV4T0136RunSave2Envelope } from './v4-run-save-2.js';
import { createV4InvoiceSource, advanceV4InvoiceSource, issueV4InvoiceSource } from './v4-run-invoice-source.js';
import { applyV4InvoiceSourceEvents, createV4T0136FinanceLedger } from './v4-t0136-finance-ledger.js';
import { issueWorkshopExampleInvoice } from './v4-linked-workshop-example.js';
import { createV4RunSaveEnvelope, fingerprintV4Json, fingerprintV4MacroInput, fingerprintV4MacroOutput } from './v4-run-save.js';

const elements = new Map();
const elementFor = id => {
  if (!elements.has(id)) elements.set(id, {
    id, textContent: '', innerHTML: '', className: '', disabled: false, value: '',
    classList: { toggle() {} }, listeners: {},
    addEventListener(type, listener) { this.listeners[type] = listener; },
  });
  return elements.get(id);
};
globalThis.document = { getElementById: elementFor };
function orderNode(tag) {
  return {
    tag, children: [], listeners: {}, value: '', textContent: '',
    append(...nodes) { this.children.push(...nodes); },
    replaceChildren() { this.children.length = 0; },
    setAttribute() {},
    setCustomValidity(message) { this.invalid = Boolean(message); },
    reportValidity() { return !this.invalid && this.children.every(child => child.reportValidity()); },
    addEventListener(type, handler) { this.listeners[type] = handler; },
    get valueAsNumber() { return Number(this.value); },
  };
}
const orderRoot = orderNode('section');
orderRoot.ownerDocument = { createElement: orderNode };
const procurementRoot = orderNode('section');
procurementRoot.ownerDocument = orderRoot.ownerDocument;
const babRoot = orderNode('section');
babRoot.ownerDocument = orderRoot.ownerDocument;
document.getElementById = id => id === 'freeOrders' ? orderRoot
  : id === 'physicalProcurement' ? procurementRoot : id === 'liveBab' ? babRoot : elementFor(id);

let savedRun = createV4MacroRun({ scenarioId: 'ui-import-test', seed: 'ui-import-seed' });
savedRun = await openV4MacroDay(savedRun);
savedRun = await closeV4MacroDay(savedRun);
const validJson = JSON.stringify(await createV4RunSaveEnvelope(createV4MacroSaveInput(savedRun)));
const injection = '<img src=x onerror=alert(1)>';
const untrustedRun = structuredClone(savedRun);
const untrustedRow = untrustedRun.runState.macroPeriods[0];
untrustedRow.sourceRef = injection;
untrustedRow.inputFingerprint = await fingerprintV4MacroInput(untrustedRow);
untrustedRow.outputFingerprint = await fingerprintV4MacroOutput(untrustedRow);
untrustedRun.runState.events[0].sourceRef = injection;
untrustedRun.runState.events[0].inputFingerprint = untrustedRow.inputFingerprint;
untrustedRun.runState.events[0].outputFingerprint = untrustedRow.outputFingerprint;
untrustedRun.financeState.dispoRateRefs[0].macroOutputFingerprint = untrustedRow.outputFingerprint;
const openFingerprint = await fingerprintV4Json({ runId: untrustedRun.identity.runId, date: '2027-01-01', lastClosedDate: null,
  macroOutputFingerprint: untrustedRow.outputFingerprint, pendingMacro: null, seed: untrustedRun.identity.seed });
untrustedRun.runState.dayOpenFingerprints['2027-01-01'] = openFingerprint;
untrustedRun.runState.dayCloseFingerprints['2027-01-01'] = await fingerprintV4Json({ runId: untrustedRun.identity.runId,
  date: '2027-01-01', dayOpenFingerprint: openFingerprint, dayState: 'closed' });
const untrustedJson = JSON.stringify(await createV4RunSaveEnvelope(createV4MacroSaveInput(untrustedRun)));
const invalidPendingEnvelope = structuredClone(await createV4RunSaveEnvelope(createV4MacroSaveInput(savedRun)));
invalidPendingEnvelope.runState.pendingMacroPeriods = [{ period: injection, status: 'PENDING',
  reason: 'missing_or_invalid_spi_input', sourceRef: null, financeEffect: 'none' }];
invalidPendingEnvelope.integrity.runStateFingerprint = await fingerprintV4Json(invalidPendingEnvelope.runState);
const unsignedIntegrity = { ...invalidPendingEnvelope.integrity };
delete unsignedIntegrity.envelopeFingerprint;
invalidPendingEnvelope.integrity.envelopeFingerprint = await fingerprintV4Json({ ...invalidPendingEnvelope, integrity: unsignedIntegrity });
const invalidPendingJson = JSON.stringify(invalidPendingEnvelope);
await import('./run.js');
const loadHandler = elementFor('loadFile').listeners.change;
assert.equal(typeof loadHandler, 'function', 'UI import listener is registered on the file input');

await loadHandler({ target: { files: [{ text: async () => validJson }], value: 'selected.json' } });
assert.match(elementFor('notice').textContent, /vollständig geladen/, 'valid file reports a successful load');
assert.match(elementFor('heroDate').textContent, /04\. Jan\. 2027/, 'UI is replaced with the restored run cursor');
await loadHandler({ target: { files: [{ text: async () => untrustedJson }], value: 'untrusted.json' } });
assert.match(elementFor('eventList').innerHTML, /&lt;img src=x onerror=alert\(1\)&gt;/, 'untrusted source reference is rendered as text');
assert.doesNotMatch(elementFor('eventList').innerHTML, /<img src=x/, 'untrusted source reference cannot inject markup');
assert.doesNotMatch(elementFor('monthRows').innerHTML, /<img src=x/, 'month table contains no injected markup');
await loadHandler({ target: { files: [{ text: async () => invalidPendingJson }], value: 'invalid-pending.json' } });
assert.match(elementFor('notice').textContent, /Laden abgebrochen/, 'HTML-like pending period is rejected before rendering');
assert.doesNotMatch(elementFor('monthRows').innerHTML, /<img src=x/, 'rejected pending period cannot reach the month table');

const validCursorAfterLoad = elementFor('heroDate').textContent;
await loadHandler({ target: { files: [{ text: async () => '{"saveVersion":"tampered"}' }], value: 'bad.json' } });
assert.match(elementFor('notice').textContent, /Laden abgebrochen/, 'invalid file reports a fail-closed rejection');
assert.equal(elementFor('heroDate').textContent, validCursorAfterLoad, 'invalid import does not replace the current run');
assert.equal(elementFor('loadFile').value, '', 'file input resets so the same file can be selected again');
const click = id => elementFor(id).listeners.click();
await click('exampleInvoiceBtn');
assert.match(elementFor('notice').textContent, /Beispielrechnung erstellt/);
assert.equal(elementFor('financeStatus').textContent, 'Offen');
assert.match(elementFor('financeBank').textContent, /10\.000,00/);
assert.match(elementFor('financeReceivable').textContent, /119,00/);
assert.match(elementFor('financeDue').textContent, /18\. Januar 2027/);
await click('exampleInvoiceBtn');
assert.match(elementFor('financeReceivable').textContent, /119,00/);

let download;
const createObjectURL = URL.createObjectURL;
const revokeObjectURL = URL.revokeObjectURL;
URL.createObjectURL = blob => { download = blob; return 'blob:test'; };
URL.revokeObjectURL = () => {};
document.createElement = () => ({ click() {}, remove() {} });
document.body = { append() {} };
let unpaidJson;
try {
  await click('saveBtn');
  unpaidJson = await download.text();
} finally {
  URL.createObjectURL = createObjectURL;
  URL.revokeObjectURL = revokeObjectURL;
}
assert.equal(JSON.parse(unpaidJson).saveVersion, 'V4-RUN-SAVE-2');
for (let index = 0; index < 10; index++) await click('advanceBtn');
assert.equal(elementFor('financeStatus').textContent, 'Bezahlt');
assert.match(elementFor('financeLastEntry').textContent, /Soll Bank.*119,00.*Haben Forderungen.*119,00/);
assert.match(elementFor('financeBank').textContent, /10\.119,00/);
assert.match(elementFor('financeReceivable').textContent, /0,00/);
const invalidFinance = JSON.parse(unpaidJson);
invalidFinance.financeLedger.balances.bankCents += 1;
const cursorBeforeInvalid = elementFor('heroDate').textContent;
const load = text => loadHandler({ target: { files: [{ text: async () => text }], value: 'fixture.json' } });
await load(JSON.stringify(invalidFinance));
assert.match(elementFor('notice').textContent, /Laden abgebrochen/);
assert.equal(elementFor('heroDate').textContent, cursorBeforeInvalid);
assert.equal(elementFor('financeStatus').textContent, 'Bezahlt');
await load(unpaidJson);
assert.match(elementFor('notice').textContent, /vollständig geladen/);
assert.equal(elementFor('financeStatus').textContent, 'Offen');
for (let index = 0; index < 10; index++) await click('advanceBtn');
assert.match(elementFor('financeBank').textContent, /10\.119,00/);
await load(validJson);
assert.equal(elementFor('financeStatus').textContent, 'Noch keine Rechnung');
await click('workshopExampleBtn');
assert.match(elementFor('workshopResult').textContent, /Lieferschein.*Materialanteil.*20,00/);
assert.match(elementFor('workshopBank').textContent, /9\.960,00/);
assert.match(elementFor('workshopSupplierPayment').textContent, /-40,00/);
URL.createObjectURL = blob => { download = blob; return 'blob:test'; };
URL.revokeObjectURL = () => {};
let workshopJson;
try {
  await click('saveBtn');
  workshopJson = await download.text();
} finally {
  URL.createObjectURL = createObjectURL;
  URL.revokeObjectURL = revokeObjectURL;
}
assert.equal(JSON.parse(workshopJson).invoiceSource.invoices[0].sourceRef, 'example:workshop:v1:LS-01');
const priorWorkshop = elementFor('workshopResult').textContent;
await load(validJson);
assert.equal(elementFor('workshopResult').textContent, '—');
await load(workshopJson);
assert.equal(elementFor('workshopResult').textContent, priorWorkshop);
for (let index = 0; index < 10; index++) await click('advanceBtn');
assert.match(elementFor('workshopBank').textContent, /10\.079,00/);
assert.equal(elementFor('financeStatus').textContent, 'Bezahlt');
const workshopEnvelope = JSON.parse(workshopJson);
assert.equal(workshopEnvelope.versions.invoiceSource, 'V4-RUN-INVOICE-SOURCE-2');
const { financeOpening } = workshopEnvelope;
let wrongSource = createV4InvoiceSource({ runId: financeOpening.runId, customerProfilesById: { beispielkunde: 'on_time' } });
for (const day of ['2027-01-01', '2027-01-04']) wrongSource = advanceV4InvoiceSource(wrongSource, day);
const originalInvoice = workshopEnvelope.invoiceSource.invoices[0];
assert.throws(() => issueWorkshopExampleInvoice(wrongSource, [], originalInvoice), /Versandbeleg/);
wrongSource = issueV4InvoiceSource(wrongSource, { ...originalInvoice, orderId: 'falscher-auftrag' });
const wrongLedger = applyV4InvoiceSourceEvents(createV4T0136FinanceLedger({
  runId: financeOpening.runId, openingBalances: financeOpening.balances, openingFingerprint: financeOpening.fingerprint,
}), wrongSource);
const wrongEnvelope = await createV4T0136RunSave2Envelope({
  macroRunInput: createV4MacroSaveInput(await restoreV4MacroRun(workshopEnvelope.macroEnvelope)),
  invoiceSource: wrongSource, financeOpening, financeLedger: wrongLedger,
});
const cursorBeforeWrongOrder = elementFor('heroDate').textContent;
await load(JSON.stringify(wrongEnvelope));
assert.match(elementFor('notice').textContent, /Werkstattrechnung stimmt nicht/);
assert.equal(elementFor('heroDate').textContent, cursorBeforeWrongOrder);
assert.match(elementFor('workshopBank').textContent, /10\.079,00/);
const openingJson = JSON.stringify(await createV4RunSaveEnvelope(createV4MacroSaveInput(
  createV4MacroRun({ scenarioId: 'ui-live-opening', seed: 'opening' }),
)));
async function downloadLive() {
  URL.createObjectURL = blob => { download = blob; return 'blob:test'; };
  URL.revokeObjectURL = () => {};
  try {
    await click('saveBtn');
    return JSON.parse(await download.text());
  } finally {
    URL.createObjectURL = createObjectURL;
    URL.revokeObjectURL = revokeObjectURL;
  }
}
const closureFields = ['freeOrderCloseBank', 'freeOrderCloseWorkshopAp', 'freeOrderCloseAssets',
  'freeOrderCloseLiabilities', 'freeOrderCloseResult', 'freeOrderCloseCogs', 'freeOrderCloseCorrections',
  'freeOrderCloseAr', 'freeOrderCloseTax'];
const readClosure = () => closureFields.map(id => elementFor(id).textContent);
if (process.argv.includes('--verify-completed-close')) {
  const { completedClose, finalBalances } = JSON.parse(readFileSync(0, 'utf8'));
  await load(JSON.stringify(completedClose));
  assert.match(elementFor('notice').textContent, /vollständig geladen/);
  assert.deepEqual(await downloadLive(), completedClose);
  assert.deepEqual(readClosure(), finalBalances);
  process.exit(0);
}
for (const scenario of ['payment', 'default']) {
  await load(openingJson);
  elementFor('liveOrderScenario').value = scenario;
  await click('liveOrderStart');
  assert.equal(elementFor('advanceBtn').disabled, true);
  const start = await downloadLive();
  for (let step = 0; step < 6; step++) await click('liveOrderNext');
  const shipped = await downloadLive();
  assert.equal(shipped.save2.financeOpening.runId, start.save2.financeOpening.runId);
  assert.equal(shipped.save2.invoiceSource.invoices.some(invoice => invoice.invoiceId === 'AR-01'), false);
  const shippedCursor = elementFor('heroDate').textContent;
  await load(JSON.stringify({ ...shipped, save2: start.save2 }));
  assert.match(elementFor('notice').textContent, /Laden abgebrochen/);
  assert.equal(elementFor('heroDate').textContent, shippedCursor);
  await click('liveOrderNext');
  assert.equal(elementFor('financeStatus').textContent, 'Offen');
  assert.match(elementFor('financeReceivable').textContent, /119,00/);
  assert.match(elementFor('financeBank').textContent, /9\.940,00/);
  assert.equal(elementFor('liveOrderNext').textContent,
    scenario === 'payment' ? 'Zahlung verbuchen und Januar abschließen' : 'Januar abschließen');
  await click('liveOrderNext');
  assert.equal(elementFor('liveOrderNext').textContent,
    scenario === 'payment' ? 'Auftrag abschließen' : 'Forderung im Februar abschließen');
  await click('liveOrderNext');
  const finished = await downloadLive();
  assert.match(elementFor('liveOrderStatus').textContent, scenario === 'payment' ? /10\.059,00/ : /9\.940,00/);
  assert.equal(elementFor('financeStatus').textContent, scenario === 'payment' ? 'Bezahlt' : 'Ausgefallen');
  assert.match(elementFor('financeReceivable').textContent, /0,00/);
  assert.match(elementFor('financeLastEntry').textContent, scenario === 'payment' ? /Soll Bank/ : /Soll SimTAX/);
  assert.match(elementFor('liveOrderClose').textContent, /Januarabschluss/);
  assert.equal(finished.save2.invoiceSource.invoices.filter(invoice => invoice.invoiceId === 'AR-01').length, 1);
  assert.equal(finished.save2.financeLedger.journalEvents.filter(event =>
    event.invoiceId === 'AR-01' && event.type === 'simtax_default_correction').length, scenario === 'default' ? 1 : 0);
  await load(JSON.stringify(shipped));
  assert.match(elementFor('notice').textContent, /geprüft und geladen/);
  assert.equal(elementFor('heroDate').textContent, shippedCursor);
  assert.match(elementFor('liveOrderEvidence').textContent, /LS-01/);
  assert.doesNotMatch(elementFor('liveOrderEvidence').textContent, /AR-01/);
  assert.equal(elementFor('financeStatus').textContent, 'Noch keine Rechnung');
  for (let step = 0; step < 3; step++) await click('liveOrderNext');
  assert.deepEqual(await downloadLive(), finished);
}
await load(openingJson);
const findNode = (root, predicate) => predicate(root) ? root
  : root.children.map(child => findNode(child, predicate)).find(Boolean);
const form = findNode(orderRoot, node => node.tag === 'form');
const createOrder = async (name, quantity, price, material = ['', '', '']) => {
  const inputs = form.children.filter(node => node.tag === 'label').map(label => label.children[1]);
  [inputs[0].value, inputs[1].value, inputs[2].value, inputs[3].value, inputs[4].value, inputs[5].value] = [name, quantity, price, ...material];
  await form.listeners.submit({ preventDefault() {} });
};
const orderAction = async (name, label) => {
  const heading = node => node.tag === 'h3' && node.textContent === name;
  const row = findNode(orderRoot, node => node.tag === 'article' && node.children.some(heading));
  const action = findNode(row, node => node.tag === 'button' && node.textContent === label);
  await action.listeners.click();
};
await createOrder('Halterung', '2', '120,00');
await createOrder('Distanzring', '1', '80,00');
await orderAction('Halterung', 'Fertigung bestätigen');
await orderAction('Halterung', 'Versand bestätigen');
const freeShipped = await downloadLive();
assert.equal(freeShipped.orders.orders.length, 2);
assert.equal(freeShipped.orders.finishedEvents.length, 2);
assert.equal(freeShipped.save2.invoiceSource.invoices.length, 0);
await orderAction('Halterung', 'Rechnung stellen');
const freeInvoiced = await downloadLive();
assert.equal(freeInvoiced.save2.invoiceSource.invoices[0].grossCents, 14280);
await load(JSON.stringify(freeInvoiced.save2));
assert.match(elementFor('notice').textContent, /Versandbelege/);
assert.deepEqual(await downloadLive(), freeInvoiced);
const incomplete = { ...freeInvoiced, orders: freeShipped.orders };
const { fingerprint: _, ...unsigned } = incomplete;
incomplete.fingerprint = await fingerprintV4Json(unsigned);
await load(JSON.stringify(incomplete));
assert.match(elementFor('notice').textContent, /Laden abgebrochen/);
assert.deepEqual(await downloadLive(), freeInvoiced);
await load(JSON.stringify(freeShipped));
await orderAction('Halterung', 'Rechnung stellen');
assert.deepEqual(await downloadLive(), freeInvoiced);
assert.match(elementFor('freeOrderCloseDetail').textContent, /Monatswechsel/);
for (let day = 0; day < 25 && !/^01\. Feb/.test(elementFor('heroDate').textContent); day++) await click('advanceBtn');
assert.match(elementFor('heroDate').textContent, /^01\. Feb/);
assert.equal(elementFor('freeOrderCloseStatus').textContent, 'Kundenbuch abgeglichen');
assert.match(elementFor('freeOrderCloseDetail').textContent, /2027-01/);
assert.match(elementFor('freeOrderCloseBank').textContent, /10\.142,80/);
assert.match(elementFor('freeOrderCloseAr').textContent, /0,00/);
assert.match(elementFor('freeOrderCloseTax').textContent, /22,80/);
const afterMonth = await downloadLive();
await load(openingJson);
assert.equal(elementFor('freeOrderMonthClose').hidden, true);
await load(JSON.stringify(afterMonth));
assert.equal(elementFor('freeOrderMonthClose').hidden, false);
assert.match(elementFor('freeOrderCloseBank').textContent, /10\.142,80/);
await load(openingJson);
const purchasingForm = findNode(procurementRoot, node => node.tag === 'form');
const buyInputs = purchasingForm.children.filter(node => node.tag === 'label').map(label => label.children[1]);
const terms = ['Lieferwerk', 'Stahl', 'kg', '10', '2027-01-05'];
buyInputs.forEach((input, index) => { input.value = terms[index]; });
await purchasingForm.listeners.submit({ preventDefault() {} });
const receiveButton = () => findNode(procurementRoot, node => node.tag === 'button' && node.textContent === 'Wareneingang bestätigen');
assert.equal(receiveButton().disabled, true);
await createOrder('Winkel', '2', '120,00', ['Stahl', 'kg', '4']);
const beforeReceipt = await downloadLive();
await orderAction('Winkel', 'Fertigung bestätigen');
assert.match(elementFor('notice').textContent, /Bestand|Material/i);
assert.deepEqual(await downloadLive(), beforeReceipt);
assert.equal(receiveButton().disabled, false);
await receiveButton().listeners.click();
assert.ok(findNode(procurementRoot, node => node.textContent === 'Stahl: 10 kg'));
await orderAction('Winkel', 'Fertigung bestätigen');
assert.ok(findNode(procurementRoot, node => node.textContent === 'Stahl: 6 kg'));
const afterConsumption = await downloadLive();
assert.equal(afterConsumption.save2.financeLedger.balances.bankCents, 1000000);
await load(JSON.stringify(beforeReceipt));
assert.equal(receiveButton().disabled, false);
await load(JSON.stringify(afterConsumption));
assert.ok(findNode(procurementRoot, node => node.textContent === 'Stahl: 6 kg'));
const { fingerprint: _receiptFingerprint, ...duplicateDay } = structuredClone(beforeReceipt);
const purchaseAction = duplicateDay.procurement.actions[0];
purchaseAction.expectedDate = purchaseAction.date;
duplicateDay.procurement.actions.push({ type: 'receive', date: purchaseAction.date, orderLineId: 'BEST-1' });
await load(JSON.stringify({ ...duplicateDay, fingerprint: await fingerprintV4Json(duplicateDay) }));
assert.match(elementFor('notice').textContent, /mehrere tagesabschließende Aktionen/);
assert.deepEqual(await downloadLive(), afterConsumption);
const invoiceForm = findNode(procurementRoot, node => node.tag === 'form'
  && node.children.some(child => child.textContent === 'Rechnung erfassen'));
const invoiceInputs = invoiceForm.children.filter(node => node.tag === 'label').map(label => label.children[1]);
invoiceInputs[0].value = 'L-2027-40';
invoiceInputs[1].value = '40,00';
await invoiceForm.listeners.submit({ preventDefault() {} });
const invoicedProcurement = await downloadLive();
assert.equal(invoicedProcurement.supplierInvoices[0].amountCents, 4000);
assert.equal(invoicedProcurement.save2.financeLedger.balances.bankCents, 1000000);
await load(JSON.stringify(invoicedProcurement));
assert.deepEqual(await downloadLive(), invoicedProcurement);
const { fingerprint: _supplierHash, ...wrongReceipt } = structuredClone(invoicedProcurement);
wrongReceipt.supplierInvoices[0].receiptId = 'WE-99';
await load(JSON.stringify({ ...wrongReceipt, fingerprint: await fingerprintV4Json(wrongReceipt) }));
assert.match(elementFor('notice').textContent, /Laden abgebrochen/);
assert.deepEqual(await downloadLive(), invoicedProcurement);
for (let day = 0; day < 25 && !/^01\. Feb/.test(elementFor('heroDate').textContent); day++) await click('advanceBtn');
assert.match(elementFor('heroDate').textContent, /^01\. Feb/);
assert.match(elementFor('freeOrderCloseAp').textContent, /40,00/);
const januarySupplierClose = await downloadLive();
const { fingerprint: _calendarHash, ...weekendInvoice } = structuredClone(januarySupplierClose);
weekendInvoice.supplierInvoices[0].date = '2027-01-09';
await load(JSON.stringify({ ...weekendInvoice, fingerprint: await fingerprintV4Json(weekendInvoice) }));
assert.match(elementFor('notice').textContent, /abgeschlossenen Arbeitstag/);
assert.deepEqual(await downloadLive(), januarySupplierClose);
const payButton = findNode(procurementRoot, node => node.textContent === 'Rechnung vollständig bezahlen');
await payButton.listeners.click();
assert.match(elementFor('financeBank').textContent, /9\.960,00/);
assert.match(elementFor('freeOrderCloseAp').textContent, /40,00/);
const paidSupplier = await downloadLive();
assert.deepEqual(paidSupplier.supplierPayments, [{ invoiceId: 'ER-WE-1', date: '2027-02-01' }]);
await load(JSON.stringify(paidSupplier));
assert.match(elementFor('financeBank').textContent, /9\.960,00/);
assert.equal(findNode(procurementRoot, node => node.textContent === 'Rechnung vollständig bezahlen'), undefined);
for (let day = 0; day < 25 && !/^01\. März/.test(elementFor('heroDate').textContent); day++) await click('advanceBtn');
assert.match(elementFor('freeOrderCloseDetail').textContent, /2027-02/);
assert.match(elementFor('freeOrderCloseAp').textContent, /0,00/);
assert.match(elementFor('freeOrderCloseBank').textContent, /9\.960,00/);
await load(JSON.stringify(beforeReceipt));
await receiveButton().listeners.click();
const valuedInvoiceForm = findNode(procurementRoot, node => node.tag === 'form'
  && node.children.some(child => child.textContent === 'Rechnung erfassen'));
const valuedInvoiceInputs = valuedInvoiceForm.children.filter(node => node.tag === 'label').map(label => label.children[1]);
valuedInvoiceInputs[0].value = 'STAHL-40';
valuedInvoiceInputs[1].value = '40,00';
await valuedInvoiceForm.listeners.submit({ preventDefault() {} });
await orderAction('Winkel', 'Fertigung bestätigen');
await orderAction('Winkel', 'Versand bestätigen');
assert.ok(findNode(orderRoot, node => /Materialanteil beim Versand: 16,00/.test(node.textContent)));
assert.ok(findNode(orderRoot, node => node.textContent === 'Vollständige Herstellkosten offen.'));
const valuedShipmentSave = await downloadLive();
await load(JSON.stringify(valuedShipmentSave));
assert.ok(findNode(orderRoot, node => /Materialanteil beim Versand: 16,00/.test(node.textContent)));
const recordBab = async (recordType, values) => {
  const form = findNode(babRoot, node => node.recordType === recordType);
  const fields = form.children.filter(node => node.tag === 'label').map(label => label.children[1]);
  values.forEach((value, index) => { fields[index].value = value; });
  await form.listeners.submit({ preventDefault() {} });
};
await recordBab('cost', ['WK-20', '2027-01-06', '20,00']);
assert.ok(findNode(babRoot, node => /Flächenanteile fehlen/.test(node.textContent)));
await recordBab('area', ['FL-1', '2027-01-06', '2', '2', '6']);
await recordBab('usage', ['ZEIT-1', 'FE-AUF-1', '40']);
assert.ok(findNode(babRoot, node => /gemessene Nutzung der Hilfskostenstelle fehlt/.test(node.textContent)));
await recordBab('support', ['NUTZ-1', '2027-01-06', '0', '2']);
assert.ok(findNode(babRoot, node => /Verteilung berechnet/.test(node.textContent)));
assert.ok(findNode(babRoot, node => /Ist-Verrechnungssatz Fertigung: 24,00.*je Stunde/.test(node.textContent)));
assert.ok(findNode(babRoot, node => /Ungenutzte Kapazität: offen/.test(node.textContent)));
assert.ok(findNode(babRoot, node => /FE-AUF-1: 16,00.*Werkstattanteil/.test(node.textContent)));
assert.ok(findNode(babRoot, node => /Material und Werkstattanteil: 32,00/.test(node.textContent)));
assert.ok(findNode(babRoot, node => /Materialbeleg ME-1.*16,00/.test(node.textContent)));
assert.ok(findNode(babRoot, node => /Nutzungsbeleg NUTZ-1/.test(node.textContent)));
const capacityMinutes = findNode(babRoot, node => node.tag === 'label' && /^Verfügbare Fertigungsminuten/.test(node.textContent)).children[1];
const capacityBeleg = findNode(babRoot, node => node.tag === 'label' && node.textContent === 'Kapazitätsbeleg').children[1];
const beforeCapacity = await downloadLive();
capacityMinutes.value = '100';
capacityMinutes.listeners.change();
assert.ok(findNode(babRoot, node => /Ungenutzte Kapazität: offen/.test(node.textContent)));
capacityBeleg.value = 'PLAN-JAN';
capacityBeleg.listeners.change();
assert.ok(findNode(babRoot, node => /PLAN-JAN.*100 Minuten verfügbar.*40 Minuten belegt.*60 Minuten/.test(node.textContent)));
capacityMinutes.value = '20';
capacityMinutes.listeners.change();
assert.ok(findNode(babRoot, node => /Überlast: 20 Minuten/.test(node.textContent)));
assert.deepEqual(await downloadLive(), beforeCapacity);
const savedBab = await downloadLive();
assert.equal(savedBab.babRecords.length, 4);
await load(JSON.stringify(savedBab));
assert.ok(findNode(babRoot, node => /WK-20.*20,00/.test(node.textContent)));
const { fingerprint: _babHash, ...invalidBab } = structuredClone(savedBab);
invalidBab.babRecords[2].fields.lotId = 'FE-fremd';
await load(JSON.stringify({ ...invalidBab, fingerprint: await fingerprintV4Json(invalidBab) }));
assert.match(elementFor('notice').textContent, /Laden abgebrochen/);
assert.deepEqual(await downloadLive(), savedBab);
await click('advanceBtn');
assert.ok(findNode(orderRoot, node => /Belegte Herstellkosten: 32,00/.test(node.textContent)));
assert.ok(findNode(orderRoot, node => /Korrekturbuchung offen/.test(node.textContent)));
const savedValue = await downloadLive();
await load(JSON.stringify(savedValue));
assert.ok(findNode(orderRoot, node => /Belegte Herstellkosten: 32,00/.test(node.textContent)));
await orderAction('Winkel', 'Rechnung stellen');
await findNode(procurementRoot, node => node.textContent === 'Rechnung vollständig bezahlen').listeners.click();
const beforeCustomerPayment = await downloadLive();
await load(JSON.stringify(beforeCustomerPayment));
for (let day = 0; day < 25 && !/^01\. Feb/.test(elementFor('heroDate').textContent); day++) await click('advanceBtn');
assert.match(elementFor('heroDate').textContent, /^01\. Feb/);
assert.match(elementFor('freeOrderCloseWorkshopAp').textContent, /20,00/);
const payWorkshop = () => findNode(babRoot, node => node.textContent === 'Werkstattbeleg vollständig bezahlen');
assert.match(elementFor('freeOrderCloseAp').textContent, /0,00/);
assert.match(elementFor('freeOrderCloseAr').textContent, /0,00/);
assert.match(elementFor('freeOrderCloseBank').textContent, /10\.102,80/);
const combinedClose = await downloadLive();
await load(JSON.stringify(combinedClose));
assert.match(elementFor('freeOrderCloseBank').textContent, /10\.102,80/);
assert.match(elementFor('freeOrderCloseWorkshopAp').textContent, /20,00/);
await payWorkshop().listeners.click();
assert.match(elementFor('financeBank').textContent, /10\.082,80/);
assert.match(elementFor('freeOrderCloseWorkshopAp').textContent, /20,00/);
const paidWorkshopSave = await downloadLive();
assert.deepEqual(paidWorkshopSave.workshopPayments, [{ sourceRef: 'WK-20', date: '2027-02-01' }]);
await load(JSON.stringify(paidWorkshopSave));
assert.match(elementFor('financeBank').textContent, /10\.082,80/);
assert.equal(payWorkshop(), undefined);
const januaryPreBooking = elementFor('freeOrderCloseResult').textContent;
await click('productionBook');
assert.match(elementFor('notice').textContent, /Herstellkosten gebucht/);
assert.ok(findNode(orderRoot, node => /Herstellkosten gebucht: 32,00/.test(node.textContent)));
assert.equal(elementFor('freeOrderCloseResult').textContent, januaryPreBooking);
const savedBooking = await downloadLive();
assert.deepEqual(savedBooking.productionBookingDates, ['2027-02-02']);
await click('productionBook');
assert.deepEqual(await downloadLive(), savedBooking);
const { fingerprint: _sourceBindingHash, ...changedBookingSource } = structuredClone(savedBooking);
changedBookingSource.babRecords[0].fields.amountCents = 2500;
await load(JSON.stringify({ ...changedBookingSource, fingerprint: await fingerprintV4Json(changedBookingSource) }));
assert.match(elementFor('notice').textContent, /gespeicherten Buchungsnachweis/);
assert.deepEqual(await downloadLive(), savedBooking);
await load(JSON.stringify(savedBooking));
assert.match(elementFor('productionBookStatus').textContent, /02\. Februar/);
const { fingerprint: _bookingHash, ...duplicateBooking } = structuredClone(savedBooking);
duplicateBooking.productionBookingDates.push('2027-02-02');
await load(JSON.stringify({ ...duplicateBooking, fingerprint: await fingerprintV4Json(duplicateBooking) }));
assert.match(elementFor('notice').textContent, /Laden abgebrochen/);
assert.deepEqual(await downloadLive(), savedBooking);
for (let day = 0; day < 25 && !/^01\. März/.test(elementFor('heroDate').textContent); day++) await click('advanceBtn');
assert.match(elementFor('freeOrderCloseDetail').textContent, /2027-02/);
assert.match(elementFor('freeOrderCloseBank').textContent, /10\.082,80/);
assert.match(elementFor('freeOrderCloseWorkshopAp').textContent, /0,00/);
assert.match(elementFor('freeOrderCloseCogs').textContent, /32,00/);
assert.match(elementFor('freeOrderCloseResult').textContent, /-16,00/);
assert.match(elementFor('freeOrderCloseMovement').textContent, /-20,00/);
assert.match(elementFor('freeOrderCloseAssets').textContent, /10\.106,80/);
assert.equal(elementFor('freeOrderCloseLiabilities').textContent, elementFor('freeOrderCloseAssets').textContent);
for (let day = 0; day < 25 && !/^01\. Apr/.test(elementFor('heroDate').textContent); day++) await click('advanceBtn');
assert.match(elementFor('freeOrderCloseDetail').textContent, /2027-03/);
assert.match(elementFor('freeOrderCloseAssets').textContent, /10\.106,80/);
assert.match(elementFor('freeOrderCloseResult').textContent, /0,00/);
assert.match(elementFor('freeOrderCloseMovement').textContent, /0,00/);
assert.match(elementFor('freeOrderCloseCogs').textContent, /0,00/);
await load(JSON.stringify(savedBooking));
const historicJanuary = elementFor('freeOrderCloseResult').textContent;
elementFor('liveBabPeriod').listeners.change({ target: { value: '2027-01' } });
await recordBab('cost', ['WK-SPAET', '2027-01-06', '5,00']);
assert.match(elementFor('notice').textContent, /Istbeleg für den BAB erfasst/);
const openCorrection = await downloadLive();
for (let day = 0; day < 25 && !/^01\. März/.test(elementFor('heroDate').textContent); day++) await click('advanceBtn');
assert.notEqual(elementFor('freeOrderCloseStatus').textContent, 'Belegter Abschluss abgestimmt');
assert.match(elementFor('freeOrderCloseDetail').textContent, /Korrekturen warten auf Buchung/);
await load(JSON.stringify(openCorrection));
await click('productionBook');
assert.match(elementFor('notice').textContent, /Herstellkosten gebucht/);
assert.ok(findNode(orderRoot, node => /Herstellkosten gebucht: 36,00/.test(node.textContent)));
assert.equal(elementFor('freeOrderCloseResult').textContent, historicJanuary);
const correctedBooking = await downloadLive();
assert.deepEqual(correctedBooking.productionBookingDates, ['2027-02-02', '2027-02-03']);
await click('productionBook');
assert.deepEqual(await downloadLive(), correctedBooking);
await load(JSON.stringify(correctedBooking));
assert.ok(findNode(orderRoot, node => /Herstellkosten gebucht: 36,00/.test(node.textContent)));
for (let day = 0; day < 25 && !/^01\. März/.test(elementFor('heroDate').textContent); day++) await click('advanceBtn');
assert.equal(elementFor('freeOrderCloseStatus').textContent, 'Belegter Abschluss abgestimmt');
assert.match(elementFor('freeOrderCloseCogs').textContent, /36,00/);
assert.match(elementFor('freeOrderCloseResult').textContent, /-21,00/);
assert.match(elementFor('freeOrderCloseWorkshopAp').textContent, /5,00/);
assert.match(elementFor('freeOrderCloseBank').textContent, /10\.082,80/);
assert.match(elementFor('freeOrderCloseCorrections').textContent, /2027-02-03.*LS-AUF-1.*4,00/);
assert.match(elementFor('freeOrderCloseCorrections').textContent, /Ursprungsbuchung 2027-02-02 · warenausgang:LS-AUF-1/);
const postingTrace = elementFor('freeOrderPostingTrace').innerHTML;
assert.match(postingTrace, /korrektur:2027-02-03:warenausgang:LS-AUF-1/);
assert.match(postingTrace, /Beleg LS-AUF-1 · Korrektur zu warenausgang:LS-AUF-1/);
assert.match(postingTrace, /Soll Herstellkosten des Umsatzes 4,00/);
assert.match(postingTrace, /Haben Fertigware 4,00/);
const correctionTrace = postingTrace.slice(postingTrace.lastIndexOf('Korrektur zu warenausgang:LS-AUF-1'));
assert.match(correctionTrace, /Vor der Korrektur.*Kostenträger AUF-1 · Los FE-AUF-1 · BAB-Monat 2027-01/s);
assert.match(correctionTrace, /Vor der Korrektur.*Beleg WK-20.*Zum Buchungsstand.*Beleg WK-SPAET/s);
const accountFilter = elementFor('freeOrderPostingAccount');
accountFilter.value = 'Herstellkosten des Umsatzes';
accountFilter.listeners.change();
assert.match(elementFor('freeOrderPostingAccountSummary').textContent,
  /2027-02.*Herstellkosten des Umsatzes.*Eröffnung 0,00.*Bewegung 36,00.*Schluss 36,00/);
assert.match(elementFor('freeOrderPostingTrace').innerHTML, /korrektur:2027-02-03:warenausgang:LS-AUF-1/);
assert.doesNotMatch(elementFor('freeOrderPostingTrace').innerHTML, /korrektur:2027-02-03:umlage/);
assert.match(elementFor('freeOrderCloseAssets').textContent, /10\.106,80/);
assert.equal(elementFor('freeOrderCloseLiabilities').textContent, elementFor('freeOrderCloseAssets').textContent);
assert.match(elementFor('freeOrderCloseMovement').textContent, /-20,00/);
assert.match(elementFor('freeOrderCloseDetail').textContent, /Personalabrechnung.*Steuerzahlungen.*Kredit und Dispo/);
assert.ok(findNode(orderRoot, node => node.textContent === 'Bezahlt'));
assert.match(elementFor('monthRows').innerHTML, /Preisindex für diesen Monat fehlt oder ist ungültig/);
await click('advanceBtn');
assert.match(elementFor('monthRows').innerHTML, /fehlenden Daten des Vormonats/);
const completedClose = await downloadLive();
const finalBalances = readClosure();
const recovery = spawnSync(process.execPath, [fileURLToPath(import.meta.url), '--verify-completed-close'], {
  input: JSON.stringify({ completedClose, finalBalances }), encoding: 'utf8', timeout: 30000, windowsHide: true,
});
assert.equal(recovery.status, 0, recovery.stderr || recovery.error?.message);
for (const damage of [
  payload => { delete payload.babRecords; },
  payload => { payload.babRecords.find(row => row.fields.sourceRef === 'WK-SPAET').fields.amountCents += 1; },
]) {
  const { fingerprint: discarded, ...payload } = structuredClone(completedClose);
  damage(payload);
  await load(JSON.stringify({ ...payload, fingerprint: await fingerprintV4Json(payload) }));
  assert.match(elementFor('notice').textContent, /Laden abgebrochen/);
  assert.deepEqual(await downloadLive(), completedClose);
  assert.deepEqual(readClosure(), finalBalances);
}
await load(JSON.stringify(completedClose));
assert.deepEqual(await downloadLive(), completedClose);
assert.deepEqual(readClosure(), finalBalances);
console.log('V4 UI handler regressions: PASS (legacy and current saves, physical procurement, stock consumption, month close and rejection checks)');
