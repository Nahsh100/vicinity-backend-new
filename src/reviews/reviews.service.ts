import {
  Injectable,
  NotFoundException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateReviewDto } from './dto/create-review.dto';
import { UpdateReviewDto } from './dto/update-review.dto';
import { NotificationsService } from '../notifications/notifications.service';
import { NotificationAudienceType, NotificationType } from '@prisma/client';

@Injectable()
export class ReviewsService {
  constructor(
    private prisma: PrismaService,
    private notificationsService: NotificationsService,
  ) {}

  async create(userId: string, createReviewDto: CreateReviewDto) {
    // Verify provider exists
    const provider = await this.prisma.provider.findUnique({
      where: { id: createReviewDto.providerId },
    });

    if (!provider) {
      throw new NotFoundException('Provider not found');
    }

    // Prevent providers from reviewing themselves
    if (provider.userId === userId) {
      throw new ForbiddenException(
        'Providers cannot leave reviews for their own profile',
      );
    }

    // Check if user already reviewed this provider
    const existingReview = await this.prisma.review.findUnique({
      where: {
        providerId_userId: {
          providerId: createReviewDto.providerId,
          userId,
        },
      },
    });

    if (existingReview) {
      throw new ConflictException(
        'You have already reviewed this provider. Use update instead.',
      );
    }

    // Create review in a transaction and update provider rating
    const review = await this.prisma.$transaction(async (tx) => {
      // Create the review
      const newReview = await tx.review.create({
        data: {
          ...createReviewDto,
          userId,
        },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
      });

      // Recalculate provider rating
      const stats = await tx.review.aggregate({
        where: { providerId: createReviewDto.providerId },
        _avg: { rating: true },
        _count: { rating: true },
      });

      // Update provider rating
      await tx.provider.update({
        where: { id: createReviewDto.providerId },
        data: {
          ratingAverage: stats._avg.rating || 0,
          ratingCount: stats._count.rating || 0,
        },
      });

      return newReview;
    });

    // Notify provider (their underlying user) about the new review
    if (provider.userId) {
      try {
        await this.notificationsService.create({
          userId: provider.userId,
          providerId: provider.id,
          type: NotificationType.NEW_REVIEW,
          audience: NotificationAudienceType.PROVIDER,
          title: 'You received a new review',
          body: `You received a ${createReviewDto.rating}-star review.`,
          data: {
            providerId: provider.id,
            rating: createReviewDto.rating,
          },
        });
      } catch (e) {
        // Non-critical: log and continue without failing review creation
        console.error('Failed to create review notification', e);
      }
    }

    return review;
  }

  async findAll(providerId?: string, userId?: string) {
    const where: any = {};

    if (providerId) {
      where.providerId = providerId;
    }

    if (userId) {
      where.userId = userId;
    }

    return this.prisma.review.findMany({
      where,
      include: {
        user: {
          select: {
            id: true,
            name: true,
          },
        },
        provider: {
          select: {
            id: true,
            name: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  async findOne(id: string) {
    const review = await this.prisma.review.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            id: true,
            name: true,
          },
        },
        provider: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    if (!review) {
      throw new NotFoundException(`Review with ID ${id} not found`);
    }

    return review;
  }

  async update(id: string, userId: string, updateReviewDto: UpdateReviewDto) {
    const review = await this.prisma.review.findUnique({
      where: { id },
    });

    if (!review) {
      throw new NotFoundException(`Review with ID ${id} not found`);
    }

    // Check ownership
    if (review.userId !== userId) {
      throw new ForbiddenException(
        'You do not have permission to update this review',
      );
    }

    // Update review in a transaction and recalculate provider rating
    const updatedReview = await this.prisma.$transaction(async (tx) => {
      // Update the review
      const updated = await tx.review.update({
        where: { id },
        data: updateReviewDto,
        include: {
          user: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      });

      // Recalculate provider rating if rating changed
      if (updateReviewDto.rating !== undefined) {
        const stats = await tx.review.aggregate({
          where: { providerId: review.providerId },
          _avg: { rating: true },
          _count: { rating: true },
        });

        await tx.provider.update({
          where: { id: review.providerId },
          data: {
            ratingAverage: stats._avg.rating || 0,
            ratingCount: stats._count.rating || 0,
          },
        });
      }

      return updated;
    });

    return updatedReview;
  }

  async remove(id: string, userId: string) {
    const review = await this.prisma.review.findUnique({
      where: { id },
    });

    if (!review) {
      throw new NotFoundException(`Review with ID ${id} not found`);
    }

    // Check ownership
    if (review.userId !== userId) {
      throw new ForbiddenException(
        'You do not have permission to delete this review',
      );
    }

    // Delete review in a transaction and recalculate provider rating
    await this.prisma.$transaction(async (tx) => {
      // Delete the review
      await tx.review.delete({
        where: { id },
      });

      // Recalculate provider rating
      const stats = await tx.review.aggregate({
        where: { providerId: review.providerId },
        _avg: { rating: true },
        _count: { rating: true },
      });

      await tx.provider.update({
        where: { id: review.providerId },
        data: {
          ratingAverage: stats._avg.rating || 0,
          ratingCount: stats._count.rating || 0,
        },
      });
    });

    return { message: 'Review deleted successfully' };
  }
}
