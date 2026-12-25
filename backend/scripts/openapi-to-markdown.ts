/**
 * Generate docs/api-specification/ENDPOINT-INDEX.md from the Swagger document.
 * Run: npm run docs:index
 */
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { accessLevel, buildOpenApiDocument } from '../src/docs/openapi.js';

const OUTPUT = resolve(import.meta.dirname, '../../docs/api-specification/ENDPOINT-INDEX.md');

type Operation = { summary?: string; tags?: string[]; security?: unknown[] };

const spec = buildOpenApiDocument();
const rowsByTag = new Map<string, string[]>(spec.tags.map((tag) => [tag.name, []]));
let total = 0;

for (const [path, methods] of Object.entries(spec.paths)) {
  for (const [method, op] of Object.entries(methods as Record<string, Operation>)) {
    const rows = rowsByTag.get(op.tags?.[0] ?? '');
    if (!rows) throw new Error(`Unknown tag: ${method} ${path}`);
    rows.push(`| \`${method.toUpperCase()}\` | \`/api${path}\` | ${accessLevel(op)} | ${op.summary ?? ''} |`);
    total++;
  }
}

const sections = [...rowsByTag].map(([tag, rows]) =>
  [`## ${tag}`, '', '| Method | Path | Access | Summary |', '|---|---|---|---|', ...rows, ''].join('\n'),
);

writeFileSync(
  OUTPUT,
  [
    '# Endpoint index',
    '',
    `${total} endpoints in ${rowsByTag.size} groups. Generated from the Swagger document by \`npm run docs:index\` (in \`backend/\`). Do not edit by hand.`,
    '',
    'Request and response details are in Swagger: see [README.md](README.md). Summaries are in Vietnamese, like the rest of the Swagger document.',
    '',
    ...sections,
  ].join('\n'),
);
console.log(`${total} endpoints written to ${OUTPUT}`);
