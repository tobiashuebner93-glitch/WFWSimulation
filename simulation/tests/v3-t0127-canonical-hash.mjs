import { createHash } from 'node:crypto';
// Emits exactly the historical stable() representation without materializing
// the complete tree string. Pending chunks are bounded; a single JSON scalar
// token may exceed the target and is then emitted immediately without caching.
export function forEachCanonicalChunk(value, emit, targetChars = 65536) {
  if (!Number.isSafeInteger(targetChars) || targetChars < 1) throw new TypeError('positive chunk target required');
  const chunks=[]; let chars=0;
  const flush=()=>{if(chars){emit(chunks.join(''));chunks.length=0;chars=0;}};
  const token=text=>{if(text.length>=targetChars){flush();emit(text);}else{chunks.push(text);chars+=text.length;if(chars>=targetChars)flush();}};
  function visit(item,context='root') {
    if(Array.isArray(item)) {
      token('[');
      for(let index=0;index<item.length;index++){if(index)token(',');if(index in item)visit(item[index],'array');}
      token(']');
    } else if(item && typeof item==='object') {
      token('{');const keys=Object.keys(item).sort();
      for(let index=0;index<keys.length;index++){if(index)token(',');const key=keys[index];token(JSON.stringify(key));token(':');visit(item[key],'object');}
      token('}');
    } else {
      const encoded=JSON.stringify(item);
      if(encoded!==undefined)token(encoded);
      else if(context==='object')token('undefined'); // historical template interpolation
      else if(context==='root')throw new TypeError('canonical root has no string representation');
      // Historical Array.map(stable).join drops undefined values and holes.
    }
  }
  visit(value);flush();
}
export function canonicalSha256(value) {
  const result=createHash('sha256');forEachCanonicalChunk(value,chunk=>result.update(chunk));return result.digest('hex');
}
