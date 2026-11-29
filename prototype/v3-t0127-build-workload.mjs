import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const sourceUrl = new URL('./v3-t0074-positive-annual-economic-flow-smoke.mjs', import.meta.url);
const original = readFileSync(sourceUrl, 'utf8');
const sha = createHash('sha256').update(original).digest('hex');
const normalized = original.replace(/\r\n/g, '\n');
const boundary = "\nassert.equal(run.currentDate, END);";
if (!normalized.includes(boundary)) throw new Error('Annual workload boundary changed; review generator');
let source = normalized.slice(0, normalized.indexOf(boundary));
source = source.replace("const END = '2027-12-31';", `const days = Number(process.argv.find(x => x.startsWith('--days='))?.split('=')[1] ?? 30);
if (![30, 90].includes(days)) throw new Error('Only 30/90-day benchmark windows allowed');
const END = new Date(Date.parse(START + 'T12:00:00Z') + (days - 1) * 86400000).toISOString().slice(0, 10);
const started = process.hrtime.bigint();
const cpuStart = process.cpuUsage();
const dailyMemory = [];`);
source = source.replace('  const period = date.slice(0, 7);\n  const openInput', '  dailyMemory.push({ date, ...process.memoryUsage() });\n  const period = date.slice(0, 7);\n  const openInput');
if (!source.includes('dailyMemory.push({ date, ...process.memoryUsage() })')) throw new Error('Daily-memory instrumentation was not inserted');
if (!source.includes("const days = Number(process.argv")) throw new Error('Bounded date instrumentation was not inserted');
source = `// Generated bounded T-0127 workload; original workload SHA256 ${sha}\nimport { writeFileSync } from 'node:fs';\nimport { serialize, writeHeapSnapshot } from 'node:v8';\n` + source;
source += `
assert.equal(run.currentDate, END);
assert.equal(validateV3RunState(run), true);
const reconciliation = reconcileV3Finance(financeState, END);
const sourceNet = financeState.orders.reduce((sum, order) => sum + order.amountCents, 0);
assert.equal(reconciliation.flows.recognizedRevenueCents, sourceNet);
assert.equal(new Set(receivedCustomerPaymentIds).size, receivedCustomerPaymentIds.length);
const envelope = createRunSaveEnvelope(run, financeState);
const restored = restoreRunSaveEnvelope(JSON.parse(JSON.stringify(envelope)));
const stateHash = hash({ run, financeState });
assert.equal(hash({ run: restored.runState, financeState: restored.financeState }), stateHash);
globalThis.gc?.();
const afterGc = process.memoryUsage();
const profilePath = process.argv.find(x => x.startsWith('--profile-output='))?.slice('--profile-output='.length);
function writeProfile() {
  const sections = Object.entries(run).map(([key, value]) => ({ path: 'run.' + key, serializedBytes: serialize(value).byteLength }));
  for (const [key, value] of Object.entries(run.modules)) sections.push({ path: 'run.modules.' + key, serializedBytes: serialize(value).byteLength });
  for (const phase of new Set(run.dayEvents.map(event => event.phase))) sections.push({ path: 'run.dayEvents.phase:' + phase, serializedBytes: serialize(run.dayEvents.filter(event => event.phase === phase)).byteLength });
  const dailyResults = run.dayEvents.filter(event => event.phase === 'day_result');
  const inquiryViews = dailyResults.flatMap(event => event.result?.playerInquiries ?? []);
  const profile = { sections: sections.sort((a,b) => b.serializedBytes-a.serializedBytes), inquiryViewRows: inquiryViews.length, uniqueInquiryViewObjects: new Set(inquiryViews).size, afterGc, note: 'serialized sizes are not retained heap bytes; overlapping sections must not be summed' };
  writeFileSync(profilePath, JSON.stringify(profile, null, 2));
}
if (profilePath) {
  writeProfile(); // Diagnostic arrays leave the stack before GC/snapshot.
  globalThis.gc?.();
  if (process.memoryUsage().heapUsed < 256 * 1024 * 1024) writeHeapSnapshot(profilePath + '.heapsnapshot');
}
const usage = process.resourceUsage();
console.log(JSON.stringify({ status: 'PASS', runnerVersion: 'T0127-BOUNDED-2', originalWorkloadSha256: '${sha}', days, startDate: START, endDate: END, seed: SEED, runId: RUN_ID,
  stateHash, orders: completedCustomerOrders.size, invoices: createdInvoiceIds.length, receipts: receivedCustomerPaymentIds.length, runEvents: run.dayEvents.length,
  marketInquiries: run.modules.market.inquiries.length, monthlyFinanceChecks, annualSmokeExecuted: false, pendingFinance: true,
  wallMs: Number(process.hrtime.bigint()-started)/1e6, cpu: process.cpuUsage(cpuStart), nativeMaxRssBytes: usage.maxRSS*1024, afterGc, dailyMemory }));
`;
const streaming=process.argv.includes('--stream-hash');
if(streaming){
 source="// V3 measurement: identical workload and canonical SHA256 bytes; bounded hash buffering.\nimport { canonicalSha256 } from './v3-t0127-canonical-hash.mjs';\n"+source;
 const originalHash="const hash = value => createHash('sha256').update(stable(value)).digest('hex');";
 if(!source.includes(originalHash))throw new Error('Hash instrumentation boundary changed');
 source=source.replace(originalHash,'const hash = canonicalSha256;').replace("runnerVersion: 'T0127-BOUNDED-2'","runnerVersion: 'T0127-BOUNDED-3'");
}
const output = process.argv.find(x => x.startsWith('--output='))?.slice('--output='.length) ?? new URL(streaming?'./v3-t0127-memory-workload-v3.mjs':'./v3-t0127-memory-workload.mjs', import.meta.url);
writeFileSync(output, source);
console.log('Generated bounded workload from ' + sha);
