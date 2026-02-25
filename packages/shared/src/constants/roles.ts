import { UserRole } from '../types/user.js';

export const ADMIN_ROLES = [UserRole.ADMIN] as const;
export const STAFF_ROLES = [UserRole.ADMIN, UserRole.EMPLOYEE] as const;
export const MANAGEMENT_ROLES = [UserRole.ADMIN, UserRole.EMPLOYEE, UserRole.BAR_OWNER] as const;
export const ALL_ROLES = Object.values(UserRole);
