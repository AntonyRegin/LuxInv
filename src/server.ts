import express from 'express';
import path from 'path';
import dotenv from 'dotenv';
import rateLimit from 'express-rate-limit';
import { prisma } from './lib/prisma';
import inventoryRoutes from './routes/inventory.routes';
import reservationRoutes from './routes/reservation.routes';
import userRoutes from './routes/user.routes';
import adminRoutes from './routes/admin.routes';
import { startCronJobs } from './services/cron.service';
import { errorHandler } from './middleware/errorHandler';
import { SERVER_PORT } from './utils/constants';

dotenv.config();

const app = express();
const port = process.env.PORT || SERVER_PORT;

const limiter = rateLimit({
    windowMs: 1 * 60 * 1000,
    max: 100,
    message: { error: 'Too many requests', code: 'RATE_LIMIT_EXCEEDED' }
});
app.use('/api', limiter);

app.use(express.json());

app.get('/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date() });
});

app.use(express.static(path.join(__dirname, '../public')));

app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
    next();
});

app.use('/api/inventory', inventoryRoutes);
app.use('/api/reservations', reservationRoutes);
app.use('/api/users', userRoutes);
app.use('/api/admin', adminRoutes);

app.use(errorHandler);

startCronJobs();

app.listen(port, () => {
    console.log(`Server is running on port ${port}`);
});

process.on('SIGINT', async () => {
    await prisma.$disconnect();
    process.exit();
});
