import test from 'node:test';
import assert from 'node:assert/strict';
import { fingerprintV4Json } from '../accounting/v4-run-save.js';
import { completeQuestions } from '../learning/catalog-questions.mjs';
import { exportRun, garageStart, importRun, projectRun } from './run.mjs';

const day = { domain: 'clock', action: 'next-day' };
const days = n => [garageStart, ...Array(n).fill(day)];
const mismatch = { code: 'RUN_REPLAY_MISMATCH' };
async function seal({ integrityFingerprint, ...payload }) {
  return JSON.stringify({ ...payload, integrityFingerprint: await fingerprintV4Json(payload) });
}

// Actual result fingerprints from both offline builds. Always recreate the
// envelope independently, including its integrity digest.
test('T-0211 · 0.15 und CP-1037 laden mit heutiger Anzeige und identischem Verlauf', async () => {
  const answered = [...days(2), { domain: 'daily-learning', action: { id: 'wbq-rt-038', option: 0 } }];
  for (const [events, original, candidate] of [
    [days(2), '4105e155bc89074c1003be32ae024144b6e18c261cb2b3bf39c2e078dea07637',
      'a16eab720f361a2729e10d6eed2e3091dc6219d4a10f013d93eeb30f577a4cca'],
    [answered, 'de87fe8f6472d57f4d10378557957d4b5411f53c66050434e2a6e4a73ec437fb',
      '55dd69d6dba8cc16d67d3bbd3f4d464b5d98c01164b3ea34c982077d04cf0fc2'],
    [days(8), '754b5a5d48e45aa2f261fe2d112b78f884876b898f95d4fd53757c4772b5f5ba',
      '6c13e29241eaf7feccd6038714d336e8eaccdf45b72981f89b7d5690743f4162'],
    [days(18), 'a32b892d268cf0cc9589379b48764b3fc4eaaa51abb11adbc57ef553b1374c59',
      'd0073a42af1a2946d70b5d62293762e9ed9c92e2492103aba2158b9f145c276d'],
    [days(31), '874705f1eac49894663882d7787ef07c7ad0269e57dcd111f8dcf21ed7f6b43e',
      '8ea60673112a245b040f2448c590de415394ae00898d9ce0670253a036c52102'],
    [days(32), 'deb103e347e08c78e9f5ccfd25089ed9cb75c5118b2de0fda8e02894cc619192',
      '5e422936da004f1bd012617e53d1516bc67331923901a95b3ad2aa6a90d5f205'],
  ]) {
    const current = await exportRun(events);
    const envelope = JSON.parse(current);
    for (const hash of [original, candidate]) {
      const resultFingerprint = 'sha256:' + hash;
      assert.notEqual(envelope.resultFingerprint, resultFingerprint);
      const restored = await importRun(await seal({ ...envelope, resultFingerprint }));
      assert.deepEqual(restored.projection, projectRun(events));
      assert.deepEqual(restored.events, events);
      assert.equal(await exportRun(restored.events), current);
    }
  }
});

test('T-0211 · unbekannte, vermischte und fachlich veränderte Nachweise trotz neuer Hüllenprüfung abweisen', async () => {
  const events = days(32);
  const envelope = JSON.parse(await exportRun(events));
  const baseline = (await importRun(JSON.stringify(envelope))).projection;
  for (const change of [
    row => row.balances.bank++,
    row => row.closes[0].bankClosingCents++,
    row => row.daily.next.options.reverse(),
    row => { row.daily.next.question += ' 100 €'; },
    row => { row.finance.summary[5] = row.finance.summary[5].replace('9.362', '9.363'); },
    row => { row.finance.summary[5] = row.finance.summary[5].replace('Konten abgeglichen', 'abgeglichen'); },
  ]) {
    const changed = structuredClone(baseline);
    change(changed);
    assert.notDeepEqual(changed, baseline);
    await assert.rejects(importRun(await seal({ ...envelope, resultFingerprint: await fingerprintV4Json(changed) })), mismatch);
  }
  await assert.rejects(importRun(await seal({ ...envelope, events: days(31) })), mismatch);
  const old = { ...envelope, rulesVersion: 'V13-BETRIEB-17' };
  await assert.rejects(importRun(JSON.stringify(old)), /Integritätsprüfung/);
  await assert.rejects(importRun(await seal(old)), { code: 'RUN_VERSION_MISMATCH' });
  assert.equal(await exportRun(events), JSON.stringify(envelope, null, 2) + '\n');
});

test('T-0211 · neuer fachlicher Stichtagsbefund verhindert die Textübernahme', async () => {
  const events = [garageStart, { domain: 'stock', action: { kind: 'order', material: 'steel', units: 3, supplierId: 'online' } },
    ...Array(30).fill(day), { domain: 'stock', action: { kind: 'receive', id: 'VORRAT-1' } }, day];
  const envelope = JSON.parse(await exportRun(events));
  assert.equal(projectRun(events).closes[0].valuationStatus, 'PENDING');
  await assert.rejects(importRun(await seal({ ...envelope,
    resultFingerprint: 'sha256:2fba8ce9acafab6b53d156a1d91769ff77ca655a4b58dfcae890fefb91df995d' })), mismatch);
});

test('T-0211 · Lösung und Optionen binden, nicht angezeigte Erläuterung unabhängig halten', async () => {
  const saved = await exportRun(days(2));
  const row = completeQuestions.find(item => !Object.isFrozen(item) && !Object.isFrozen(item.options));
  const { explanation, correct, options } = row;
  try {
    row.explanation += ' Redaktionelle Ergänzung.';
    await importRun(saved);
    row.correct = (correct + 1) % options.length;
    await assert.rejects(importRun(saved), mismatch);
    row.correct = correct;
    row.options = options.slice().reverse();
    await assert.rejects(importRun(saved), mismatch);
  } finally {
    Object.assign(row, { explanation, correct, options });
  }
  await importRun(saved);
});
