/**
 * Compare the Express routes with the Swagger document: same endpoints, same access level.
 * Run: npm run docs:check
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { accessLevel, buildOpenApiDocument } from '../src/docs/openapi.js';

const SRC = resolve(import.meta.dirname, '../src');
// Drop whole-line and block comments only; a "//" inside a string stays.
const read = (file: string) =>
  readFileSync(resolve(SRC, file), 'utf-8').replace(/^\s*\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');

function accessOf(code: string): string | null {
  const roles = code.match(/authorize\(([^)]*)\)/);
  if (roles) return roles[1].includes('STAFF') ? 'Admin, Staff' : 'Admin';
  return code.includes('verifyToken') ? 'Signed in' : null;
}

const app = read('app.ts');
const routes = new Map<string, string>();

for (const [, method, path] of app.matchAll(/app\.(get|post|put|patch|delete)\('(\/api\/[^']+)'/g)) {
  routes.set(`${method.toUpperCase()} ${path.replace('/api', '')}`, 'Public');
}

function addRouter(file: string, prefix: string) {
  const code = read(`routes/${file}.ts`);
  const shared = accessOf(code.match(/router\.use\(([^;]*)\);/)?.[1] ?? '');
  for (const [, method, path, rest] of code.matchAll(/router\.(get|post|put|patch|delete)\(\s*'([^']*)'([\s\S]*?)\);/g)) {
    const full = (prefix + path).replace(/\/$/, '').replace(/:(\w+)/g, '{$1}');
    routes.set(`${method.toUpperCase()} ${full}`, accessOf(rest) ?? shared ?? 'Public');
  }
}

for (const [, name, file] of app.matchAll(/import (\w+) from '\.\/routes\/(\w+)\.js'/g)) {
  const prefix = app.match(new RegExp(`app\\.use\\('/api(/[\\w-]+)', ${name}\\)`))?.[1];
  if (!prefix) throw new Error(`No app.use() found for ${file}`);
  addRouter(file, prefix);
}
addRouter('variantRoute', '/products/{productId}/variants'); // mounted inside productRoute

const documented = new Map<string, string>();
for (const [path, methods] of Object.entries(buildOpenApiDocument().paths)) {
  for (const [method, op] of Object.entries(methods as Record<string, Parameters<typeof accessLevel>[0]>)) {
    documented.set(`${method.toUpperCase()} ${path}`, accessLevel(op));
  }
}

const problems = [
  ...[...routes.keys()].filter((k) => !documented.has(k)).map((k) => `missing in Swagger: ${k}`),
  ...[...documented.keys()].filter((k) => !routes.has(k)).map((k) => `not in the routes: ${k}`),
  ...[...routes].filter(([k, v]) => documented.has(k) && documented.get(k) !== v)
    .map(([k, v]) => `access differs: ${k} (route: ${v}, Swagger: ${documented.get(k)})`),
];
console.log(`${routes.size} routes, ${documented.size} in Swagger, ${problems.length} problems`);
problems.forEach((p) => console.log(`- ${p}`));
if (routes.size === 0 || problems.length > 0) process.exit(1);
