import { Controller, Get, Post, Query, Param, UseGuards } from '@nestjs/common';
import { NotificationsService } from './notifications.service';
import { ClerkAuthGuard } from '../clerk/clerk-auth.guard';
import { ClerkUser } from '../clerk/decorators/clerk-user.decorator';

interface AuthedUser {
  id: string;
}

@Controller('notifications')
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Get()
  @UseGuards(ClerkAuthGuard)
  async list(
    @ClerkUser() user: AuthedUser,
    @Query('take') take?: string,
    @Query('skip') skip?: string,
  ) {
    const t = take ? parseInt(take, 10) : 50;
    const s = skip ? parseInt(skip, 10) : 0;
    return this.notificationsService.listForUser(user.id, t, s);
  }

  @Post(':id/read')
  @UseGuards(ClerkAuthGuard)
  async markAsRead(@ClerkUser() user: AuthedUser, @Param('id') id: string) {
    return this.notificationsService.markAsRead(id, user.id);
  }
}
