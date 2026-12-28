// Puts a fingerprint of each file on its address in index.html, so a browser can never mix an old file
// with a new one after publishing. Run it after changing any script or the styles:  node tools/stamp.mjs
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);
const read = path => readFileSync(new URL(path, root), 'utf8');
const at = path => `${path}?v=${createHash('sha256').update(read(path)).digest('hex').slice(0, 8)}`;

export function stamped(html = read('index.html')) {
  const scripts = readdirSync(new URL('js/', root), { recursive: true }).filter(f => f.endsWith('.js')).map(f => `js/${f}`);
  const map = { imports: Object.fromEntries(scripts.sort().map(f => [`./${f}`, `./${at(f)}`])) };
  return html
    .replace(/<script type="importmap">.*?<\/script>\n/s, '')
    .replace(/href="styles\.css[^"]*"/, `href="${at('styles.css')}"`)
    .replace(/href="scene\.css[^"]*"/, `href="${at('scene.css')}"`)
    .replace(/href="field\.css[^"]*"/, 'href="'+at('field.css')+'"')
    .replace(/<script type="module" src="js\/app\.js[^"]*"><\/script>/,
      `<script type="importmap">${JSON.stringify(map)}</script>\n<script type="module" src="${at('js/app.js')}"></script>`);
}


export function stampedBench(html = read('sound/index.html')) {
  const imports = Object.fromEntries(['opening-audio','sfx','bubble','crew','ui','script'].map(name => {
    const path = 'js/'+name+'.js';
    return ['../'+path,'../'+at(path)];
  }));
  return html
    .replace(/<script type="importmap">.*?<\/script>\n/s, '')
    .replace(/<script type="module" src="bench\.js[^"]*"><\/script>/,
      '<script type="importmap">'+JSON.stringify({imports})+'</script>\n<script type="module" src="'+at('sound/bench.js').slice(6)+'"></script>');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  writeFileSync(new URL('index.html',root),stamped());
  writeFileSync(new URL('sound/index.html',root),stampedBench());
}
