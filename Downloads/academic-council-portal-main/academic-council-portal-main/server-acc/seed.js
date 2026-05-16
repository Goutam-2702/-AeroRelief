import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding test data...");

  // Hash the password for the test user
  const hashedPassword = await bcrypt.hash('xyz', 10);

  // 1. Create User
  const user = await prisma.user.upsert({
    where: { email: 'test@example.com' },
    update: {
      password: hashedPassword, // Update existing user's password to hashed version
    },
    create: {
      email: 'test@example.com',
      displayName: 'Test User',
      password: hashedPassword,
      role: 'STUDENT',
    },
  });
  console.log("User created/updated:", user.displayName, "(ID:", user.id, ")");

  // 2. Create Published Experience
  const exp = await prisma.experience.create({
    data: {
      title: 'My Google Interview Experience',
      description: 'It was a great experience! They asked about algorithms, system design, and soft skills. I highly recommend practicing Leetcode.',
      experienceType: 'INTERNSHIP',
      status: 'PUBLISHED',
      uploadedById: user.id,
    },
  });
  console.log("Experience created:", exp.title, "(ID:", exp.id, ")");

  // 3. Create a Comment to show comment previews
  const comment = await prisma.comment.create({
    data: {
      content: 'Thanks for sharing! What was the hardest question?',
      postId: exp.id,
      userId: user.id,
    },
  });
  console.log("Comment created (ID:", comment.id, ")");

  console.log("Done! You can now check the browser.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
