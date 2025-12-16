import { Injectable, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationChannel, NotificationAudienceType, NotificationStatus, NotificationType } from '@prisma/client';

export interface CreateNotificationInput {
  userId?: string;
  providerId?: string;
  organizationId?: string;
  type: NotificationType;
  audience: NotificationAudienceType;
  channel?: NotificationChannel;
  title: string;
  body: string;
  data?: Record<string, any>;
}

@Injectable()
export class NotificationsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(input: CreateNotificationInput) {
    const { channel = NotificationChannel.IN_APP, ...rest } = input;
    return this.prisma.notification.create({
      data: {
        ...rest,
        channel,
        data: rest.data ?? undefined,
      },
    });
  }

  async listForUser(userId: string, take = 50, skip = 0) {
    return this.prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take,
      skip,
    });
  }

  async markAsRead(id: string, userId: string) {
    const notification = await this.prisma.notification.findUnique({ where: { id } });
    if (!notification || notification.userId !== userId) {
      throw new ForbiddenException('Not allowed to update this notification');
    }

    return this.prisma.notification.update({
      where: { id },
      data: { status: NotificationStatus.READ, readAt: new Date() },
    });
  }
}
