// Run once after exporting a new rig. The game can also read the uncompressed GLBs.
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

const source = new URL('../img/crew3/', import.meta.url);
const packed = new URL('packed/', source);
mkdirSync(packed, { recursive: true });
for (const file of readdirSync(source).filter(name => name.endsWith('.glb'))) {
  const bytes = readFileSync(new URL(file, source));
  writeFileSync(new URL(file.replace('.glb','.bin'), packed), gzipSync(bytes, {level:9}));
}
