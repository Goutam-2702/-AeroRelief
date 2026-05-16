import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient({
  datasources: {
    db: {
      url: "postgresql://iitp-acc:iitp-acc-password@192.168.213.243:5432/iitp_db"
    },
  },
});

async function main() {
    try {
        const experiences = await prisma.experience.findMany();
        console.log(experiences);
    } catch (e) {
        console.error(e.message);
    } finally {
        await prisma.$disconnect();
    }
}

main();
