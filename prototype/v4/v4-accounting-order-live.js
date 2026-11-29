import { restoreOrderRun } from './v4-accounting-order-run.js';
import { buildAccountingOrderSave2Check } from './v4-accounting-order-save2-check.js';
import { canonicalizeV4Json } from './v4-run-save.js';

export const liveOrderFormat = 'V4-ACCOUNTING-ORDER-LIVE-1';

export async function buildLiveOrder(order) {
  const { macro, save2, reconciliation } = await buildAccountingOrderSave2Check(order, { live: true });
  return { macro, reconciliation, envelope: { format: liveOrderFormat, order, save2 } };
}

export async function restoreLiveOrder(envelope) {
  const order = restoreOrderRun(JSON.stringify(envelope.order));
  const candidate = await buildLiveOrder(order);
  if (canonicalizeV4Json(envelope) !== canonicalizeV4Json(candidate.envelope)) {
    throw new Error('Auftragsbelege und Finanzstand gehören nicht zusammen.');
  }
  return candidate;
}
