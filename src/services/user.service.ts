import { UserRepository } from '../repositories/user.repository';
import { WishlistRepository } from '../repositories/wishlist.repository';
import { AuditLogRepository } from '../repositories/auditLog.repository';
import { ReservationRepository } from '../repositories/reservation.repository';

export class UserService {
    private userRepo: UserRepository;
    private wishlistRepo: WishlistRepository;
    private auditRepo: AuditLogRepository;
    private reservationRepo: ReservationRepository;

    constructor() {
        this.userRepo = new UserRepository();
        this.wishlistRepo = new WishlistRepository();
        this.auditRepo = new AuditLogRepository();
        this.reservationRepo = new ReservationRepository();
    }

    async login(email: string) {
        return this.userRepo.findByEmail(email);
    }

    async getUser(id: string) {
        return this.userRepo.findById(id);
    }

    async getWishlist(userId: string) {
        return this.wishlistRepo.findByUser(userId);
    }

    async toggleWishlist(userId: string, inventoryId: string) {
        const existing = await this.wishlistRepo.findUnique(userId, inventoryId);
        if (existing) {
            await this.wishlistRepo.delete(existing.id);
            return { status: 'removed' };
        } else {
            await this.wishlistRepo.create(userId, inventoryId);
            return { status: 'added' };
        }
    }

    async getUserLogs(userId: string) {
        return this.auditRepo.findByActor(userId);
    }

    async getUserReservations(userId: string) {
        return this.reservationRepo.findByUser(userId);
    }
}
