const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const prisma = new PrismaClient();

async function main() {
  const hash = await bcrypt.hash('Admin1234', 12);
  const user = await prisma.user.upsert({
    where: { email: 'admin@shoptest.com' },
    update: { passwordHash: hash, role: 'ADMIN', isActive: true },
    create: {
      email: 'admin@shoptest.com',
      name: '系統管理員',
      passwordHash: hash,
      role: 'ADMIN',
      isActive: true
    }
  });
  console.log('Admin 帳號已建立:', user.email, '| role:', user.role);
  await prisma.$disconnect();
}

main().catch(e => {
  console.error(e);
  process.exit(1);
});
