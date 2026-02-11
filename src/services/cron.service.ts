import cron from 'node-cron';
import { ReservationService } from './reservation.service';
import { CRON_SCHEDULES, TIME_CONSTANTS } from '../utils/constants';

const reservationService = new ReservationService();

export const startCronJobs = () => {
    // Run every 5 seconds
    cron.schedule(CRON_SCHEDULES.EVERY_5_SECONDS, async () => {
        // Process pending reservations
        // console.log('Running pending reservation processing...');

        // Process reservations immediately (or give them a small buffer, e.g. 1 second)
        // Using +10s buffer to safely include all recent pending reservations
        const processingThreshold = new Date(Date.now() + 10000); 

        try {
            // Find pending reservations (reusing findStaleReservations as it finds pending < date)
            const pendingReservations = await reservationService.findStaleReservations(processingThreshold);

            // console.log(`[Cron] Checking pending... Found: ${pendingReservations.length}`);

            if (pendingReservations.length === 0) return;

            console.log(`[Cron] Found ${pendingReservations.length} pending reservations. Processing...`);

            for (const reservation of pendingReservations) {
                try {
                    // Attempt to complete the reservation (simulate payment)
                    const result = await reservationService.completeReservation(reservation.id);
                    console.log(`Processed reservation ${reservation.id}: ${result.status}`);
                } catch (innerError) {
                    console.error(`Failed to process reservation ${reservation.id}`, innerError);
                }
            }
        } catch (error) {
            console.error('Cron job error:', error);
        }
    });
};
