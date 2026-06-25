import { PrismaClient, UserRole, OrgPlan, RuleType, RuleSeverity, RuleAction } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding SentinelAI...\n');

  const org = await prisma.organization.upsert({
    where: { domain: 'acme-corp.dev' },
    update: {},
    create: { name: 'Acme Corp (Demo)', domain: 'acme-corp.dev', plan: OrgPlan.pro },
  });

  const [admin, manager, lead, dev1, dev2] = await Promise.all([
    prisma.user.upsert({
      where: { email: 'admin@acme-corp.dev' },
      update: {},
      create: { orgId: org.id, email: 'admin@acme-corp.dev', name: 'Alice Admin', role: UserRole.org_admin, firebaseUid: 'seed-admin-001' },
    }),
    prisma.user.upsert({
      where: { email: 'manager@acme-corp.dev' },
      update: {},
      create: { orgId: org.id, email: 'manager@acme-corp.dev', name: 'Bob Manager', role: UserRole.manager, firebaseUid: 'seed-manager-001' },
    }),
    prisma.user.upsert({
      where: { email: 'lead@acme-corp.dev' },
      update: {},
      create: { orgId: org.id, email: 'lead@acme-corp.dev', name: 'Carol Lead', role: UserRole.team_lead, firebaseUid: 'seed-lead-001' },
    }),
    prisma.user.upsert({
      where: { email: 'dev1@acme-corp.dev' },
      update: {},
      create: { orgId: org.id, email: 'dev1@acme-corp.dev', name: 'Dave Developer', role: UserRole.employee, firebaseUid: 'seed-dev-001' },
    }),
    prisma.user.upsert({
      where: { email: 'dev2@acme-corp.dev' },
      update: {},
      create: { orgId: org.id, email: 'dev2@acme-corp.dev', name: 'Eve Engineer', role: UserRole.employee, firebaseUid: 'seed-dev-002' },
    }),
  ]);
  console.log(`✅ Org + 5 users created`);

  const project = await prisma.project.upsert({
    where: { id: '00000000-0000-0000-0000-000000000001' },
    update: {},
    create: {
      id: '00000000-0000-0000-0000-000000000001',
      orgId: org.id,
      name: 'Payments API',
      description: 'Core payment processing service',
      tokenBudgetDaily: 100000,
      tokenBudgetMonthly: 2000000,
      createdBy: manager.id,
    },
  });

  await prisma.projectMember.createMany({
    skipDuplicates: true,
    data: [
      { projectId: project.id, userId: manager.id, role: UserRole.manager },
      { projectId: project.id, userId: lead.id, role: UserRole.team_lead },
      { projectId: project.id, userId: dev1.id, role: UserRole.employee },
      { projectId: project.id, userId: dev2.id, role: UserRole.employee },
    ],
  });
  console.log(`✅ Project + members created`);

  const policy = await prisma.securityPolicy.create({
    data: {
      projectId: project.id,
      name: 'Default Security Policy v1',
      version: 1,
      createdBy: lead.id,
      rules: {
        create: [
          { ruleType: RuleType.builtin, category: 'credentials', name: 'API Keys & Tokens', pattern: '(?i)(api[_-]?key|token|secret)[\\s]*[=:][\\s]*[\\w-]{16,}', severity: RuleSeverity.critical, action: RuleAction.block },
          { ruleType: RuleType.builtin, category: 'credentials', name: 'AWS Credentials', pattern: '(AKIA|AIPA)[A-Z0-9]{16}', severity: RuleSeverity.critical, action: RuleAction.block },
          { ruleType: RuleType.builtin, category: 'pii', name: 'Email Addresses', pattern: '[\\w.%+-]+@[\\w.-]+\\.[a-zA-Z]{2,}', severity: RuleSeverity.medium, action: RuleAction.warn },
          { ruleType: RuleType.builtin, category: 'financial', name: 'Credit Card Numbers', pattern: '\\b(?:4[0-9]{12}(?:[0-9]{3})?|5[1-5][0-9]{14})\\b', severity: RuleSeverity.critical, action: RuleAction.block },
          { ruleType: RuleType.builtin, category: 'credentials', name: 'Private Keys', pattern: '-----BEGIN (RSA |EC )?PRIVATE KEY-----', severity: RuleSeverity.critical, action: RuleAction.block },
        ],
      },
    },
  });
  console.log(`✅ Policy with 5 rules created`);

  console.log('\n🎉 Seed complete. Test accounts: admin/manager/lead/dev1/dev2@acme-corp.dev\n');
}

main()
  .catch((e) => { console.error('❌ Seed failed:', e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });
