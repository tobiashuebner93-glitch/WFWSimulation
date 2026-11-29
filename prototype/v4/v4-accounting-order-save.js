import { restoreOrderRun } from './v4-accounting-order-run.js';
import { buildAccountingOrderSave2Check, verifyAccountingOrderSave2Check } from './v4-accounting-order-save2-check.js';
import { parseStrictV4Json } from './v4-run-save.js';

const format = 'V4-ACCOUNTING-ORDER-BUNDLE-1';

export async function createAccountingOrderSave(order) {
  const snapshot = restoreOrderRun(JSON.stringify(order));
  const { save2 } = await buildAccountingOrderSave2Check(snapshot);
  return { format, order: snapshot, save2 };
}

export async function restoreAccountingOrderSave(text) {
  const saved = parseStrictV4Json(text);
  // Earlier local slots contain only the staged order.
  if (saved?.version === 'V4-ACCOUNTING-ORDER-1') return restoreOrderRun(text);
  if (saved?.format !== format || Object.keys(saved).length !== 3 || !saved.order || !saved.save2) {
    throw new Error('Der Spielstand enthält keinen vollständigen Werkstatt- und Finanzstand.');
  }
  const order = restoreOrderRun(JSON.stringify(saved.order));
  await verifyAccountingOrderSave2Check(order, saved.save2);
  return order;
}
