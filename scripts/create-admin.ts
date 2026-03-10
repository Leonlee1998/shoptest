import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const email = "admin@test.com";
  const password = "Admin1234!";
  const name = "Admin";

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    // Update role to ADMIN if exists
    await prisma.user.update({
      where: { email },
      data: { role: "ADMIN", isActive: true }
    });
    console.log(`✅ 已將 ${email} 更新為 ADMIN 角色`);
    return;
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const user = await prisma.user.create({
    data: {
      email,
      name,
      role: "ADMIN",
      passwordHash,
      emailVerified: new Date(),
      isActive: true
    }
  });

  console.log(`✅ Admin 帳號建立成功：`);
  console.log(`   Email   : ${user.email}`);
  console.log(`   Password: ${password}`);
  console.log(`   Role    : ${user.role}`);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
