import { PrismaClient, UserRole } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash('Admin@123', 12);

  const admin = await prisma.user.upsert({
    where: { username: 'admin' },
    update: {},
    create: {
      username: 'admin',
      passwordHash,
      fullName: 'Quản trị viên',
      email: 'admin@glaw.local',
      role: UserRole.admin,
      department: 'IT',
      position: 'Admin',
    },
  });

  await prisma.employee.upsert({
    where: { employeeCode: 'EMP-001' },
    update: {},
    create: {
      userId: admin.id,
      employeeCode: 'EMP-001',
      fullName: admin.fullName,
      department: 'IT',
      position: 'Admin',
      createdById: admin.id,
    },
  });

  const sources = ['Website', 'Giới thiệu', 'Sự kiện', 'Khác'];
  for (const name of sources) {
    await prisma.source.upsert({
      where: { name },
      update: {},
      create: { name },
    });
  }

  console.log('Seed completed. Login: admin / Admin@123');
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
