import test from 'node:test';
import assert from 'node:assert/strict';
import { listQualityContracts, projectQualityContract, qualityContractActions } from './quality-contract.mjs';
import { encodeV5CaseSave, decodeV5CaseSave } from './case-save.mjs';

const paths = [
  ['Q-V-01', ['propose', 'accept'], ['replace', 'auto'], ['NA-110', 'NZ-110'], /12 Stück.*wirksamer Nachtrag/],
  ['Q-V-02', ['reserve'], ['contractor'], ['AV-220'], /Abgenommen mit dokumentiertem Vorbehalt/],
  ['Q-V-03', ['unreserved'], ['backdate'], ['AB-230'], /Rechte Nr. 1 bis 3 für L-230 nicht gewahrt/],
  ['Q-V-04', ['request', 'replace'], ['immediate', 'charge'], ['NE-410', 'EL-410'], /Ersatzlieferung abgeschlossen/],
  ['Q-V-05', ['repair', 'test'], ['buyer-option', 'accept'], ['NW-510', 'FT-510'], /Funktionstest bestanden/],
  ['Q-V-06', ['expire', 'declare'], ['premature', 'refund'], ['FA-610', 'RE-610'], /beiderseitige Rückgewähr offen/],
];

test('sechs getrennte Kauf-/Werkvarianten, Quellen und Zustandsübergänge', () => {
  assert.deepEqual(listQualityContracts().map((item) => item.id), paths.map(([id]) => id));
  for (const item of listQualityContracts()) {
    assert.ok(item.sources.every(([, href]) => href.startsWith('https://www.gesetze-im-internet.de/bgb/')));
    assert.equal(projectQualityContract(item.id, []).status, item.before);
  }
});

for (const [caseId, actions, mistakes, proofIds, status] of paths) {
  test(caseId + ': vollständiger Belegverlauf mit Gegenprobe und Dublettensperre', async () => {
    let events = [];
    for (let step = 0; step < actions.length; step++) {
      const before = projectQualityContract(caseId, events);
      const choices = qualityContractActions(caseId, before.progress);
      const wrong = choices.find(({ id }) => id === mistakes[step]);
      assert.throws(() => projectQualityContract(caseId, [...events, { actionId: wrong.id }]), { message: wrong.feedback });
      assert.deepEqual(projectQualityContract(caseId, events), before);
      const event = { actionId: actions[step] };
      events = [...events, event];
      const after = projectQualityContract(caseId, events);
      assert.equal(after.evidence.at(-1).before, before.status);
      assert.equal(after.evidence.at(-1).after, after.status);
      assert.equal(after.evidence.at(-1).id, proofIds[step]);
      assert.ok(after.evidence.at(-1).reference);
      assert.throws(() => projectQualityContract(caseId, [...events, event]), /bereits erfasst/);
      assert.deepEqual(projectQualityContract(caseId, events), after);
    }
    const done = projectQualityContract(caseId, events);
    assert.match(done.status, status);
    assert.equal(done.completed, true);
    assert.equal(qualityContractActions(caseId, done.progress).length, 0);
    const rulesVersion = 'O2-2026-11-30';
    const project = (input) => projectQualityContract(caseId, input);
    const saved = await encodeV5CaseSave({ caseId, rulesVersion, events }, { project });
    const restored = await decodeV5CaseSave(saved, { caseId, rulesVersion, project });
    assert.deepEqual(restored.projection, done);
  });
}

test('Reihenfolge und Fallbezug werden im Zustand abgesichert', () => {
  assert.throws(() => projectQualityContract('Q-V-01', [{ actionId: 'accept' }]), /nicht verfügbar/);
  assert.throws(() => projectQualityContract('Q-V-06', [{ actionId: 'declare' }]), /nicht verfügbar/);
  assert.throws(() => projectQualityContract('Q-V-03', [{ actionId: 'reserve' }]), /nicht verfügbar/);
  assert.throws(() => projectQualityContract('Q-V-04', [{ actionId: 'request', role: 'Unbekannt' }]), /Unbekanntes Vertragsereignis/);
  assert.throws(() => projectQualityContract('Q-V-00', []), /Unbekannter Vertragsfall/);
});
