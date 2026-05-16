import prisma from './config/db.js';

async function main() {
    const experiences = await prisma.experience.findMany();
    console.log(experiences);
    await prisma.$disconnect();
}

main().catch(console.error);
