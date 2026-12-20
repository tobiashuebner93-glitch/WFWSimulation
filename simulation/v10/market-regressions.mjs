import assert from 'node:assert/strict';
import test from 'node:test';
import { projectMarket } from './market.mjs';

export const plannedMarket = ['profile-fachwirt', 'segment-industry', 'position-reliability',
  'product-standard', 'price-regular', 'channel-direct', 'promotion-fair'];
export const acceptedMarket = [...plannedMarket, 'launch', 'offer', 'advance', 'advance'];
export const deliveredMarket = [...acceptedMarket, 'fulfill', 'advance', 'advance', 'deliver'];
export const paidMarket = [...deliveredMarket, ...Array(14).fill('advance'), 'pay'];

test('V10 · drei Segmente, vier Instrumente und tatsächlich wirksames Fachwirtprofil', () => {
  const ordinary = projectMarket(plannedMarket);
  const meister = projectMarket(['profile-meister', ...plannedMarket.slice(1)]);
  assert.equal(ordinary.plan.score - meister.plan.score, 3);
  assert.equal(ordinary.plan.quantity, meister.plan.quantity);
  assert.ok(ordinary.plan.priceLimit > meister.plan.priceLimit);
  const bridge = ['price-premium', 'launch', 'offer-negotiable', 'advance', 'advance', 'accept-counter'];
  assert.equal(projectMarket([...plannedMarket, ...bridge]).campaign.stage, 'accepted');
  assert.equal(projectMarket(['profile-meister', ...plannedMarket.slice(1), ...bridge.slice(0, -1)]).campaign.stage, 'rejected');
  assert.equal(ordinary.views.planning.summary.length, 5);
  assert.equal(ordinary.comparisons.length, 2);
  assert.notEqual(ordinary.comparisons[0].marginCents, ordinary.comparisons[1].marginCents);
  const underfunded = [...plannedMarket, 'budget-small'];
  assert.throws(() => projectMarket([...underfunded, 'launch']), /nicht verfügbar/);
});

test('V10 · Annahme erst am Antworttermin, Preis nach Annahme fest', () => {
  const asked = [...plannedMarket, 'launch', 'offer'];
  assert.equal(projectMarket([...asked, 'advance']).campaign.stage, 'offered');
  assert.equal(projectMarket(acceptedMarket).campaign.contract.priceCents, 10000);
  assert.throws(() => projectMarket([...acceptedMarket, 'counter']), /nicht verfügbar/);
  assert.throws(() => projectMarket([...asked, 'advance', 'counter']), /nicht verfügbar/);
});

test('V10 · Ablauf, Preisabsage und Kapazitätsabsage sind getrennt', () => {
  const expired = projectMarket([...plannedMarket, 'launch', ...Array(4).fill('advance')]);
  assert.equal(expired.campaign.stage, 'expired');
  assert.throws(() => projectMarket([...plannedMarket, 'launch', ...Array(4).fill('advance'), 'offer']), /nicht verfügbar/);
  const expensive = projectMarket([...plannedMarket, 'price-premium', 'launch', 'offer', 'advance', 'advance']);
  assert.equal(expensive.campaign.stage, 'rejected');
  assert.match(expensive.views.sales.evidence.at(-1).detail, /Zahlungsbereitschaft/);
  const overbooked = projectMarket([...plannedMarket, 'product-premium', 'channel-partner', 'price-low', 'launch', 'offer', 'advance', 'advance']);
  assert.equal(overbooked.campaign.stage, 'rejected');
  assert.match(overbooked.views.sales.evidence.at(-1).detail, /Fertigung/);
});

test('V10 · Versand, Rechnung und Zahlung nach getrennten Fälligkeiten', () => {
  const sent = [...acceptedMarket, 'fulfill'];
  assert.throws(() => projectMarket([...sent, 'deliver']), /nicht verfügbar/);
  const delivered = projectMarket(deliveredMarket);
  assert.equal(delivered.metrics.revenueCents, 130000);
  assert.equal(delivered.metrics.marginCents, 24900);
  assert.equal(delivered.metrics.manufacturingCostCents, 84500);
  assert.equal(delivered.metrics.distributionCostCents, 2600);
  assert.ok(delivered.postings.some(row => row.id === 'MKT-AUF-1-VERTRIEB' && row.cents === -2600));
  assert.equal(delivered.metrics.bankCents, 894900);
  assert.throws(() => projectMarket([...deliveredMarket, 'pay']), /nicht verfügbar/);
  const paid = projectMarket(paidMarket);
  assert.equal(paid.metrics.bankCents, 1024900);
  assert.throws(() => projectMarket([...paidMarket, 'pay']), /nicht verfügbar/);
});

test('V10 · negatives Angebot und echtes Folgegeschäft sind spielbar', () => {
  const low = projectMarket([...plannedMarket, 'price-low', ...deliveredMarket.slice(plannedMarket.length)]);
  assert.equal(low.campaign.stage, 'invoiced');
  assert.ok(low.metrics.marginCents < 0);
  const repeat = projectMarket([...paidMarket, 'follow-up', 'repeat', 'offer', 'advance', 'advance']);
  assert.equal(repeat.campaign.stage, 'accepted');
  assert.equal(repeat.campaign.id, 'MKT-AUF-2');
  assert.equal(repeat.campaign.model.marketingCost, 0);
  assert.equal(repeat.archived.length, 1);
  assert.equal(repeat.metrics.relationship, 8);
});

test('V10 · Kundengegenangebot ist vor Annahme kein Vertrag und kann verfallen', () => {
  const pending = [...plannedMarket, 'launch', 'offer-negotiable', 'advance', 'advance'];
  assert.equal(projectMarket(pending).campaign.stage, 'customer-counter');
  assert.equal(projectMarket(pending).campaign.contract, undefined);
  assert.match(projectMarket(pending).views.sales.evidence.at(-1).detail, /ursprüngliche Fassung ist abgelehnt/);
  const overloaded = [...plannedMarket, 'product-premium', 'channel-partner', 'price-low', 'launch',
    'offer-negotiable', 'advance', 'advance'];
  assert.equal(projectMarket(overloaded).campaign.stage, 'rejected');
  assert.throws(() => projectMarket([...overloaded, 'accept-counter']), /nicht verfügbar/);
  const signed = projectMarket([...pending, 'accept-counter']).campaign;
  assert.equal(signed.contract.priceCents, 9300);
  assert.throws(() => projectMarket([...pending, 'accept-counter', 'counter']), /nicht verfügbar/);
  const stale = [...pending, 'advance', 'advance', 'advance'];
  assert.equal(projectMarket(stale).campaign.stage, 'expired');
  assert.throws(() => projectMarket([...stale, 'accept-counter']), /nicht verfügbar/);
});
