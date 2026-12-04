/**
 * Creates a staff account, or resets its password if the email already exists.
 *
 *   ADMIN_EMAIL=you@example.com ADMIN_PASSWORD='long password' ADMIN_NAME='Your Name' npm run admin:create
 *   (ADMIN_ROLE=staff for a limited account; default is admin)
 */
import { PrismaClient } from '@prisma/client';
import * as argon2 from 'argon2';

const prisma = new PrismaClient();

async function main() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD ?? '';
  const name = process.env.ADMIN_NAME?.trim() || 'Admin';
  const role = process.env.ADMIN_ROLE === 'staff' ? 'staff' : 'admin';
  if (!email || password.length < 12) {
    throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD (at least 12 characters).');
  }
  const passwordHash = await argon2.hash(password);
  const user = await prisma.adminUser.upsert({
    where: { email },
    create: { email, name, role, passwordHash },
    update: { name, role, passwordHash, disabled: false },
  });
  // A password reset signs out every existing session.
  await prisma.refreshToken.updateMany({ where: { userId: user.id, revokedAt: null }, data: { revokedAt: new Date() } });
  console.log(`Ready: ${user.email} (${user.role})`);
}

main()
  .catch((e) => {
    console.error(e.message);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
