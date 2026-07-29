import { access, readFile, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';

const outputFileName = '고리-무리-및-뉴만-투영도-시각화-도구-v2.html';
const distRoot = resolve('dist');
const sourceHtmlPath = join(distRoot, 'index.html');
const outputHtmlPath = resolve(outputFileName);

await access(sourceHtmlPath);

let html = await readFile(sourceHtmlPath, 'utf8');

html = await inlineStyles(html);
html = await inlineModules(html);

await writeFile(outputHtmlPath, html, 'utf8');
console.log(`Created ${outputHtmlPath}`);

async function inlineStyles(input) {
  const linkPattern = /<link rel="stylesheet" crossorigin href="([^"]+)">/g;
  let output = input;
  const matches = [...input.matchAll(linkPattern)];

  for (const match of matches) {
    const assetPath = resolveAsset(match[1]);
    const css = await readFile(assetPath, 'utf8');
    output = output.replace(match[0], () => `<style>\n${css}\n</style>`);
  }

  return output;
}

async function inlineModules(input) {
  const scriptPattern = /<script type="module" crossorigin src="([^"]+)"><\/script>/g;
  let output = input;
  const matches = [...input.matchAll(scriptPattern)];

  for (const match of matches) {
    const assetPath = resolveAsset(match[1]);
    const js = await readFile(assetPath, 'utf8');
    output = output.replace(match[0], () => `<script type="module">\n${js}\n</script>`);
  }

  return output;
}

function resolveAsset(href) {
  const cleanHref = href.replace(/^\/+/, '');
  const assetPath = resolve(dirname(sourceHtmlPath), cleanHref);
  if (!assetPath.startsWith(distRoot)) {
    throw new Error(`Refusing to inline an asset outside dist: ${href}`);
  }
  return assetPath;
}
