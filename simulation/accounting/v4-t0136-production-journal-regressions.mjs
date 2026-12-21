import assert from 'node:assert/strict';
import { projectV4LiveBab } from './v4-t0136-live-bab.js';
import { projectV4LiveProductionCosts } from './v4-t0136-live-production-costs.js';
import { reconcileV4MonthlyJournal } from './v4-t0136-monthly-reconciliation.js';
import { proposeV4ProductionJournal } from './v4-t0136-production-journal.js';
import { projectV4WorkshopJournal } from './v4-t0136-workshop-journal.js';

const runId = 'V4|production-journal';
const date = '2027-01-29';
const throughDate = '2027-02-02';
const earliestOpenDate = '2027-02-01';
const material = { materialId: 'Stahl', unit: 'kg', quantity: 4 };
const lot = { id: 'FE-AUF-1', type: 'finished_lot', runId, date,
  sku: 'Winkel', sequence: 1, quantity: 2, orderId: 'AUF-1', costCents: null };
const shipment = { id: 'LS-AUF-2', type: 'shipment', runId,
  date: earliestOpenDate, sku: lot.sku, quantity: 1, orderId: 'AUF-2' };
const liveOrders = { runId, orders: [{ id: lot.orderId, lotId: lot.id, material }],
  finishedEvents: [lot, shipment] };
const issue = { ...material, id: 'ME-1', type: 'material_issue', runId, date,
  orderId: lot.orderId, costObjectId: lot.orderId, lotId: lot.id, costCents: 1600 };
const materialValuation = { valuedConsumptions: [issue], pendingConsumptions: [] };
const costSource = { sourceRef: 'WK-1', date, amountCents: 2000 };
const projection = projectV4LiveBab({
  runId, period: '2027-01', costSources: [costSource],
  areaUsage: [
    { id: 'support', kind: 'support', areaUnits: 0, sourceRef: 'FL-1', date },
    { id: 'admin', kind: 'admin', areaUnits: 2, sourceRef: 'FL-2', date },
    { id: 'production', kind: 'production', areaUnits: 8, sourceRef: 'FL-3', date },
  ],
  productionUsage: [{ orderId: lot.orderId, lotId: lot.id, minutes: 40, sourceRef: 'ZEIT-1', date }],
});
const babByPeriod = new Map([['2027-01', { projection, evidenceThroughDate: throughDate }]]);
const productionCosts = projectV4LiveProductionCosts({ liveOrders, materialValuation, babByPeriod, throughDate });
const workshopJournal = projectV4WorkshopJournal({ runId, throughDate,
  babRecords: [{ type: 'cost', fields: costSource }], babRecordedDates: [throughDate] });
const inputs = { runId, throughDate, earliestOpenDate, productionCosts, materialValuation, babByPeriod, workshopJournal };
const result = proposeV4ProductionJournal(inputs);
assert.deepEqual(result, proposeV4ProductionJournal(structuredClone(inputs)));
assert.deepEqual(result.pendingLotIds, []);
assert.deepEqual(result.pendingShipmentIds, []);
assert.deepEqual(result.postings.map(row => [row.date, row.sourceEventId, row.lines[0].debitCents]), [
  [throughDate, 'umlage:FE-AUF-1', 1600],
  [throughDate, 'fertigstellung:FE-AUF-1', 3200],
  [throughDate, 'warenausgang:LS-AUF-2', 1600],
]);
const march = proposeV4ProductionJournal({ ...inputs, throughDate: '2027-03-01', earliestOpenDate: '2027-03-01' });
assert.ok(march.postings.every(row => row.date === '2027-03-01'));
const close = reconcileV4MonthlyJournal({ runId, period: '2027-02',
  opening: { 'Unfertige Erzeugnisse': 1600, Eigenkapital: -1600 }, postings: [...workshopJournal.postings, ...result.postings] });
assert.equal(close.closing.Fertigware, 1600);
assert.equal(close.closing['Unfertige Erzeugnisse'], 0);
assert.equal(close.closing['Herstellkosten des Umsatzes'], 1600);
assert.equal(close.closing['Übrige Gemeinkosten'], 400);
assert.equal(close.closing.Bank, 0);
assert.equal(close.closing.Werkstattverbindlichkeiten, -2000);

const noCost = proposeV4ProductionJournal({ ...inputs, workshopJournal: { postings: [] } });
assert.deepEqual(noCost, { postings: [], pendingLotIds: [lot.id], pendingShipmentIds: [shipment.id] });
assert.throws(() => proposeV4ProductionJournal({ ...inputs,
  productionCosts: { ...productionCosts, shipments: [{ ...productionCosts.shipments[0], fullCostCents: 1601 }] },
}), /FIFO-Entnahme/);
const insufficient = structuredClone(workshopJournal);
insufficient.postings[0].lines[0].debitCents = 1599;
insufficient.postings[0].lines[1].creditCents = 1599;
assert.throws(() => proposeV4ProductionJournal({ ...inputs, workshopJournal: insufficient }), /hinaus verteilt/);
console.log('V4 production journal: dated reclassification, scoped FIFO cost, stable proposal and funding checks PASS');
