import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-in-production';

describe('JWT', () => {
    it('signs and verifies token', () => {
        const payload = { userId: '123', email: 'test@test.com', isAdmin: false };
        const token = jwt.sign(payload, JWT_SECRET, { expiresIn: '1h' });
        const decoded = jwt.verify(token, JWT_SECRET) as typeof payload;
        expect(decoded.userId).toBe('123');
        expect(decoded.email).toBe('test@test.com');
        expect(decoded.isAdmin).toBe(false);
    });

    it('throws on invalid token', () => {
        expect(() => jwt.verify('invalid', JWT_SECRET)).toThrow();
    });
});
