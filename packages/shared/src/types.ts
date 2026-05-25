export const userRoles = ['USER', 'ADMIN'] as const;
export const userStatuses = ['ACTIVE', 'BANNED'] as const;
export const roomStatuses = ['PENDING', 'APPROVED', 'REJECTED'] as const;

export type UserRole = (typeof userRoles)[number];
export type UserStatus = (typeof userStatuses)[number];
export type RoomStatus = (typeof roomStatuses)[number];
