import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class MessagesService {
  constructor(private readonly prisma: PrismaService) {}

  async listForRoom(roomId: string) {
    await this.ensureApprovedRoom(roomId);

    return this.prisma.message.findMany({
      where: { roomId, deletedAt: null },
      orderBy: { createdAt: 'asc' },
      include: {
        sender: { select: { id: true, username: true } },
      },
      take: 100,
    });
  }

  async create(roomId: string, senderId: string, content: string) {
    await this.ensureApprovedRoom(roomId);

    return this.prisma.message.create({
      data: { roomId, senderId, content },
      include: {
        sender: { select: { id: true, username: true } },
      },
    });
  }

  async softDelete(messageId: string, adminId: string) {
    const message = await this.prisma.message.findUnique({ where: { id: messageId } });
    if (!message) {
      throw new NotFoundException('Message not found.');
    }

    return this.prisma.message.update({
      where: { id: messageId },
      data: {
        deletedAt: new Date(),
        deletedById: adminId,
      },
    });
  }

  private async ensureApprovedRoom(roomId: string) {
    const room = await this.prisma.room.findUnique({
      where: { id: roomId },
      select: { status: true },
    });

    if (!room) {
      throw new NotFoundException('Room not found.');
    }

    if (room.status !== 'APPROVED') {
      throw new ForbiddenException('Room is not available.');
    }
  }
}
