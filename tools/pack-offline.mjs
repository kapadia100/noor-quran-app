// v106c: one file holding the offline Quran text (all editions) and tajweed data, so it is saved in a single quick download.
import {Buffer} from 'node:buffer';
import fs from 'node:fs';import path from 'node:path';
export function buildPack(root){const files=[];
 for(const e of ['ar','en.sahih','ur.jalandhry','ur.kanzuliman'])for(let i=1;i<=114;i++)files.push(`s/${e}/${i}.json`);
 for(let i=1;i<=114;i++)files.push(`tj/${i}.json`);
 const parts=[Buffer.from('QSP1')];const cnt=Buffer.alloc(4);cnt.writeUInt32LE(files.length);parts.push(cnt);
 for(const f of files){const b=fs.readFileSync(path.join(root,'offline',f));const p=Buffer.from('offline/'+f);const h=Buffer.alloc(2);h.writeUInt16LE(p.length);const l=Buffer.alloc(4);l.writeUInt32LE(b.length);parts.push(h,p,l,b)}
 return Buffer.concat(parts)}
export function writePack(root){const b=buildPack(root);fs.writeFileSync(path.join(root,'offline','textpack.bin'),b);return b.length}
