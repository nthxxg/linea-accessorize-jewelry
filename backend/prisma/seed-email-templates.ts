/**
 * Email Templates Seed Script (Safe to re-run)
 *
 * This script ONLY updates email templates — it does NOT touch
 * any other data (products, users, orders, etc.).
 *
 * Uses upsert: if template exists → update content, if not → create.
 *
 * Usage: npx tsx prisma/seed-email-templates.ts
 */

import { PrismaClient } from '@prisma/client';
import { DEFAULT_TEMPLATES } from '../src/utils/emailTemplates.js';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding email templates...\n');

  for (const template of DEFAULT_TEMPLATES) {
    const result = await prisma.emailTemplate.upsert({
      where: { slug: template.slug },
      update: { subject: template.subject, body: template.body, name: template.name },
      create: { ...template },
    });
    console.log(`  ${result.createdAt.getTime() === result.updatedAt.getTime() ? 'Created' : 'Updated'}: ${result.name} (${result.slug})`);
  }

  console.log(`\nDone! ${DEFAULT_TEMPLATES.length} email templates seeded.`);
}

main()
  .catch((e) => {
    console.error('Seed failed:', e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
