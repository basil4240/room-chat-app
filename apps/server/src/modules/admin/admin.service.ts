import { Injectable, NotFoundException } from '@nestjs/common';
import { MessagesService } from '../messages/messages.service';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly messages: MessagesService,
  ) {}

  listUsers() {
    return this.prisma.user.findMany({
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        email: true,
        username: true,
        role: true,
        status: true,
        createdAt: true,
      },
    });
  }

  async banUser(userId: string, adminId: string) {
    const user = await this.prisma.user.update({
      where: { id: userId },
      data: { status: 'BANNED' },
      select: { id: true, email: true, username: true, role: true, status: true },
    });

    await this.audit(adminId, 'USER_BANNED', 'User', userId);
    return user;
  }

  listRooms() {
    return this.prisma.room.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        createdBy: { select: { id: true, username: true } },
        approvedBy: { select: { id: true, username: true } },
        _count: { select: { messages: true, members: true } },
      },
    });
  }

  async approveRoom(roomId: string, adminId: string) {
    const room = await this.prisma.room.update({
      where: { id: roomId },
      data: {
        status: 'APPROVED',
        approvedById: adminId,
        approvedAt: new Date(),
        rejectedAt: null,
      },
    });

    await this.audit(adminId, 'ROOM_APPROVED', 'Room', roomId);
    return room;
  }

  async rejectRoom(roomId: string, adminId: string) {
    const room = await this.prisma.room.update({
      where: { id: roomId },
      data: {
        status: 'REJECTED',
        approvedById: null,
        approvedAt: null,
        rejectedAt: new Date(),
      },
    });

    await this.audit(adminId, 'ROOM_REJECTED', 'Room', roomId);
    return room;
  }

  async deleteRoom(roomId: string, adminId: string) {
    const room = await this.prisma.room.findUnique({ where: { id: roomId } });
    if (!room) {
      throw new NotFoundException('Room not found.');
    }

    await this.prisma.room.delete({ where: { id: roomId } });
    await this.audit(adminId, 'ROOM_DELETED', 'Room', roomId);
    return { ok: true };
  }

  async deleteMessage(messageId: string, adminId: string) {
    const message = await this.messages.softDelete(messageId, adminId);
    await this.audit(adminId, 'MESSAGE_DELETED', 'Message', messageId);
    return message;
  }

  auditLogs() {
    return this.prisma.auditLog.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        actor: { select: { id: true, username: true, email: true } },
      },
      take: 100,
    });
  }

  private audit(actorId: string, action: string, targetType: string, targetId: string) {
    return this.prisma.auditLog.create({
      data: { actorId, action, targetType, targetId },
    });
  }
}
