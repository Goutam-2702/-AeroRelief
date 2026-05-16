import prisma from './config/db.js';

async function main() {
    const experiences = await prisma.experience.findMany({
        skip: 0,
        take: 10,
        where: { status: 'PUBLISHED' },
        orderBy: {
            updatedAt: 'desc'
        },
        include: {
            uploadedBy: {
                select: { id: true, displayName: true }
            },
            _count: {
                select: { likes: true, comments: true },
            }
        }
    });
    console.log(JSON.stringify(experiences, null, 2));
    await prisma.$disconnect();
}

main().catch(console.error);
