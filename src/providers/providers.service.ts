import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  ConflictException,
} from '@nestjs/common';
import * as fs from 'fs/promises';
import { join } from 'path';
import { PrismaService } from '../prisma/prisma.service';
import { CreateProviderDto } from './dto/create-provider.dto';
import { UpdateProviderDto } from './dto/update-provider.dto';
import { NotificationsService } from '../notifications/notifications.service';
import { NotificationAudienceType, NotificationType } from '@prisma/client';

@Injectable()
export class ProvidersService {
  constructor(
    private prisma: PrismaService,
    private notificationsService: NotificationsService,
  ) {}

  async create(userId: string, createProviderDto: CreateProviderDto) {
    // Check if user already has a provider profile
    const existingProvider = await this.prisma.provider.findUnique({
      where: { userId },
    });

    if (existingProvider) {
      throw new ConflictException('User already has a provider profile');
    }

    // Verify category exists if provided
    if (createProviderDto.categoryId) {
      const category = await this.prisma.serviceCategory.findUnique({
        where: { id: createProviderDto.categoryId },
      });
      if (!category) {
        throw new NotFoundException('Category not found');
      }
    }

    // Verify organization exists if provided (will create membership after provider creation)
    let organizationId: string | undefined;
    if (createProviderDto.organizationId) {
      const organization = await this.prisma.organization.findUnique({
        where: { id: createProviderDto.organizationId },
      });
      if (!organization) {
        throw new NotFoundException('Organization not found');
      }
      organizationId = createProviderDto.organizationId;
    }

    // Verify group exists if provided
    if (createProviderDto.groupId) {
      const group = await this.prisma.group.findUnique({
        where: { id: createProviderDto.groupId },
      });
      if (!group) {
        throw new NotFoundException('Group not found');
      }
    }

    // Update user role to PROVIDER
    await this.prisma.user.update({
      where: { id: userId },
      data: { role: 'PROVIDER' },
    });

    // Remove organizationId from DTO as it's not a direct field anymore
    const { organizationId: _orgId, ...providerData } = createProviderDto;

    const provider = await this.prisma.provider.create({
      data: {
        ...providerData,
        userId,
      },
      include: {
        category: true,
        organizationMemberships: {
          include: {
            organization: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
        group: {
          select: {
            id: true,
            name: true,
          },
        },
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    // Create organization membership if organizationId was provided
    if (organizationId) {
      await this.prisma.organizationMember.create({
        data: {
          organizationId,
          providerId: provider.id,
          role: 'MEMBER',
        },
      });
    }

    // Nearby-service alerts: true radius-based filtering using user latitude/longitude
    try {
      const providerLat = provider.latitude;
      const providerLng = provider.longitude;

      // If provider has no location, we cannot compute distance-based alerts
      if (providerLat != null && providerLng != null) {
        const radiusKm = 10; // configurable radius

        const users = await this.prisma.user.findMany({
          where: {
            role: 'USER',
            latitude: { not: null },
            longitude: { not: null },
          },
          select: { id: true, latitude: true, longitude: true },
        });

        const nearbyUsers = users.filter((u) => {
          if (u.latitude == null || u.longitude == null) return false;
          const d = this.calculateDistanceKm(
            providerLat,
            providerLng,
            u.latitude,
            u.longitude,
          );
          return d <= radiusKm;
        });

        const category = provider.categoryId ? await this.prisma.serviceCategory.findUnique({
          where: { id: provider.categoryId },
          select: { name: true }
        }) : null;
        const categoryName = category?.name;

        await Promise.all(
          nearbyUsers.map((u) =>
            this.notificationsService.create({
              userId: u.id,
              providerId: provider.id,
              type: NotificationType.NEARBY_SERVICE,
              audience: NotificationAudienceType.USER,
              title: categoryName
                ? `New ${categoryName} available near you`
                : 'New provider available near you',
              body: `${provider.name} has just joined close to your area. Check out their profile!`,
              data: {
                providerId: provider.id,
                categoryId: provider.categoryId,
                groupId: provider.groupId,
              },
            }),
          ),
        );
      }
    } catch (e) {
      console.error('Failed to create nearby service notifications', e);
    }

    // Group notifications: notify other providers in the same group
    if (provider.groupId) {
      try {
        const groupProviders = await this.prisma.provider.findMany({
          where: { groupId: provider.groupId, id: { not: provider.id } },
          select: { id: true, name: true, userId: true },
        });

        await Promise.all(
          groupProviders
            .filter((p) => p.userId)
            .map((p) =>
              this.notificationsService.create({
                userId: p.userId!,
                providerId: provider.id,
                type: NotificationType.GROUP_UPDATE,
                audience: NotificationAudienceType.PROVIDER,
                title: 'New provider in your group',
                body: `${provider.name} has joined your group.`,
                data: {
                  groupId: provider.groupId,
                  newProviderId: provider.id,
                  newProviderName: provider.name,
                },
              }),
            ),
        );
      } catch (e) {
        console.error('Failed to create group notifications for provider', e);
      }
    }

    return provider;
  }

  async findAll(filters?: {
    categoryId?: string;
    organizationId?: string;
    groupId?: string;
  }) {
    const where: any = {};

    if (filters?.categoryId) {
      where.categoryId = filters.categoryId;
    }

    if (filters?.organizationId) {
      where.organizationId = filters.organizationId;
    }

    if (filters?.groupId) {
      where.groupId = filters.groupId;
    }

    return this.prisma.provider.findMany({
      where,
      include: {
        category: true,
        organizationMemberships: {
          include: {
            organization: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
        group: {
          select: {
            id: true,
            name: true,
          },
        },
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        _count: {
          select: {
            services: true,
            reviews: true,
            media: true,
          },
        },
      },
      orderBy: {
        name: 'asc',
      },
    });
  }

  async findOne(id: string, userLat?: number, userLng?: number) {
    const provider = await this.prisma.provider.findUnique({
      where: { id },
      include: {
        category: true,
        organizationMemberships: {
          include: {
            organization: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
        group: {
          select: {
            id: true,
            name: true,
          },
        },
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        services: true,
        reviews: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
              },
            },
          },
          orderBy: {
            createdAt: 'desc',
          },
          take: 10,
        },
        media: {
          orderBy: {
            createdAt: 'desc',
          },
        },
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
      throw new NotFoundException(`Provider with ID ${id} not found`);
    }

    // Calculate distance if user location is provided
    let distance: number | null = null;
    if (userLat && userLng && provider.latitude && provider.longitude) {
      distance = await this.prisma.calculateDistance(
        userLat,
        userLng,
        provider.latitude,
        provider.longitude,
      );
    }

    return {
      ...provider,
      distance,
    };
  }

  async findByUserId(userId: string) {
    return this.prisma.provider.findUnique({
      where: { userId },
      include: {
        category: true,
        organizationMemberships: {
          include: {
            organization: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
        group: {
          select: {
            id: true,
            name: true,
          },
        },
        services: true,
        media: true,
        _count: {
          select: {
            reviews: true,
          },
        },
      },
    });
  }

  async update(
    id: string,
    userId: string,
    updateProviderDto: UpdateProviderDto,
  ) {
    const provider = await this.prisma.provider.findUnique({
      where: { id },
    });

    if (!provider) {
      throw new NotFoundException(`Provider with ID ${id} not found`);
    }

    // Check ownership
    if (provider.userId !== userId) {
      throw new ForbiddenException(
        'You do not have permission to update this provider',
      );
    }

    return this.prisma.provider.update({
      where: { id },
      data: updateProviderDto,
      include: {
        category: true,
        organizationMemberships: {
          include: {
            organization: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
        group: {
          select: {
            id: true,
            name: true,
          },
        },
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });
  }

  async remove(id: string, userId: string) {
    const provider = await this.prisma.provider.findUnique({
      where: { id },
    });

    if (!provider) {
      throw new NotFoundException(`Provider with ID ${id} not found`);
    }

    // Check ownership
    if (provider.userId !== userId) {
      throw new ForbiddenException(
        'You do not have permission to delete this provider',
      );
    }

    return this.prisma.provider.delete({
      where: { id },
    });
  }

  async incrementViews(id: string) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Upsert analytics record for today
    await this.prisma.providerAnalytics.upsert({
      where: {
        providerId_date: {
          providerId: id,
          date: today,
        },
      },
      update: {
        views: {
          increment: 1,
        },
      },
      create: {
        providerId: id,
        date: today,
        views: 1,
        clicks: 0,
      },
    });
  }

  async incrementClicks(id: string) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Upsert analytics record for today
    await this.prisma.providerAnalytics.upsert({
      where: {
        providerId_date: {
          providerId: id,
          date: today,
        },
      },
      update: {
        clicks: {
          increment: 1,
        },
      },
      create: {
        providerId: id,
        date: today,
        views: 0,
        clicks: 1,
      },
    });
  }

  private async deleteOldImageIfExists(url?: string | null) {
    if (!url) {
      return;
    }

    try {
      const relativePath = url.startsWith('/') ? url.slice(1) : url;
      const filePath = join(__dirname, '..', relativePath);
      await fs.unlink(filePath);
    } catch (error: any) {
      if (error && error.code === 'ENOENT') {
        return;
      }
    }
  }

  async updateProfileImage(id: string, userId: string, url: string) {
    const provider = await this.prisma.provider.findUnique({
      where: { id },
    });

    if (!provider) {
      throw new NotFoundException(`Provider with ID ${id} not found`);
    }

    // Check ownership
    if (provider.userId !== userId) {
      throw new ForbiddenException(
        'You do not have permission to update this provider',
      );
    }
    const oldImage = provider.profileImage;

    const updated = await this.prisma.provider.update({
      where: { id },
      data: { profileImage: url },
      include: {
        category: true,
        organizationMemberships: {
          include: {
            organization: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    this.deleteOldImageIfExists(oldImage);

    return updated;
  }

  async updateBannerImage(id: string, userId: string, url: string) {
    const provider = await this.prisma.provider.findUnique({
      where: { id },
    });

    if (!provider) {
      throw new NotFoundException(`Provider with ID ${id} not found`);
    }

    // Check ownership
    if (provider.userId !== userId) {
      throw new ForbiddenException(
        'You do not have permission to update this provider',
      );
    }
    const oldImage = provider.bannerImage;

    const updated = await this.prisma.provider.update({
      where: { id },
      data: { bannerImage: url },
      include: {
        category: true,
        organizationMemberships: {
          include: {
            organization: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    this.deleteOldImageIfExists(oldImage);

    return updated;
  }

  private calculateDistanceKm(
    lat1: number,
    lon1: number,
    lat2: number,
    lon2: number,
  ): number {
    const toRad = (value: number) => (value * Math.PI) / 180;

    const R = 6371; // km
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(lat1)) *
        Math.cos(toRad(lat2)) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }
}
