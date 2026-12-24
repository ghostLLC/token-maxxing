import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as esbuild from 'esbuild';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const entry = path.join(__dirname, 'src', 'app.ts');
const templatePath = path.join(__dirname, 'template.html');
const outHtmlPath = path.join(__dirname, 'dashboard.html');

const result = await esbuild.build({
  entryPoints: [entry],
  bundle: true,
  format: 'iife',
  target: 'es2022',
  minify: true,
  write: false,
});

const js = result.outputFiles[0].text.replace(/<\/script>/gi, '<\\/script>');
const template = fs.readFileSync(templatePath, 'utf8');
const placeholder = '<!-- APP_BUNDLE_SCRIPT -->';
if (!template.includes(placeholder)) {
  throw new Error(`Missing ${placeholder} placeholder in template.html`);
}

// IMPORTANT: Use a function replacer so $&, $`, $', $$ in the minified JS are NEVER expanded!
const finalHtml = template.replace(placeholder, () => `<script>${js}</script>`);
fs.writeFileSync(outHtmlPath, finalHtml, 'utf8');

// Post-build integrity check: parse the exact inlined <script> to guarantee zero syntax corruption
const verifyHtml = fs.readFileSync(outHtmlPath, 'utf8');
const scriptMatch = verifyHtml.match(/<script>([\s\S]*)<\/script>/);
if (!scriptMatch) {
  throw new Error('Verification failed: missing <script> tag in dashboard.html');
}
const extractedJs = scriptMatch[1];
if (extractedJs.includes('<!doctype html>')) {
  throw new Error('Verification failed: HTML leaked into <script> bundle');
}
new Function(extractedJs);

console.log(
  `Built & verified ${outHtmlPath} (${(Buffer.byteLength(finalHtml, 'utf8') / 1024).toFixed(1)} KB, JS syntax OK)`
);
