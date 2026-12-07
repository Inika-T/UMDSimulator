// Builds the browser copies of React that the dev server's import map points at (vendor/react/), the same way three is
// vendored: `node tools/vendor-react.mjs` after changing the react version. The production build (tools/build.mjs)
// does not use these files: esbuild bundles react straight from node_modules.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { build } from 'esbuild';

const require = createRequire(import.meta.url);
const OUT = path.resolve('vendor/react'), TMP = path.resolve('vendor/react/.entries');
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(TMP, { recursive: true });
// react ships CommonJS, which has no named exports a browser can import: each entry re-exports them by name
const entry = (file, spec) => {
  const names = Object.keys(require(spec)).filter((k) => k !== 'default' && /^[A-Za-z_$][\w$]*$/.test(k));
  fs.writeFileSync(path.join(TMP, file), `import M from '${spec}';\nexport default M;\nexport const { ${names.join(', ')} } = M;\n`);
  return path.join(TMP, file);
};
await build({
  entryPoints: { react: entry('react.js', 'react'), 'react-dom-client': entry('react-dom-client.js', 'react-dom/client'), 'jsx-runtime': entry('jsx-runtime.js', 'react/jsx-runtime') },
  bundle: true, splitting: true, format: 'esm', minify: true, target: 'es2022', outdir: OUT, chunkNames: 'chunk-[hash]',
  define: { 'process.env.NODE_ENV': '"production"' }, legalComments: 'eof', logLevel: 'warning',
});
fs.rmSync(TMP, { recursive: true, force: true });
for (const f of fs.readdirSync(OUT)) console.log(`vendor/react/${f} ${(fs.statSync(path.join(OUT, f)).size / 1024).toFixed(0)} KB`);
