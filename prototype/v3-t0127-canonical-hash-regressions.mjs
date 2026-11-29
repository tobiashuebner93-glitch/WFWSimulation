import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {canonicalSha256,forEachCanonicalChunk} from './v3-t0127-canonical-hash.mjs';
const stable=value=>Array.isArray(value)?`[${value.map(stable).join(',')}]`:value&&typeof value==='object'?`{${Object.keys(value).sort().map(key=>`${JSON.stringify(key)}:${stable(value[key])}`).join(',')}}`:JSON.stringify(value);
const sparse=new Array(5);sparse[2]={undefinedValue:undefined};
const corpus=[null,true,0,-0,NaN,Infinity,-Infinity,'"\\\n\t\u0000 München 😀 \ud800',{},[],[undefined,()=>1,Symbol('x'),null],sparse,{z:1,a:{b:undefined,a:[]},'ä':'🧰'},new Date('2027-01-04'),{long:'Ü😀'.repeat(100000)}];
let seed=1729;const next=()=>{seed=(seed*1664525+1013904223)>>>0;return seed;};
for(let i=0;i<100;i++)corpus.push({id:next(),values:Array.from({length:next()%15},()=>({n:(next()%20000-10000)/100,s:String.fromCodePoint(0x20+next()%1000),missing:undefined}))});
for(const item of corpus){const expected=stable(item);for(const limit of [1,7,65536]){const chunks=[];forEachCanonicalChunk(item,chunk=>chunks.push(chunk),limit);assert.equal(chunks.join(''),expected);assert.equal(canonicalSha256(item),createHash('sha256').update(expected).digest('hex'));}}
for(const item of [undefined,()=>1,Symbol('root'),5n])assert.throws(()=>canonicalSha256(item),TypeError);
console.log('PASS T0127 canonical streaming: exact historical bytes/SHA, key order, unicode/escaping/surrogates, numeric edges, sparse/undefined arrays and bounded pending chunks');
