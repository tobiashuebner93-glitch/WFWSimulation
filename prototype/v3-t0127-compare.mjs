import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
const [basePath, candidatePath, output] = process.argv.slice(2);
const base=JSON.parse(readFileSync(basePath,'utf8').replace(/^\uFEFF/,''));
const candidate=candidatePath==='-'?null:JSON.parse(readFileSync(candidatePath,'utf8').replace(/^\uFEFF/,''));
if(candidate) {
  for(const key of ['runnerSha256','runnerFileName','instrumentationSources','node','os','options','samplingMs']) assert.deepEqual(candidate[key],base[key],`benchmark provenance differs: ${key}`);
  for(const days of [30,90]) {
    const b=base.runs.find(r=>r.days===days)?.workload, c=candidate.runs.find(r=>r.days===days)?.workload;
    for(const key of ['runnerVersion','originalWorkloadSha256','seed','runId','startDate','endDate','days']) assert.deepEqual(c?.[key],b?.[key],`workload provenance differs: ${key}`);
  }
}
const repeatPath=process.argv.find(x=>x.startsWith('--conservative-repeat='))?.slice('--conservative-repeat='.length);
let repeatEvidence=null;
if(repeatPath) {
 const raw=readFileSync(repeatPath); const previous=JSON.parse(raw.toString().replace(/^\uFEFF/,'')); assert.equal(previous.status,'PASS');
 if(base.runs[0]?.workload.runnerVersion==='T0127-BOUNDED-3'){assert.equal(previous.runnerSha256,base.runnerSha256,'v3 repeat requires the same instrumentation');assert.deepEqual(previous.instrumentationSources,base.instrumentationSources);}
 for(const key of ['node','os','options','samplingMs']) assert.deepEqual(previous[key],base[key],`repeat environment differs: ${key}`);
 for(const days of [30,90]) {const old=previous.runs.filter(r=>r.days===days),fresh=base.runs.filter(r=>r.days===days);assert.equal(old.length,3);assert.equal(fresh.length,3);for(const r of [...old,...fresh]) assert.equal(r.workload.stateHash,old[0].workload.stateHash);}
 repeatEvidence={path:repeatPath,sha256:createHash('sha256').update(raw).digest('hex'),note:base.runs[0]?.workload.runnerVersion==='T0127-BOUNDED-3'?'Separate repeated unchanged v3 baseline after >5% peak-RSS spread; identical streaming runner and helper on baseline/candidate. CP-0580.':'Separate repeated unchanged baseline after >5% peak-RSS spread; v1 lacks daily instrumentation, v2 includes it. Only identical v2 runner is compared against candidate. CP-0573.'};
}
const median=values=>[...values].sort((a,b)=>a-b)[Math.floor(values.length/2)];
const signature=r=>JSON.stringify({stateHash:r.workload.stateHash,orders:r.workload.orders,invoices:r.workload.invoices,receipts:r.workload.receipts,runEvents:r.workload.runEvents,marketInquiries:r.workload.marketInquiries,monthlyFinanceChecks:r.workload.monthlyFinanceChecks});
function summarize(report) {
  assert.equal(report.status,'PASS');
  return [30,90].map(days=>{
    const rows=report.runs.filter(r=>r.days===days);assert.equal(rows.length,3);
    assert.equal(new Set(rows.map(signature)).size,1,'serial runs must have identical semantics');
    for(const row of rows) {
      for(const key of ['runnerVersion','originalWorkloadSha256','seed','runId','startDate','endDate','days']) assert.deepEqual(row.workload[key],rows[0].workload[key],`replicate provenance differs: ${key}`);
      assert.equal(row.exitCode,0);assert.equal(row.workload.status,'PASS');assert.equal(row.workload.days,days);
    }
    const peaks=rows.map(r=>Math.max(r.nativeMaxRssBytes,r.peakWorkingSetBytes));
    const center=median(peaks),spread=(Math.max(...peaks)-Math.min(...peaks))/center;
    return {days,peaks,medianPeakBytes:center,maxPeakBytes:Math.max(...peaks),minPeakBytes:Math.min(...peaks),spread,stable:spread<=0.05,medianCpuMs:median(rows.map(r=>(r.workload.cpu.user+r.workload.cpu.system)/1000)),medianWallMs:median(rows.map(r=>r.workload.wallMs)),medianAfterGcHeapBytes:median(rows.map(r=>r.workload.afterGc.heapUsed)),stateHash:rows[0].workload.stateHash,signature:signature(rows[0])};
  });
}
const baseline=summarize(base),optimized=candidate?summarize(candidate):null;
const comparison=optimized?.map((c,i)=>{
 const b=baseline[i];assert.equal(c.signature,b.signature,'candidate must preserve canonical state and all counters');
 return {days:c.days,reduction:1-c.medianPeakBytes/b.medianPeakBytes,minimum30:c.medianPeakBytes<=0.7*b.medianPeakBytes,conservativeReduction:1-c.maxPeakBytes/b.minPeakBytes,conservative30:c.maxPeakBytes<=0.7*b.minPeakBytes,conservative60:c.maxPeakBytes<=0.4*b.minPeakBytes,conservativeNoRegression:c.maxPeakBytes<=b.minPeakBytes,optimal60:c.medianPeakBytes<=0.4*b.medianPeakBytes,noMemoryRegression:c.maxPeakBytes<=b.maxPeakBytes,cpuChange:c.medianCpuMs/b.medianCpuMs-1,cpuConflict:c.medianCpuMs>1.1*b.medianCpuMs,stable:b.stable&&c.stable};
});
const ordinary=optimized&&comparison.every(c=>c.stable&&c.noMemoryRegression&&(c.days===30||c.minimum30));
const conservative=optimized&&repeatEvidence&&comparison.every(c=>c.conservativeNoRegression&&(c.days===30||c.conservative30));
const primary=comparison?.find(c=>c.days===90);
const status=!optimized?'BASELINE':comparison.some(c=>c.cpuConflict)?'CPU_REVIEW_REQUIRED':ordinary?(primary.optimal60?'PASS_OPTIMAL':'PASS_MINIMUM'):conservative?(primary.conservative60?'PASS_OPTIMAL_CONSERVATIVE_ENVELOPE':'PASS_CONSERVATIVE_ENVELOPE'):'NONPASS';
const result={status,repeatEvidence,baseline,optimized,comparison};
writeFileSync(output,JSON.stringify(result,null,2));
console.log(JSON.stringify({status,comparison,baseline:baseline.map(({signature,...row})=>row)}));
