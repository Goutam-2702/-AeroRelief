import prisma from './config/db.js';
import bcrypt from 'bcryptjs';

async function fixPassword() {
    const email = 'test@example.com';
    const plainPassword = 'xyz';
    const hashedPassword = await bcrypt.hash(plainPassword, 10);

    try {
        const updatedUser = await prisma.user.update({
            where: { email: email },
            data: { password: hashedPassword }
        });
        console.log('Password updated successfully for:', updatedUser.email);
    } catch (error) {
        console.error('Error updating password:', error);
    } finally {
        await prisma.$disconnect();
    }
}

fixPassword();
