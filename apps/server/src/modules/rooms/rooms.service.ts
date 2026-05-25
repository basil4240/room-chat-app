import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateRoomDto } from './dto/create-room.dto';

@Injectable()
export class RoomsService {
  constructor(private readonly prisma: PrismaService) {}

  listApproved() {
    return this.prisma.room.findMany({
      where: { status: 'APPROVED' },
      orderBy: { createdAt: 'desc' },
      include: {
        createdBy: { select: { id: true, username: true } },
        _count: { select: { messages: true, members: true } },
      },
    });
  }

  async getApproved(roomId: string) {
    const room = await this.prisma.room.findFirst({
      where: { id: roomId, status: 'APPROVED' },
      include: { createdBy: { select: { id: true, username: true } } },
    });

    if (!room) {
      throw new NotFoundException('Room not found.');
    }

    return room;
  }

  async createUserRoom(dto: CreateRoomDto, userId: string) {
    return this.prisma.room.create({
      data: {
        name: dto.name,
        slug: await this.uniqueSlug(dto.name),
        description: dto.description ?? '',
        status: 'PENDING',
        createdById: userId,
        members: {
          create: {
            userId,
            role: 'OWNER',
          },
        },
      },
    });
  }

  async createAdminRoom(dto: CreateRoomDto, adminId: string) {
    const now = new Date();

    return this.prisma.room.create({
      data: {
        name: dto.name,
        slug: await this.uniqueSlug(dto.name),
        description: dto.description ?? '',
        status: 'APPROVED',
        createdById: adminId,
        approvedById: adminId,
        approvedAt: now,
        members: {
          create: {
            userId: adminId,
            role: 'OWNER',
          },
        },
      },
    });
  }

  private async uniqueSlug(name: string) {
    const base = name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 48);
    const normalized = base || 'room';
    let slug = normalized;
    let suffix = 1;

    while (await this.prisma.room.findUnique({ where: { slug } })) {
      suffix += 1;
      slug = `${normalized}-${suffix}`;
    }

    return slug;
  }
}
