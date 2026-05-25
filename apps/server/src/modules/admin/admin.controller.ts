import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { AuthUser, CurrentUser } from '../../common/current-user.decorator';
import { Roles } from '../../common/roles.decorator';
import { RolesGuard } from '../../common/roles.guard';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CreateRoomDto } from '../rooms/dto/create-room.dto';
import { RoomsService } from '../rooms/rooms.service';
import { AdminService } from './admin.service';

@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
@Controller('admin')
export class AdminController {
  constructor(
    private readonly adminService: AdminService,
    private readonly roomsService: RoomsService,
  ) {}

  @Get('users')
  users() {
    return this.adminService.listUsers();
  }

  @Patch('users/:userId/ban')
  banUser(@Param('userId') userId: string, @CurrentUser() admin: AuthUser) {
    return this.adminService.banUser(userId, admin.id);
  }

  @Get('rooms')
  rooms() {
    return this.adminService.listRooms();
  }

  @Post('rooms')
  createRoom(@Body() dto: CreateRoomDto, @CurrentUser() admin: AuthUser) {
    return this.roomsService.createAdminRoom(dto, admin.id);
  }

  @Patch('rooms/:roomId/approve')
  approveRoom(@Param('roomId') roomId: string, @CurrentUser() admin: AuthUser) {
    return this.adminService.approveRoom(roomId, admin.id);
  }

  @Patch('rooms/:roomId/reject')
  rejectRoom(@Param('roomId') roomId: string, @CurrentUser() admin: AuthUser) {
    return this.adminService.rejectRoom(roomId, admin.id);
  }

  @Delete('rooms/:roomId')
  deleteRoom(@Param('roomId') roomId: string, @CurrentUser() admin: AuthUser) {
    return this.adminService.deleteRoom(roomId, admin.id);
  }

  @Delete('messages/:messageId')
  deleteMessage(@Param('messageId') messageId: string, @CurrentUser() admin: AuthUser) {
    return this.adminService.deleteMessage(messageId, admin.id);
  }

  @Get('audit-logs')
  auditLogs() {
    return this.adminService.auditLogs();
  }
}
