import bcrypt from 'bcrypt';
import { UserRole } from '@jukebox/shared';
import prisma from '../../config/database.js';
import { AppError } from '../../utils/AppError.js';
import { getPaginationParams, buildPaginatedResponse } from '../../utils/pagination.js';

const SALT_ROUNDS = 12;

export class UsersService {
  async list(query: { page?: string; perPage?: string; role?: string; search?: string }) {
    const { page, perPage } = getPaginationParams(query);
    const skip = (page - 1) * perPage;

    const where: any = {};
    if (query.role) where.role = query.role;
    if (query.search) {
      where.OR = [
        { name: { contains: query.search, mode: 'insensitive' } },
        { email: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        skip,
        take: perPage,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true, email: true, phone: true, name: true,
          role: true, avatarUrl: true, isActive: true,
          createdAt: true, updatedAt: true,
          wallet: { select: { id: true, balance: true } },
        },
      }),
      prisma.user.count({ where }),
    ]);

    return buildPaginatedResponse(users, total, { page, perPage });
  }

  async get(id: string) {
    const user = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true, email: true, phone: true, name: true,
        role: true, avatarUrl: true, isActive: true,
        createdAt: true, updatedAt: true,
        wallet: { select: { id: true, balance: true } },
      },
    });
    if (!user) throw new AppError(404, 'User not found');
    return user;
  }

  async update(id: string, data: { role?: UserRole; isActive?: boolean; name?: string }) {
    const user = await prisma.user.update({
      where: { id },
      data,
      select: {
        id: true, email: true, phone: true, name: true,
        role: true, avatarUrl: true, isActive: true,
        createdAt: true, updatedAt: true,
      },
    });
    return user;
  }

  async deactivate(id: string) {
    await prisma.user.update({ where: { id }, data: { isActive: false } });
  }

  async createStaff(data: {
    email: string;
    password: string;
    name: string;
    phone?: string;
    role: UserRole;
  }) {
    if (data.role !== UserRole.EMPLOYEE && data.role !== UserRole.BAR_OWNER) {
      throw new AppError(400, 'Can only create EMPLOYEE or BAR_OWNER users');
    }

    const existing = await prisma.user.findUnique({ where: { email: data.email } });
    if (existing) throw new AppError(409, 'Email already registered');

    const passwordHash = await bcrypt.hash(data.password, SALT_ROUNDS);

    const user = await prisma.user.create({
      data: {
        email: data.email,
        passwordHash,
        name: data.name,
        phone: data.phone,
        role: data.role,
        wallet: { create: { balance: 0 } },
      },
      select: {
        id: true, email: true, phone: true, name: true,
        role: true, isActive: true, createdAt: true, updatedAt: true,
      },
    });

    return user;
  }
}

export const usersService = new UsersService();
