/**
 * Generate Markdown API documentation from OpenAPI spec.
 *
 * Đọc OpenAPI spec từ backend (in-memory, không cần server chạy) và sinh
 * bộ file Markdown trong `docs/api-specification/`.
 *
 * Cách chạy:
 *   cd backend && npx tsx scripts/openapi-to-markdown.ts
 *
 * Output:
 *   docs/api-specification/
 *     ENDPOINT-INDEX.md           — Bảng tổng 1 trang
 *     01-AUTH.md ... 26-BLOG.md   — Mỗi tag 1 file chi tiết
 */

import { mkdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { buildOpenApiDocument } from '../src/docs/openapi.js';

const DOCS_DIR = resolve(import.meta.dirname, '../../docs/api-specification');

type SpecMethod = {
  summary?: string;
  description?: string;
  tags?: string[];
  security?: Array<Record<string, unknown>>;
  parameters?: Array<Record<string, unknown>>;
  requestBody?: Record<string, unknown>;
  responses?: Record<string, Record<string, unknown>>;
};

type SpecPath = Record<string, SpecMethod>;

type EndpointInfo = {
  path: string;
  method: string;
  summary: string;
  description: string;
  tags: string[];
  hasAuth: boolean;
  authRoles: string;
};

const HTTP_METHODS = ['get', 'post', 'put', 'patch', 'delete'] as const;

function deriveAuthLevel(summary: string, description: string, hasSecurity: boolean): string {
  if (!hasSecurity) return 'Public';
  const text = (summary + ' ' + description).toLowerCase();
  if (text.includes('admin only')) return 'Admin Only';
  if (text.includes('admin/staff')) return 'Admin/Staff';
  if (text.includes('admin')) return 'Admin/Staff';
  return 'Authenticated';
}

function collectEndpoints(): EndpointInfo[] {
  const spec = buildOpenApiDocument();
  const paths = spec.paths as Record<string, SpecPath>;
  const endpoints: EndpointInfo[] = [];

  for (const [path, methods] of Object.entries(paths)) {
    for (const method of HTTP_METHODS) {
      const op = methods[method];
      if (!op) continue;
      const tags = op.tags || ['Untagged'];
      const summary = op.summary || '';
      const description = op.description || '';
      const hasSecurity = Array.isArray(op.security) && op.security.length > 0;
      endpoints.push({
        path,
        method: method.toUpperCase(),
        summary,
        description,
        tags,
        hasAuth: hasSecurity,
        authRoles: deriveAuthLevel(summary, description, hasSecurity),
      });
    }
  }
  return endpoints;
}

function groupByTag(endpoints: EndpointInfo[]): Map<string, EndpointInfo[]> {
  const map = new Map<string, EndpointInfo[]>();
  for (const ep of endpoints) {
    const tag = ep.tags[0];
    if (!map.has(tag)) map.set(tag, []);
    map.get(tag)!.push(ep);
  }
  return map;
}

function slugifyTag(tag: string): string {
  return tag.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
}

function renderEndpointRow(ep: EndpointInfo): string {
  const authBadge = ep.authRoles;
  return `| \`${ep.method}\` | \`${ep.path}\` | ${authBadge} | ${ep.summary.replace(/\|/g, '\\|')} |`;
}

function renderEndpointDetail(ep: EndpointInfo, spec: any): string {
  const op = spec.paths[ep.path][ep.method.toLowerCase()];
  let md = `### \`${ep.method}\` \`${ep.path}\`\n\n`;
  md += `**${ep.summary}**\n\n`;
  if (ep.description) md += `${ep.description}\n\n`;
  md += `- **Auth:** ${ep.authRoles}\n`;
  if (op.parameters && op.parameters.length > 0) {
    md += `- **Parameters:**\n`;
    for (const p of op.parameters) {
      if (p.$ref) {
        const refName = (p.$ref as string).split('/').pop();
        md += `  - \`${refName}\` (ref)\n`;
      } else {
        const schema = p.schema || {};
        md += `  - \`${p.name}\` (${p.in}, ${schema.type || 'string'}${p.required ? ', required' : ''}) — ${p.description || ''}\n`;
      }
    }
  }
  if (op.requestBody) {
    md += `- **Request body:** required ${op.requestBody.required ? '✅' : '❌'}\n`;
    const content = op.requestBody.content || {};
    for (const ct of Object.keys(content)) {
      md += `  - Content-Type: \`${ct}\`\n`;
    }
  }
  if (op.responses) {
    md += `- **Responses:**\n`;
    for (const [code, resp] of Object.entries(op.responses)) {
      const r = resp as any;
      const descr = r.description || (r.$ref ? `(ref: ${r.$ref})` : '');
      md += `  - \`${code}\` — ${descr}\n`;
    }
  }
  md += '\n';
  return md;
}

async function generateModuleFile(
  tag: string,
  endpoints: EndpointInfo[],
  spec: any,
  order: number,
): Promise<{ filename: string; tagDescription: string }> {
  const tagMeta = (spec.tags as Array<{ name: string; description: string }>).find((t) => t.name === tag);
  const description = tagMeta?.description || '';
  const filename = `${String(order).padStart(2, '0')}-${slugifyTag(tag)}.md`;

  let md = `# ${tag}\n\n`;
  md += `> ${description}\n\n`;
  md += `**Tổng số endpoint:** ${endpoints.length}\n\n`;
  md += `## Bảng tóm tắt\n\n`;
  md += `| Method | Path | Quyền | Mô tả |\n|---|---|---|---|\n`;
  for (const ep of endpoints) {
    md += renderEndpointRow(ep) + '\n';
  }
  md += `\n## Chi tiết từng endpoint\n\n`;
  for (const ep of endpoints) {
    md += renderEndpointDetail(ep, spec);
  }

  await writeFile(join(DOCS_DIR, filename), md, 'utf-8');
  return { filename, tagDescription: description };
}

async function generateIndexFile(endpoints: EndpointInfo[]): Promise<void> {
  let md = `# Linea Jewelry — Endpoint Index\n\n`;
  md += `> Bảng tổng hợp **${endpoints.length} endpoint** trên ${new Set(endpoints.map((e) => e.tags[0])).size} module.\n\n`;
  md += `Để xem chi tiết từng endpoint (body, response, error case), mở file module tương ứng trong cùng thư mục.\n\n`;
  md += `## Bảng tổng\n\n`;
  md += `| # | Module | Method | Path | Quyền | Mô tả |\n|---|---|---|---|---|---|\n`;
  endpoints.forEach((ep, idx) => {
    md += `| ${idx + 1} | ${ep.tags[0]} | \`${ep.method}\` | \`${ep.path}\` | ${ep.authRoles} | ${ep.summary.replace(/\|/g, '\\|')} |\n`;
  });
  md += `\n## Thống kê theo quyền\n\n`;
  const byAuth = new Map<string, number>();
  for (const ep of endpoints) byAuth.set(ep.authRoles, (byAuth.get(ep.authRoles) || 0) + 1);
  md += `| Quyền | Số endpoint |\n|---|---|\n`;
  for (const [auth, count] of byAuth.entries()) md += `| ${auth} | ${count} |\n`;
  await writeFile(join(DOCS_DIR, 'ENDPOINT-INDEX.md'), md, 'utf-8');
}

async function main() {
  await mkdir(DOCS_DIR, { recursive: true });
  const spec = buildOpenApiDocument() as any;
  const endpoints = collectEndpoints();
  const byTag = groupByTag(endpoints);

  // Order theo cách module được import (Health → Auth → ... → Blog)
  const tagOrder = (spec.tags as Array<{ name: string }>).map((t) => t.name);
  let order = 1;
  for (const tag of tagOrder) {
    const eps = byTag.get(tag);
    if (!eps) continue;
    const { filename } = await generateModuleFile(tag, eps, spec, order);
    console.log(`✓ ${filename} (${eps.length} endpoints)`);
    order++;
  }
  await generateIndexFile(endpoints);
  console.log(`✓ ENDPOINT-INDEX.md (${endpoints.length} total)`);
  console.log(`\nDone. Output → ${DOCS_DIR}`);
}

main().catch((err) => {
  console.error('❌ Failed:', err);
  process.exit(1);
});
