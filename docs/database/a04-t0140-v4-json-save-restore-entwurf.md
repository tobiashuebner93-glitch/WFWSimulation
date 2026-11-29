# A04 – T-0140: V4 Browser JSON Save/Restore (Entwurf; PROPOSED)

**Status:** Reviewbarer V4-Entwurf, nicht freigegeben und nicht implementiert
**Adressat:** A01 – MASTER_ORCHESTRATOR
**Agent:** A04 – DATABASE
**Ziele/Tickets:** MG-002 / SLG-002.2 / V4 / T-0140; T-0139 und T-0136
**Bezug:** CP-0612, CP-0616, D-0191–D-0194

## 1. Kompatibilitätsgrenze

Der Nutzer hat frühere Spielstände als derzeit nicht erforderlich eingeordnet. Der Entwurf sieht daher **keine V1–V3-Migration und keine Kompatibilitätsgarantie** vor. Der V4-Loader nimmt nur eine exakt unterstützte V4-Formatversion an. Ein V3-File wird verständlich abgewiesen. V3-Laufzeit, V3-Save-Envelope und V3-Restore bleiben unverändert.

Der Umfang ist ein einzelnes portables JSON-Savegame für den Browserprototyp. Es setzt weder Datenbank noch API, Cloud-Synchronisierung oder Tabellen voraus.

## 2. Preflight und Architekturgrenze

Preflight gegen CP-0616, Architektur V0.2 und ADR-001 bis ADR-008:

- `AGENTS.md`: `BD9FCB3DE9082E716E2DB0D5B59F824B43B8E1007FDB2BA759DDC591A83A45F7`
- Agentenstruktur: `6AEC63F774DD47A4396249B006F40843A4C65F53484AD5CB0BAD27EE34688182`
- Rechtematrix: `111373DC950C41DD4191B62A36CACAB730A2E8E34BE757AB55D83D608CC7650A`
- Goals: `6A4073A85B409428C7817388C7AF77C3DECAA2147B505161284A2C4D262F76C2`
- Ticketboard: `D4B0F968CEC448F6FA98EC9A7126308FF98466282A36EB947A1A46FF1250666B`
- Collaboration State: `A797129D90AC31410845E3ECA72EDC33DDB93C9B41BA397969E894C552A9E86A`
- Decision Log: `744BDEB1E3A59DC3C00E156ACB4006B9E4D3CF0E77E03ECE0B26B1AFF3741D9D`
- CP-0616: `57A34B961F5CCF5C7BE536D57C55DF90CC64049F3AA9A51F7C85666EBB2D0791`
- Architektur V0.2: `9C92940B9741EDB8A99B90082A00BF023C824A241A51023DAC6579D37B18BE96`
- ADR-001: `FE996039636EE2962C69A6F1EBE52BA91D116494DE1A3562F803E1FF6B15F62E`
- ADR-002: `AB6639CA61965CC8E7066C03E75178C5A12652D9471A011454FC99C192916C6D`
- ADR-003: `5E8CFE4A156EB9597B600AE5E3B2A65068783A00F74F702889FCF4418AC2BFB4`
- ADR-004: `4583F7F1B7125924739E2BAB1CFDF5F6F28FB2F68802FF7BDF1D1B8376389559`
- ADR-005: `A23770C49D35C962A2E5634A8B20DF9416BC7450C907C554FA6B59118237DFA4`
- ADR-006: `320E6745C6C22FD7A92CAD70C3F9FE8EA1459B815C62062A108D5FD9FEB58A11`
- ADR-007: `55395BA1877428D00645DA487B249A2EFC8823B9908C351ACDA50439BFEA0192`
- ADR-008: `A906CD6A656C6C0268852A3A69B33BC2B7F2BEE878B7ADC54A94652D7080CC04`

Architektur V0.2 und alle acht ADRs stehen auf `PROPOSED`. V0.2 beschreibt versionierte Snapshots und Audit-/Event-Bezüge als Arbeitsansatz, nicht als Freigabe konkreter JSON-Felder, Persistenztechnik oder Tabellen.

## 3. Vorgeschlagener minimaler JSON-Envelope

Der Vorschlag verwendet einen eigenständigen V4-Envelope. `v4-mro-profile-v1` ist die in D-0194 benannte logische Profilversion; alle weiteren Versionswerte müssen beim V4-Profilaufbau einer expliziten Allowlist angehören. Der konkrete SPI-Warenkorb-Identifier muss aus dem ausgewählten V4-Profil stammen, nicht aus einem geratenen Default.

```json
{
  "format": "wfwsimulation.browser-save",
  "saveVersion": "V4-RUN-SAVE-1",
  "versions": {
    "runModel": "V4-RUN-1",
    "profile": "v4-mro-profile-v1",
    "macroModel": "a02.v4.mro.inflation-affine-monthly.v1",
    "spiBasket": "<exact-version-from-selected-v4-profile>",
    "financeModel": "V4-FINANCE-1",
    "canonicalization": "WFWSIM-CJSON-1"
  },
  "identity": {
    "runId": "V4|base-2027|seed-001|2027-01-01",
    "scenarioId": "base-2027",
    "seed": "seed-001",
    "startDate": "2027-01-01",
    "savedAtSimulationDate": "2027-01-01",
    "saveBoundary": "after-day-close"
  },
  "profileRef": {
    "profileId": "v4-mro-profile-v1",
    "parameterSetId": "v4-mro-synthetic-baseline-2026-11-v1",
    "dataVintage": "2026-11-14",
    "spiBasketVersion": "<same-as-versions.spiBasket>"
  },
  "initialConditions": {
    "version": "V4-INITIAL-CONDITIONS-1",
    "sourceType": "synthetic_initial_condition",
    "sourceRef": "scenario:v4:mro-warm-start:2026-12",
    "assumptionStatus": "synthetic_uncalibrated",
    "formulaId": "a02.v4.mro.inflation-affine-monthly.v1",
    "parameterSetId": "v4-mro-synthetic-baseline-2026-11-v1",
    "dataVintage": "2026-11-14",
    "spi": {
      "basketVersion": "<same-as-versions.spiBasket>",
      "basePeriod": "2027-01",
      "baseIndex": 100.0,
      "annualInflationPct": 2.0,
      "monthlyFactor": 1.0016515813019202,
      "indexRule": "baseIndex / monthlyFactor ^ monthDistance",
      "history": [
        { "period": "2025-12", "index": 97.87756293345603 },
        { "period": "2026-01", "index": 98.03921568627445 },
        { "period": "2026-02", "index": 98.20113542175683 },
        { "period": "2026-03", "index": 98.36332258084674 },
        { "period": "2026-04", "index": 98.525777605216 },
        { "period": "2026-05", "index": 98.68850093726593 },
        { "period": "2026-06", "index": 98.85149302012846 },
        { "period": "2026-07", "index": 99.01475429766741 },
        { "period": "2026-08", "index": 99.17828521447966 },
        { "period": "2026-09", "index": 99.34208621589639 },
        { "period": "2026-10", "index": 99.50615774798433 },
        { "period": "2026-11", "index": 99.67050025754682 },
        { "period": "2026-12", "index": 99.83511419212522 }
      ],
      "fingerprint": "sha256:<computed-over-canonical-spi-object>"
    },
    "macroWarmStart": {
      "inputPeriod": "2026-12",
      "inflationYoyPct": 2.0,
      "sourceType": "synthetic_initial_condition",
      "sourceRef": "scenario:v4:mro-warm-start:2026-12",
      "effectiveForPeriod": "2027-01",
      "fingerprint": "sha256:<computed-over-canonical-warm-start>"
    },
    "fingerprint": "sha256:<computed-over-canonical-initialConditions>"
  },
  "runState": {
    "currentDate": "2027-01-01",
    "lastClosedDate": "2027-01-01",
    "activeDay": null,
    "initialConditionsFingerprint": "sha256:<same-as-initialConditions.fingerprint>",
    "macroPeriods": [
      {
        "period": "2027-01",
        "effectiveFrom": "2027-01-01",
        "inputPeriod": "2026-12",
        "inflationYoyPct": 2.0,
        "mroPctPA": 2.65,
        "dispoPctPA": 8.15,
        "sourceType": "synthetic_scenario",
        "sourceRef": "formula:a02.v4.mro.inflation-affine-monthly.v1",
        "formulaId": "a02.v4.mro.inflation-affine-monthly.v1",
        "parameterSetId": "v4-mro-synthetic-baseline-2026-11-v1",
        "dataVintage": "2026-11-14",
        "spiBasketVersion": "<same-as-versions.spiBasket>",
        "inputFingerprint": "sha256:<computed-over-macro-input>",
        "outputFingerprint": "sha256:<computed-over-macro-result>"
      }
    ],
    "dayOpenFingerprints": {
      "2027-01-01": "sha256:<computed-over-day-open-input>"
    },
    "events": [
      {
        "eventId": "V4|base-2027|macro-month|2027-01",
        "idempotencyKey": "V4|base-2027|macro-month|2027-01",
        "type": "macro_month",
        "period": "2027-01",
        "occurredAt": "2027-01-01",
        "effectiveFrom": "2027-01-01",
        "sourceType": "synthetic_scenario",
        "sourceRef": "formula:a02.v4.mro.inflation-affine-monthly.v1",
        "initialConditionsFingerprint": "sha256:<same-as-initialConditions.fingerprint>",
        "inputFingerprint": "sha256:<same-as-macroPeriods[0].inputFingerprint>",
        "outputFingerprint": "sha256:<same-as-macroPeriods[0].outputFingerprint>"
      }
    ]
  },
  "financeState": {
    "runId": "V4|base-2027|seed-001|2027-01-01",
    "modelVersion": "V4-FINANCE-1",
    "dispoRateRefs": [
      {
        "effectiveDate": "2027-01-01",
        "mroPeriod": "2027-01",
        "mroPctPA": 2.65,
        "spreadPp": 5.5,
        "annualDispoRatePctPA": 8.15,
        "sourceType": "synthetic_scenario",
        "macroOutputFingerprint": "sha256:<same-as-macroPeriods[0].outputFingerprint>"
      }
    ]
  },
  "integrity": {
    "algorithm": "SHA-256",
    "canonicalization": "WFWSIM-CJSON-1",
    "runStateFingerprint": "sha256:<computed-over-runState>",
    "financeStateFingerprint": "sha256:<computed-over-financeState>",
    "eventLogFingerprint": "sha256:<computed-over-ordered-events>",
    "envelopeFingerprint": "sha256:<computed-over-envelope-excluding-this-field>"
  }
}
```

The block is syntactically JSON, but placeholders such as `<computed…>` and `<exact-version…>` make it a contract example, **not a loadable game file or JSON Schema**. A production save must contain calculated fingerprints and a concrete SPI-Basket version from its selected profile.

## 4. Separate initial conditions from simulation events

`initialConditions.spi.history` contains only the artificial SPI index history 2025-12 through 2026-12. It is bound to the run by an independent fingerprint. It is not a `macro_month` event, accounting entry, player action or simulation month.

`initialConditions.macroWarmStart` supplies the lagged prior-period `Inflation_y/y(2026-12)=2.00%`. The first normal macro event, `2027-01`, computes MRO 2.65% and Dispo 8.15% p.a. under D-0192/D-0191. It is stored as `synthetic_scenario`. Later months use the completed SPI simulation month `t−1`; missing SPI/basket inputs remain `PENDING` without forward-fill.

Observed ECB MRO data use `sourceType=observed`, the official source reference, publication vintage and effective date. New source vintages never rewrite an already saved run.

## 5. Minimal save and restore rules

### Save

1. Emit exact `saveVersion=V4-RUN-SAVE-1`; include the exact run/profile/macro/basket/finance versions and provenance.
2. Initially permit saving only before the first day or at a closed-day boundary (`activeDay=null`). Reject half-completed day state; mid-day saves can be a later scope.
3. Validate identity, profile, rule references, initial conditions, SPI basket and finance/run identity before export.
4. Fingerprint UTF-8 canonical JSON using named `WFWSIM-CJSON-1` and SHA-256. Normalize object keys lexicographically, preserve array order and use JSON number values that round-trip deterministically. Each component hash excludes only its own hash field; the envelope hash excludes its own field.
5. A local SHA-256 digest detects accidental corruption and internal inconsistency. It is **not a digital signature or anti-cheat guarantee**: a user can edit the local file and recompute hashes. Strong authenticity would require a separately approved trusted key/service, outside this browser prototype design.

### Restore

1. Strictly parse JSON; reject malformed JSON, missing required fields, duplicate IDs, invalid values or unsupported critical fields.
2. Require exact supported V4 format/model/profile/macro/basket/finance/canonicalization versions. No best-effort interpretation.
3. Explicitly reject V1–V3 files with a clear message; never migrate them. Leave V3 loader unchanged.
4. Recompute and verify the initial-condition fingerprint and synthetic history from D-0192: contiguous periods 2025-12..2026-12, expected normalized values, effective 2% annual warm-start, correct basket/model version.
5. Recompute the first MRO and Dispo under D-0192/D-0191, then compare with the 2027-01 macro period and event. Verify the initial-condition fingerprint binding without counting it as a normal event.
6. Replay later events in stable order. Exactly one `macro_month` event per normal period; each matches run, period, effective date, input/output fingerprints and its snapshot. Duplicate event ID with changed payload rejects.
7. FinanceState must match the same Run ID/model and its daily rate references must point to the corresponding macro output. Saved historical daily accruals are not recalculated using a newer rate vintage.
8. Show the loaded run only after all checks pass. Failed restore leaves the currently open run untouched; no partial load.

## 6. Fail-closed cases

| Case | Required result |
|---|---|
| Unknown V4 save/run/macro/finance version | Reject; never best-effort |
| V1–V3 file, including V3-RUN-SAVE-2 | Explain incompatible version; no migration; V3 unchanged |
| Changed initial SPI value, formula ID, parameter ID or warm-start | Fingerprint or recomputation mismatch; reject |
| Missing/duplicate SPI month, wrong basket/model version | Reject; no substitute index or zero MRO |
| Observed/synthetic source swapped, or missing provenance/effective date | Reject or affected rate `PENDING`; no relabeling |
| Missing/duplicate/out-of-order normal macro event | Reject replay; initial conditions are not an event |
| Same event/idempotency key with a different payload | Reject; no duplicate processing |
| New MRO data vintage after save | Never rewrite old run; only a new run receives new vintage |
| Missing rate for a financial period | Keep affected finance handoff `PENDING`; no interest mutation |
| FinanceState run/model/fingerprint mismatch | Reject; do not reset opening balances |

## 7. Existing design and minimum A01 gate

V3 provides concepts for JSON envelopes, model versions, event IDs, payload and day-open fingerprints, macro snapshots and fail-closed guards. Its `V3-RUN-SAVE-2`, fixture-bound source snapshot and 1:1 macro-period/event replay contract are not the V4 format and cannot be reused unchanged for initial conditions.

Before runtime work, A01 should authorize a V4-only local JSON format contract with: (a) the exact V4 version allowlist and the D-0194 profile ID, (b) separate `initialConditions` and normal events, (c) pre-start and closed-day save boundaries, (d) no V1–V3 migration and (e) the stated integrity/threat boundary. Architecture V0.2 and ADR-001–008 remain `PROPOSED`.

This proposal does not approve a DB schema, tables, API, cloud persistence, migration or long-term save retention. If implementation requires any of those, A01 needs a separate architecture/schema gate. T-0140 remains open until format approval, implementation, and independent A09 replay testing.

## 8. Status and handoff

- New documentation only; no runtime, schema, architecture or ticket-board changes.
- No tests run.
- **Next addressee:** A01 to accept or revise `V4-RUN-SAVE-1` and the start/day-close save boundary. Implementation requires separate task/authorization. Then A09 reviews the Save/Restore/Replay and fail-closed cases.

