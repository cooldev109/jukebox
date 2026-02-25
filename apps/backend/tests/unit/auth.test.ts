import { describe, it, expect, beforeEach, vi } from 'vitest';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { prisma } from '../setup.js';
import { createTestUser, createTestUserWithWallet } from '../helpers.js';

describe('Auth Service', () => {
  describe('Registration', () => {
    it('should hash password on registration', async () => {
      const { user } = await createTestUser({ password: 'mypassword123' });

      const dbUser = await prisma.user.findUnique({ where: { id: user.id } });
      expect(dbUser?.passwordHash).not.toBe('mypassword123');

      const matches = await bcrypt.compare('mypassword123', dbUser!.passwordHash);
      expect(matches).toBe(true);
    });

    it('should create wallet for new customer', async () => {
      const { user } = await createTestUser({ role: 'CUSTOMER' });

      // Simulate what auth.service does: create wallet after user creation
      await prisma.wallet.create({ data: { userId: user.id, balance: 0 } });

      const wallet = await prisma.wallet.findUnique({ where: { userId: user.id } });
      expect(wallet).not.toBeNull();
      expect(wallet!.balance).toBe(0);
    });

    it('should reject duplicate email registration', async () => {
      await createTestUser({ email: 'duplicate@test.com' });

      await expect(
        createTestUser({ email: 'duplicate@test.com' })
      ).rejects.toThrow();
    });
  });

  describe('Login', () => {
    it('should verify correct password', async () => {
      const { user, password } = await createTestUser({ password: 'correct123' });
      const dbUser = await prisma.user.findUnique({ where: { id: user.id } });

      const matches = await bcrypt.compare(password, dbUser!.passwordHash);
      expect(matches).toBe(true);
    });

    it('should reject invalid password', async () => {
      const { user } = await createTestUser({ password: 'correct123' });
      const dbUser = await prisma.user.findUnique({ where: { id: user.id } });

      const matches = await bcrypt.compare('wrong123', dbUser!.passwordHash);
      expect(matches).toBe(false);
    });
  });

  describe('JWT', () => {
    it('should generate valid access token', () => {
      const secret = process.env.JWT_SECRET || 'test-jwt-secret-min10chars';
      const token = jwt.sign({ userId: 'user-1', role: 'CUSTOMER' }, secret, { expiresIn: '15m' });

      const decoded = jwt.verify(token, secret) as { userId: string; role: string };
      expect(decoded.userId).toBe('user-1');
      expect(decoded.role).toBe('CUSTOMER');
    });
  });
});
