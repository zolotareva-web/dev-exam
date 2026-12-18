import { build } from 'esbuild';
import { mkdir, copyFile, readFile, readdir } from 'node:fs/promises';

const outdir = 'assets/editor';
await mkdir(outdir, { recursive: true });
await build({
  entryPoints: {
    editor: 'editor-entry.js',
    'editor.worker': 'node_modules/monaco-editor/esm/vs/editor/editor.worker.js',
    'html.worker': 'node_modules/monaco-editor/esm/vs/language/html/html.worker.js',
    'css.worker': 'node_modules/monaco-editor/esm/vs/language/css/css.worker.js',
    'ts.worker': 'node_modules/monaco-editor/esm/vs/language/typescript/ts.worker.js'
  },
  outdir, bundle: true, format: 'iife', minify: true,
  loader: { '.ttf': 'file' }, assetNames: '[name]-[hash]',
  legalComments: 'linked', target: ['chrome109', 'firefox115', 'edge109']
});
await build({entryPoints:['runtime-entry.js'],outfile:'assets/runtime/runtime.js',bundle:true,format:'iife',minify:true,legalComments:'linked',target:['chrome109','firefox115','edge109']});
await copyFile('node_modules/monaco-editor/LICENSE', `${outdir}/MONACO-LICENSE.txt`);
await copyFile('node_modules/monaco-editor/ThirdPartyNotices.txt', `${outdir}/ThirdPartyNotices.txt`);
await mkdir(`${outdir}/licenses`, { recursive: true });
const lock = JSON.parse(await readFile('package-lock.json', 'utf8'));
for (const [directory, info] of Object.entries(lock.packages)) {
  if (!directory.startsWith('node_modules/') || info.dev) continue;
  const files = await readdir(directory, { withFileTypes: true });
  for (const file of files) {
    if (file.isFile() && /^(licen[cs]e|thirdparty)/i.test(file.name)) {
      const prefix = directory.replace(/^node_modules\//, '').replace(/[^a-z0-9.-]/gi, '_');
      await copyFile(`${directory}/${file.name}`, `${outdir}/licenses/${prefix}-${file.name}.txt`);
    }
  }
}
console.log('Готово: локальный редактор и языковые службы в assets/editor.');
