const isId = value => typeof value === 'string' && value.length > 0 && value.trim() === value;
const isDate = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
  && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;
const compareText = (left, right) => left < right ? -1 : left > right ? 1 : 0;

// D-0243: recognise workshop costs at capture. Separate allocations and payments use this source.
export function projectV4WorkshopJournal({ runId, throughDate, babRecords, babRecordedDates }) {
  if (!isId(runId) || !runId.startsWith('V4|') || !isDate(throughDate)
    || !Array.isArray(babRecords) || !Array.isArray(babRecordedDates)
    || babRecords.length !== babRecordedDates.length) {
    throw new Error('Werkstattjournal benötigt einen Lauf, Stichtag und passende Erfassungsdaten.');
  }

  const seenRefs = new Set();
  const pendingSourceRefs = [];
  const postings = [];
  let payableCents = 0;
  for (const [index, record] of babRecords.entries()) {
    const sourceRef = record?.fields?.sourceRef;
    const recordedOn = babRecordedDates[index];
    if (!isId(sourceRef) || seenRefs.has(sourceRef) || (recordedOn !== null && !isDate(recordedOn))
      || !['cost', 'area', 'support', 'usage'].includes(record.type)) {
      throw new Error('Werkstattjournal benötigt eindeutige Belegquellen und gültige Erfassungsdaten.');
    }
    seenRefs.add(sourceRef);
    if (record.type !== 'cost') continue;

    const { date, amountCents } = record.fields;
    if (!isDate(date) || !Number.isSafeInteger(amountCents) || amountCents < 0
      || (recordedOn !== null && recordedOn < date)) {
      throw new Error('Werkstattkosten benötigen einen gültigen Betrag und eine Erfassung ab dem Belegdatum.');
    }
    if (date > throughDate || amountCents === 0 || recordedOn > throughDate) continue;
    if (recordedOn === null) {
      pendingSourceRefs.push(sourceRef);
      continue;
    }
    payableCents += amountCents;
    if (!Number.isSafeInteger(payableCents)) throw new RangeError('Werkstattverbindlichkeiten überschreiten den Centbereich.');
    postings.push({
      runId, source: 'workshop', sourceEventId: `werkstattkosten:${sourceRef}`, sourceRef, date: recordedOn,
      lines: [
        { account: 'Übrige Gemeinkosten', debitCents: amountCents, creditCents: 0 },
        { account: 'Werkstattverbindlichkeiten', debitCents: 0, creditCents: amountCents },
      ],
    });
  }
  postings.sort((left, right) => compareText(left.date, right.date) || compareText(left.sourceEventId, right.sourceEventId));
  pendingSourceRefs.sort(compareText);
  return { status: pendingSourceRefs.length ? 'PENDING' : 'PASS', postings, payableCents, pendingSourceRefs };
}
