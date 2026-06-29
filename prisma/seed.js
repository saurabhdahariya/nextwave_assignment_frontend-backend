const bcrypt = require('bcrypt');
const { PrismaClient, Role, Priority, TaskStatus } = require('@prisma/client');

const prisma = new PrismaClient();

async function main() {
  const existingOrg = await prisma.organization.findFirst({ where: { slug: 'demo-org' } });
  if (existingOrg) return;

  const passwordHash = await bcrypt.hash('Password123!', 10);

  const organization = await prisma.organization.create({ data: { name: 'Demo Org', slug: 'demo-org' } });

  const [admin, manager, member] = await Promise.all([
    prisma.user.create({ data: { organizationId: organization.id, name: 'Admin User', email: 'admin@example.com', passwordHash, role: Role.ADMIN } }),
    prisma.user.create({ data: { organizationId: organization.id, name: 'Manager User', email: 'manager@example.com', passwordHash, role: Role.MANAGER } }),
    prisma.user.create({ data: { organizationId: organization.id, name: 'Member User', email: 'member@example.com', passwordHash, role: Role.MEMBER } }),
  ]);

  const project = await prisma.project.create({
    data: {
      organizationId: organization.id,
      name: 'Launch API',
      description: 'Seeded project for evaluation',
      createdById: admin.id,
    },
  });

  await prisma.task.create({
    data: {
      organizationId: organization.id,
      projectId: project.id,
      title: 'Seeded Task',
      description: 'Validate assignment setup quickly',
      priority: Priority.HIGH,
      status: TaskStatus.TODO,
      assigneeId: member.id,
      createdById: manager.id,
      updatedById: manager.id,
      dueDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
      statusHistory: {
        create: {
          fromStatus: null,
          toStatus: TaskStatus.TODO,
          changedById: manager.id,
        },
      },
    },
  });
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });