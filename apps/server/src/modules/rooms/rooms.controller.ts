import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { AuthUser, CurrentUser } from '../../common/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CreateRoomDto } from './dto/create-room.dto';
import { RoomsService } from './rooms.service';

@UseGuards(JwtAuthGuard)
@Controller('rooms')
export class RoomsController {
  constructor(private readonly roomsService: RoomsService) {}

  @Get()
  listApproved() {
    return this.roomsService.listApproved();
  }

  @Post()
  create(@Body() dto: CreateRoomDto, @CurrentUser() user: AuthUser) {
    return this.roomsService.createUserRoom(dto, user.id);
  }

  @Get(':roomId')
  detail(@Param('roomId') roomId: string) {
    return this.roomsService.getApproved(roomId);
  }
}
