import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AnalyticsService {
  constructor(private prisma: PrismaService) {}

  async getProviderAnalytics(providerId: string, userId: string, days: number = 30) {
    // Verify provider exists and belongs to user
    const provider = await this.prisma.provider.findUnique({
      where: { id: providerId },
    });

    if (!provider) {
      throw new NotFoundException('Provider not found');
    }

    if (provider.userId !== userId) {
      throw new ForbiddenException(
        'You do not have permission to view this provider\'s analytics',
      );
    }

    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);
    startDate.setHours(0, 0, 0, 0);

    const analytics = await this.prisma.providerAnalytics.findMany({
      where: {
        providerId,
        date: {
          gte: startDate,
        },
      },
      orderBy: {
        date: 'asc',
      },
    });

    // Calculate totals
    const totals = await this.prisma.providerAnalytics.aggregate({
      where: {
        providerId,
        date: {
          gte: startDate,
        },
      },
      _sum: {
        views: true,
        clicks: true,
      },
    });

    return {
      providerId,
      period: {
        days,
        startDate,
        endDate: new Date(),
      },
      totals: {
        views: totals._sum.views || 0,
        clicks: totals._sum.clicks || 0,
      },
      daily: analytics.map((a) => ({
        date: a.date,
        views: a.views,
        clicks: a.clicks,
      })),
    };
  }

  async getProviderSummary(providerId: string, userId: string) {
    // Verify provider exists and belongs to user
    const provider = await this.prisma.provider.findUnique({
      where: { id: providerId },
      include: {
        _count: {
          select: {
            services: true,
            reviews: true,
            media: true,
          },
        },
      },
    });

    if (!provider) {
      throw new NotFoundException('Provider not found');
    }

    if (provider.userId !== userId) {
      throw new ForbiddenException(
        'You do not have permission to view this provider\'s summary',
      );
    }

    // Get total views and clicks (all time)
    const allTimeAnalytics = await this.prisma.providerAnalytics.aggregate({
      where: { providerId },
      _sum: {
        views: true,
        clicks: true,
      },
    });

    // Get this month's analytics
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);

    const monthlyAnalytics = await this.prisma.providerAnalytics.aggregate({
      where: {
        providerId,
        date: {
          gte: startOfMonth,
        },
      },
      _sum: {
        views: true,
        clicks: true,
      },
    });

    return {
      providerId,
      subscriptionPlan: provider.subscriptionPlan,
      isFeatured: provider.isFeatured,
      isVerified: provider.isVerified,
      rating: {
        average: provider.ratingAverage,
        count: provider.ratingCount,
      },
      counts: {
        services: provider._count.services,
        reviews: provider._count.reviews,
        media: provider._count.media,
      },
      analytics: {
        allTime: {
          views: allTimeAnalytics._sum.views || 0,
          clicks: allTimeAnalytics._sum.clicks || 0,
        },
        thisMonth: {
          views: monthlyAnalytics._sum.views || 0,
          clicks: monthlyAnalytics._sum.clicks || 0,
        },
      },
    };
  }
}
