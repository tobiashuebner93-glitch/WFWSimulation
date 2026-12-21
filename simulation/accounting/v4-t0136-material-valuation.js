import { projectV4PhysicalProcurement } from './v4-t0136-physical-procurement.js';
import { projectV4SupplierInvoiceEvidence } from './v4-t0136-supplier-invoice-evidence.js';
import { projectV4SupplierJournal } from './v4-t0136-supplier-journal.js';

export function projectV4MaterialValuation(inputs) {
  const { procurement, runId } = inputs;
  const { events: sourceEvents } = projectV4SupplierInvoiceEvidence(inputs);
  const { consumptions } = projectV4PhysicalProcurement(procurement);
  // A dated invoice alone does not establish precedence over a same-day issue.
  const order = { receipt_accepted: 0, material_issue: 1, supplier_invoice: 2 };
  const timeline = [...sourceEvents, ...consumptions].sort((left, right) =>
    left.date.localeCompare(right.date) || order[left.type] - order[right.type]);

  const receipts = new Map();
  const pendingReceiptCounts = new Map();
  const blockedMaterials = new Set();
  const events = [];
  const eligible = [];
  const pendingConsumptions = [];
  for (const event of timeline) {
    if (event.type === 'receipt_accepted') {
      receipts.set(event.id, event.materialId);
      pendingReceiptCounts.set(event.materialId, (pendingReceiptCounts.get(event.materialId) ?? 0) + 1);
    } else if (event.type === 'supplier_invoice') {
      if (event.valuationStatus === 'documented_inventory_cost') {
        const materialId = receipts.get(event.receiptId);
        pendingReceiptCounts.set(materialId, pendingReceiptCounts.get(materialId) - 1);
      }
    } else {
      const reason = blockedMaterials.has(event.materialId) ? 'prior_unvalued_issue'
        : pendingReceiptCounts.get(event.materialId) ? 'cost_unavailable_at_issue' : null;
      if (reason) {
        blockedMaterials.add(event.materialId);
        pendingConsumptions.push({ ...event, reason });
        continue;
      }
      eligible.push(event);
    }
    events.push(event);
  }
  const { journal } = projectV4SupplierJournal({ runId, events });
  const centsByIssue = new Map(journal.map(row => [row.sourceEventId, row.cents]));
  const valuedConsumptions = eligible.map(issue => ({ ...issue, costCents: centsByIssue.get(issue.id) }));
  return { events, valuedConsumptions, pendingConsumptions };
}
