import { garageStart, projectRun } from './run.mjs';

const op = action => ({ domain: 'operations', action });
const nextDay = { domain: 'clock', action: 'next-day' };
export function buildRegularWorkload({ endDay = 365, measureFromDay = 0, operateFromDay = measureFromDay } = {}) {
  const history = [garageStart, op('machine-move-sendling'), op('employee-train-E01')];
  let prefixSize = measureFromDay === 0 ? 0 : null;
  const paidOrders = new Map();
  let leased = false;

  function nextAction(state) {
    if (state.learning.pending) return { domain: 'learning',
      action: { type: 'stop-answer', id: state.learning.pending.id, option: 0 } };

    const operations = state.actions.operations;
    const has = id => operations.some(action => action.id === id);
    if (!leased && has('machine-rent-mill')) {
      leased = true;
      return op('machine-rent-mill');
    }
    for (const id of ['employee-certify-E01', 'product-revise-plate']) {
      if (has(id)) return op(id);
    }

    for (const row of state.operatingPayables) {
      if (row.paidDay === null && row.amount <= state.balances.bank - 100000) {
        return { domain: 'finance', action: 'pay-cost:' + row.id };
      }
    }
    const tax = state.vat.find(row => row.payableCents > 0 && !row.paidDate && row.payableCents <= state.balances.bank);
    if (tax) return { domain: 'finance', action: 'pay-vat-' + tax.period };
    if (state.costActions.length) return { domain: 'finance', action: state.costActions[0].id };

    const active = state.operations.orders.filter(order => !['request', 'expired', 'rejected', 'paid'].includes(order.status));
    for (const order of active) {
      if (order.procurement?.invoiceId && order.procurement.paidDay === null &&
          -state.balances.payable <= state.balances.bank && has('order-' + order.id + '-pay-supplier')) {
        return op('order-' + order.id + '-pay-supplier');
      }
      for (const suffix of ['rights', 'inspect', 'ship', 'customer-acceptance', 'invoice']) {
        const id = 'order-' + order.id + '-' + suffix;
        if (has(id)) return op(id);
      }
      if (!order.procurement && has('order-' + order.id + '-buy') && state.balances.bank >= 100000) {
        return op('order-' + order.id + '-buy');
      }
    }
    const deliveredButUnpaid = active.filter(order => !['invoice'].includes(order.status));
    if (deliveredButUnpaid.length >= 2 || state.balances.bank < 100000 || state.day > 333) return nextDay;
    const readyForWork = state.operations.employees[0].skills.includes('mill');
    const bids = state.operations.orders.filter(order => order.status === 'request' && order.estimate?.quotes[1].afterOwnerTimeCents > 0)
      .filter(order => order.kind === 'kauf' || readyForWork);
    bids.sort((a, b) => Number(paidOrders.has(a.kind)) - Number(paidOrders.has(b.kind)) ||
      b.estimate.quotes[1].afterOwnerTimeCents - a.estimate.quotes[1].afterOwnerTimeCents);
    return bids.length ? op('order-' + bids[0].id + '-offer-value') : nextDay;
  }

  let state;
  for (let actionCount = 0; actionCount <= 1400; actionCount++) {
    state = projectRun(history);
    for (const order of state.operations.orders.filter(row => row.status === 'paid')) paidOrders.set(order.kind, true);
    if (state.day === measureFromDay && prefixSize === null) prefixSize = history.length;
    if (state.day === endDay) break;
    if (state.day < operateFromDay) {
      history.push(nextDay);
      continue;
    }
    history.push(nextAction(state));
  }

  if (state.day !== endDay || prefixSize === null) throw new Error('Das festgelegte Lastfenster wurde nicht erreicht.');
  return { history, prefixSize, state };
}
