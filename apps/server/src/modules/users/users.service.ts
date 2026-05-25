import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  myRooms(userId: string) {
    return this.prisma.room.findMany({
      where: { createdById: userId },
      orderBy: { createdAt: 'desc' },
    });
  }
}
