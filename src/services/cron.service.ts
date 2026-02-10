import cron from 'node-cron';
import { ReservationService } from './reservation.service';
import { CRON_SCHEDULES, TIME_CONSTANTS } from '../utils/constants';

const reservationService = new ReservationService();

export const startCronJobs = () => {
    // Run every 5 seconds
    cron.schedule(CRON_SCHEDULES.EVERY_5_SECONDS, async () => {
        // console.log('Running stale reservation cleanup...'); // Verbose logging off

        // 5 seconds ago
        const expirationThreshold = new Date(Date.now() - TIME_CONSTANTS.FIVE_SECONDS_MS);

        try {
            // Find stale reservations
            const staleReservations = await reservationService.findStaleReservations(expirationThreshold);

            if (staleReservations.length === 0) return;

            console.log(`Found ${staleReservations.length} stale reservations. Recovering...`);

            for (const reservation of staleReservations) {
                try {
                    await reservationService.expireReservation(reservation.id, reservation.inventoryId, reservation.quantity);
                    console.log(`Recovered reservation ${reservation.id}`);
                } catch (innerError) {
                    console.error(`Failed to recover reservation ${reservation.id}`, innerError);
                }
            }
        } catch (error) {
            console.error('Cron job error:', error);
        }
    });
};
