import { applyContractCaseEvent, createContractCase } from './contract-case.mjs';
import { projectV5VatCase } from './vat-case.mjs';

const profile = {
  establishedBusiness: true, location: 'München', priorYear: 2026, priorYearVatCents: 1200000,
  priorYearEvidenceRef: 'UST-2026-01', extendedFilingDeadline: false, taxMethod: 'agreed-consideration', vatPct: 19,
};
const openingBankCents = 1000000;

export function projectContractVat(caseId, events) {
  let contract = createContractCase(caseId);
  const invoices = [];
  for (const event of events) {
    if (event.type !== 'VatInvoiceVerified') {
      contract = applyContractCaseEvent(contract, event);
      continue;
    }
    const evidence = contract.invoiceEvidence;
    const acceptance = contract.acceptance;
    if (caseId !== 'R02-01' || !evidence?.date || !acceptance || evidence.date < acceptance.date ||
      Object.keys(event).length !== 2 || event.invoiceEvidenceId !== evidence.invoiceEvidenceId) {
      throw new Error('Die Steuerprüfung benötigt den datierten Werkrechnungsbeleg und die Bestellerabnahme.');
    }
    if (invoices.length) throw new Error('Der Rechnungsbeleg wurde bereits für die Umsatzsteuer geprüft.');
    const netCents = evidence.totalNetCents;
    invoices.push({
      id: evidence.invoiceEvidenceId, type: 'output', invoiceNumber: evidence.invoiceEvidenceId,
      partyRef: 'K-R02-01', performanceRef: acceptance.acceptanceEvidenceId, performanceDate: acceptance.date,
      invoiceDate: evidence.date, netCents, taxCents: Number((BigInt(netCents) * 19n + 50n) / 100n),
      domesticTaxableB2B: true, fullInvoiceEvidence: true, advancePayment: false,
    });
  }
  return { contract, vat: projectV5VatCase({ profile, openingBankCents, invoices }) };
}
