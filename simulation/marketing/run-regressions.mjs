import test from 'node:test';
import assert from 'node:assert/strict';
import { projectRun, exportRun, importRun } from './run.mjs';

const actions = (domain, ...ids) => ids.map(action => ({ domain, action }));
const market = (...ids) => actions('market', ...ids);
const abroad = (...ids) => actions('international', ...ids);
const plan = ['profile-fachwirt', 'segment-industry', 'position-reliability',
  'product-standard', 'price-regular', 'channel-direct', 'promotion-fair'];
const sale = ['launch', 'offer', 'advance', 'advance', 'fulfill', 'advance', 'advance', 'deliver', ...Array(14).fill('advance'), 'pay'];
async function restored(events, boundary) {
  const snapshot = await exportRun(events.slice(0, boundary));
  const decoded = await importRun(snapshot);
  assert.deepEqual(decoded.projection, projectRun(events.slice(0, boundary)));
  assert.equal(await exportRun(decoded.events), snapshot);
  const completed = projectRun([...decoded.events, ...events.slice(boundary)]);
  assert.deepEqual(completed, projectRun(events));
  return completed;
}

test('M8 · Tragfähiger Vertrieb vom Marketingbudget bis zur einmaligen Zahlung', async () => {
  const logs = market(...plan, ...sale);
  const { market: sold } = await restored(logs, 12);
  assert.equal(sold.metrics.marginCents, 24900);
  assert.equal(sold.metrics.bankCents, 1024900);
  assert.throws(() => projectRun([...logs, ...market('pay')]), /nicht verfügbar/);
});

test('M8 · unwirtschaftlicher Verkauf und gesperrtes Kapazitätsangebot bleiben unterscheidbar', async () => {
  const loss = [...market(...plan, 'price-low', ...sale)];
  assert.ok((await restored(loss, 10)).market.metrics.marginCents < 0);
  const oversize = market(...plan, 'product-premium', 'channel-partner', 'price-low', 'launch', 'offer', 'advance', 'advance');
  const { market: denied } = await restored(oversize, 12);
  assert.equal(denied.campaign.stage, 'rejected');
  assert.match(denied.views.sales.evidence.at(-1).detail, /Fertigung/);
  assert.throws(() => projectRun([...oversize, ...market('fulfill')]), /nicht verfügbar/);
});

test('M5/M8 · Österreich-Angebote mit Rückbestätigung, Vergleich und gemeinsamem Replay', async () => {
  const events = [...market(...plan, ...sale.slice(0, 4)), ...abroad('direct', 'assume', 'clarify', 'confirm'),
    ...actions('legal', 'claim', 'claim-wrong', 'claim-right'),
    ...actions('learning', 'start', 'check-capacity', 'offer-split', 'check-counter')];
  const result = await restored(events, 14);
  assert.equal(result.international.contributionCents, 28500);
  assert.ok(result.international.evidence.some(item => item.id === 'INT-CONFIRM'));
  assert.equal(result.market.campaign.stage, 'accepted');
  const partner = projectRun(abroad('partner', 'clarify', 'confirm'));
  assert.equal(partner.international.contributionCents, 26500);
  assert.throws(() => projectRun(abroad('direct', 'assume', 'confirm')), /nicht verfügbar/);
});

test('M8 · veränderte Angebotsentscheidung und beschädigte Datei werden abgewiesen', async () => {
  const valid = await exportRun(market(...plan, 'launch', 'offer'));
  const forged = JSON.parse(valid);
  forged.events[0].action = 'profile-meister';
  await assert.rejects(importRun(JSON.stringify(forged)), /Integritätsprüfung/);
  await assert.rejects(importRun(valid.slice(0, -20)));
});
