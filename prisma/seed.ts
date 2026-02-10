import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    console.log('Seeding database...');

    // Create Admin
    const admin = await prisma.user.upsert({
        where: { email: 'admin@ecommerce.com' },
        update: {},
        create: {
            email: 'admin@ecommerce.com',
            isAdmin: true,
        },
    });
    console.log('Created Admin:', admin.email);

    // Create Users
    const user1 = await prisma.user.upsert({
        where: { email: 'user1@example.com' },
        update: {},
        create: {
            email: 'user1@example.com',
            isAdmin: false,
        },
    });

    const user2 = await prisma.user.upsert({
        where: { email: 'user2@example.com' },
        update: {},
        create: {
            email: 'user2@example.com',
            isAdmin: false,
        },
    });
    console.log('Created Users:', user1.email, user2.email);

    // Create Inventory
    const items = [
        { sku: 'PS5-DIGITAL', name: 'PlayStation 5 Digital', totalQuantity: 10 },
        { sku: 'RTX-4090', name: 'NVIDIA RTX 4090', totalQuantity: 5 },
        { sku: 'MACBOOK-PRO-M3', name: 'MacBook Pro M3 Max', totalQuantity: 20 },
        { sku: 'IPHONE-15-PRO', name: 'iPhone 15 Pro', totalQuantity: 50 },
        { sku: 'SWITCH-OLED', name: 'Nintendo Switch OLED', totalQuantity: 15 },
    ];

    for (const item of items) {
        // Generate random initial ratings (3.5 to 5.0)
        const randomRating = parseFloat((Math.random() * 1.5 + 3.5).toFixed(1));
        const randomCount = Math.floor(Math.random() * 50) + 5;

        await prisma.inventoryItem.upsert({
            where: { sku: item.sku },
            update: {
                // Ideally we don't overwrite rating if it exists, but for 'seed' we can enforce randomization 
                // or check if it's 0. Let's just update if it's 0.
                // Actually upsert update runs if found. Let's assume we want to backfill if missing.
                // Start simple: For this specific task, forced update ensures user sees the feature immediately.
                averageRating: randomRating,
                ratingCount: randomCount
            },
            create: {
                sku: item.sku,
                name: item.name,
                totalQuantity: item.totalQuantity,
                reservedQuantity: 0,
                averageRating: randomRating,
                ratingCount: randomCount
            },
        });
    }
    console.log(`Created ${items.length} inventory items.`);
}

main()
    .then(async () => {
        await prisma.$disconnect();
    })
    .catch(async (e) => {
        console.error(e);
        await prisma.$disconnect();
        process.exit(1);
    });
