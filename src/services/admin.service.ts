import { AuditLogRepository } from '../repositories/auditLog.repository';
import { UserRepository } from '../repositories/user.repository';

export class AdminService {
    private auditRepo: AuditLogRepository;
    private userRepo: UserRepository;

    constructor() {
        this.auditRepo = new AuditLogRepository();
        this.userRepo = new UserRepository();
    }

    async getHistory(adminId: string) {
        const admin = await this.userRepo.findById(adminId);
        if (!admin || !admin.isAdmin) {
            throw new Error('Unauthorized: Not an admin');
        }

        return this.auditRepo.findByActor(adminId);
    }
}
