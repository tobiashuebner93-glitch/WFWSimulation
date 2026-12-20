import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const [input, output] = process.argv.slice(2);
if (!input || !output) throw new Error('Usage: node heap-summary.mjs snapshot output.json');
let raw = readFileSync(input);
const snapshotSha256 = createHash('sha256').update(raw).digest('hex');
const h = JSON.parse(raw.toString()); raw = null;
const nf = h.snapshot.meta.node_fields, ef = h.snapshot.meta.edge_fields;
const nt = h.snapshot.meta.node_types[0], et = h.snapshot.meta.edge_types[0];
const nw = nf.length, ew = ef.length, n = h.nodes.length/nw;
const NI = Object.fromEntries(nf.map((v,i)=>[v,i]));
const EI = Object.fromEntries(ef.map((v,i)=>[v,i]));
const first = new Uint32Array(n+1);
for (let v=0;v<n;v++) first[v+1]=first[v]+h.nodes[v*nw+NI.edge_count]*ew;
const weak = et.indexOf('weak');
const isStrong = e => h.edges[e+EI.type] !== weak;
const target = e => h.edges[e+EI.to_node]/nw;
const dfs = new Int32Array(n).fill(-1), vertex = new Int32Array(n), parent = new Int32Array(n).fill(-1);
const cursor = new Uint32Array(n); cursor.set(first.subarray(0,n));
let count=1; dfs[0]=0;vertex[0]=0;
const stack=[0];
while(stack.length) {
  const v=stack.at(-1); let e=cursor[v];
  while(e<first[v+1] && (!isStrong(e) || dfs[target(e)]!==-1)) e+=ew;
  cursor[v]=e+ew;
  if(e>=first[v+1]) {stack.pop();continue;}
  const w=target(e);dfs[w]=count;vertex[count]=w;parent[count]=dfs[v];count++;stack.push(w);
}
const pc = new Uint32Array(count+1);
for(let v=0;v<n;v++) if(dfs[v]!==-1) for(let e=first[v];e<first[v+1];e+=ew) if(isStrong(e) && dfs[target(e)]!==-1) pc[dfs[target(e)]+1]++;
for(let i=1;i<=count;i++)pc[i]+=pc[i-1];
const pred=new Int32Array(pc[count]), pos=new Uint32Array(pc);
for(let v=0;v<n;v++) if(dfs[v]!==-1) for(let e=first[v];e<first[v+1];e+=ew) if(isStrong(e) && dfs[target(e)]!==-1) pred[pos[dfs[target(e)]]++]=dfs[v];
const semi=new Int32Array(count), label=new Int32Array(count), ancestor=new Int32Array(count).fill(-1), idom=new Int32Array(count).fill(-1), bucket=new Int32Array(count).fill(-1), next=new Int32Array(count).fill(-1);
for(let i=0;i<count;i++)semi[i]=label[i]=i;
function evaluate(v) {
  if(ancestor[v]===-1)return label[v];
  const path=[];let p=v;
  while(ancestor[p]!==-1 && ancestor[ancestor[p]]!==-1) {path.push(p);p=ancestor[p];}
  for(let i=path.length-1;i>=0;i--) {p=path[i];const a=ancestor[p];if(semi[label[a]]<semi[label[p]])label[p]=label[a];ancestor[p]=ancestor[a];}
  return label[v];
}
for(let w=count-1;w>0;w--) {
  for(let i=pc[w];i<pc[w+1];i++)semi[w]=Math.min(semi[w],semi[evaluate(pred[i])]);
  next[w]=bucket[semi[w]];bucket[semi[w]]=w;ancestor[w]=parent[w];
  let v=bucket[parent[w]];bucket[parent[w]]=-1;
  while(v!==-1) {const u=evaluate(v);idom[v]=semi[u]<semi[v]?u:parent[w];v=next[v];}
}
for(let w=1;w<count;w++)if(idom[w]!==semi[w])idom[w]=idom[idom[w]];
const retained=new Float64Array(count);
for(let i=0;i<count;i++)retained[i]=h.nodes[vertex[i]*nw+NI.self_size];
for(let i=count-1;i>0;i--)retained[idom[i]]+=retained[i];
const name=v=>h.strings[h.nodes[v*nw+NI.name]];
const type=v=>nt[h.nodes[v*nw+NI.type]];
const edgeName=e=>['element','hidden'].includes(et[h.edges[e+EI.type]])?String(h.edges[e+EI.name_or_index]):h.strings[h.edges[e+EI.name_or_index]];
const describe=v=>({nodeIndex:v,type:type(v),name:name(v).slice(0,120),selfBytes:h.nodes[v*nw+NI.self_size],retainedBytes:dfs[v]===-1?0:retained[dfs[v]]});
const child=(v,key)=>{for(let e=first[v];e<first[v+1];e+=ew)if(edgeName(e)===key)return target(e);return -1;};
const roots=[];const top=[];const byType={};
for(let v=0;v<n;v++) {
  const t=type(v);byType[t]??={nodes:0,selfBytes:0};byType[t].nodes++;byType[t].selfBytes+=h.nodes[v*nw+NI.self_size];
  if(dfs[v]!==-1 && retained[dfs[v]]>1000000)top.push(v);
  if(t==='object' && name(v)==='Object' && child(v,'dayEvents')!==-1 && child(v,'modules')!==-1 && child(v,'runId')!==-1) roots.push(v);
}
top.sort((a,b)=>retained[dfs[b]]-retained[dfs[a]]);
const sections=[];
for(const root of roots) {
  sections.push({path:'run',...describe(root)});
  for(const key of ['dayEvents','modules','customerWorkOrders','financeHandoffs','processedDays']) {const v=child(root,key);if(v!==-1)sections.push({path:'run.'+key,rootNode:root,...describe(v)});}
  const modules=child(root,'modules');
  for(const key of ['market','product','macro','formation','learning']) {const v=child(modules,key);if(v!==-1)sections.push({path:'run.modules.'+key,rootNode:root,...describe(v)});}
}
writeFileSync(output,JSON.stringify({snapshotSha256,nodes:n,strongReachableNodes:count,heapSelfBytes:retained[0],method:'Lengauer-Tarjan immediate dominators over strong edges (weak edges excluded); snapshot includes benchmark save/restore copies; section retained bytes are exclusive dominator subtrees, nested entries overlap.',byType,sections,topRetainers:top.slice(0,20).map(describe)},null,2));
console.log(JSON.stringify({status:'PASS',nodes:n,roots:roots.length,heapSelfBytes:retained[0]}));
