const fetch = require('node-fetch');

const BASE_URL = 'http://localhost:3000/api';
let token = '';
let userId = '';

async function login() {
    const res = await fetch(`${BASE_URL}/users/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'user1@example.com' })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Login failed');
    token = data.token;
    userId = data.user.id;
    console.log('Logged in as user1');
}

async function getInventory() {
    const res = await fetch(`${BASE_URL}/inventory`, {
        headers: { 'Authorization': `Bearer ${token}` }
    });
    const data = await res.json();
    return data[0]; // Just take the first item
}

async function reserve(inventoryId, quantity) {
    const res = await fetch(`${BASE_URL}/reservations/hold`, {
        method: 'POST',
        headers: { 
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}` 
        },
        body: JSON.stringify({ inventoryId, quantity })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Reservation failed');
    return data;
}

async function getReservation(id) {
    const res = await fetch(`${BASE_URL}/users/${userId}/reservations`, {
        headers: { 'Authorization': `Bearer ${token}` }
    });
    const data = await res.json();
    return data.find(r => r.id === id);
}

async function run() {
    try {
        await login();
        const item = await getInventory();
        if (!item) {
            console.log('No inventory found');
            return;
        }
        
        const initialAvailable = item.totalQuantity - item.reservedQuantity;
        console.log(`Testing with item: ${item.name} (Available: ${initialAvailable})`);
        
        if (initialAvailable < 1) {
            console.log('Item out of stock, skipping test');
            return;
        }

        console.log('Placing reservation...');
        const reservation = await reserve(item.id, 1);
        console.log(`Reservation placed: ${reservation.id}, Status: ${reservation.status}`);
        
        if (reservation.status !== 'PENDING') {
            console.error('Test Failed: Reservation should be PENDING immediately after hold');
            process.exit(1);
        }

        console.log('Waiting 12 seconds for cron job to process...');
        await new Promise(r => setTimeout(r, 12000));

        const updatedReservation = await getReservation(reservation.id);
        console.log(`Reservation status after wait: ${updatedReservation.status}`);

        if (updatedReservation.status === 'PENDING') {
             console.error('Test Failed: Reservation is still PENDING. Cron job might not be working or success logic failed.');
             process.exit(1);
        }

        console.log(`Test Passed: Reservation processed automatically to ${updatedReservation.status}.`);
    } catch (e) {
        console.error('Test Error:', e);
        process.exit(1);
    }
}

run();
