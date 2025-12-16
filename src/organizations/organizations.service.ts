import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateOrganizationDto } from './dto/create-organization.dto';
import { UpdateOrganizationDto } from './dto/update-organization.dto';
import { NotificationsService } from '../notifications/notifications.service';
import { NotificationAudienceType, NotificationType } from '@prisma/client';

@Injectable()
export class OrganizationsService {
  constructor(
    private prisma: PrismaService,
    private notificationsService: NotificationsService,
  ) {}

  async create(userId: string, createOrganizationDto: CreateOrganizationDto) {
    // Check if user has a provider profile
    const provider = await this.prisma.provider.findUnique({
      where: { userId },
    });

    if (!provider) {
      throw new NotFoundException('You must create a provider profile before creating an organization');
    }

    // Create organization and automatically add creator as member with OWNER role
    return this.prisma.$transaction(async (tx) => {
      const organization = await tx.organization.create({
        data: {
          ...createOrganizationDto,
          createdById: userId,
        },
        include: {
          createdBy: {
            select: {
              id: true,
              clerkUserId: true,
              name: true,
              email: true,
            },
          },
        },
      });

      // Add creator as organization member with OWNER role
      await tx.organizationMember.create({
        data: {
          organizationId: organization.id,
          providerId: provider.id,
          role: 'OWNER',
        },
      });

      return organization;
    });
  }

  async findAll(search?: string) {
    const where = search
      ? {
          OR: [
            { name: { contains: search, mode: 'insensitive' as const } },
            { description: { contains: search, mode: 'insensitive' as const } },
          ],
        }
      : {};

    return this.prisma.organization.findMany({
      where,
      include: {
        createdBy: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        _count: {
          select: {
            groups: true,
            members: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  async findOne(id: string) {
    const organization = await this.prisma.organization.findUnique({
      where: { id },
      include: {
        createdBy: {
          select: {
            id: true,
            clerkUserId: true,
            name: true,
            email: true,
          },
        },
        groups: {
          include: {
            _count: {
              select: {
                providers: true,
              },
            },
          },
        },
        _count: {
          select: {
            members: true,
          },
        },
      },
    });

    if (!organization) {
      throw new NotFoundException(`Organization with ID ${id} not found`);
    }

    return organization;
  }

  async update(
    id: string,
    userId: string,
    updateOrganizationDto: UpdateOrganizationDto,
  ) {
    // Check if user is the creator
    const organization = await this.prisma.organization.findUnique({
      where: { id },
    });

    if (!organization) {
      throw new NotFoundException(`Organization with ID ${id} not found`);
    }

    if (organization.createdById !== userId) {
      throw new ForbiddenException(
        'You do not have permission to update this organization',
      );
    }

    return this.prisma.organization.update({
      where: { id },
      data: updateOrganizationDto,
    });
  }

  async remove(id: string, userId: string) {
    // Check if user is the creator
    const organization = await this.prisma.organization.findUnique({
      where: { id },
    });

    if (!organization) {
      throw new NotFoundException(`Organization with ID ${id} not found`);
    }

    if (organization.createdById !== userId) {
      throw new ForbiddenException(
        'You do not have permission to delete this organization',
      );
    }

    return this.prisma.organization.delete({
      where: { id },
    });
  }

  async getProviders(id: string) {
    const organization = await this.prisma.organization.findUnique({
      where: { id },
    });

    if (!organization) {
      throw new NotFoundException(`Organization with ID ${id} not found`);
    }

    const members = await this.prisma.organizationMember.findMany({
      where: { organizationId: id },
      include: {
        provider: {
          include: {
            category: true,
            group: true,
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
              },
            },
          },
        },
      },
    });

    // Return providers with their organization role
    return members.map(member => ({
      ...member.provider,
      organizationRole: member.role,
    }));
  }

  async getGroups(id: string) {
    const organization = await this.prisma.organization.findUnique({
      where: { id },
    });

    if (!organization) {
      throw new NotFoundException(`Organization with ID ${id} not found`);
    }

    return this.prisma.group.findMany({
      where: { organizationId: id },
      include: {
        _count: {
          select: {
            providers: true,
          },
        },
      },
    });
  }

  // Members & join requests

  private async getOrganizationOrThrow(id: string) {
    const organization = await this.prisma.organization.findUnique({
      where: { id },
    });

    if (!organization) {
      throw new NotFoundException(`Organization with ID ${id} not found`);
    }

    return organization;
  }

  private ensureIsOwner(organization: { createdById: string }, userId: string) {
    if (organization.createdById !== userId) {
      throw new ForbiddenException(
        'You do not have permission to manage this organization',
      );
    }
  }

  private async ensureIsOwnerOrAdmin(organizationId: string, userId: string) {
    const organization = await this.getOrganizationOrThrow(organizationId);

    if (organization.createdById === userId) {
      return { organization, role: 'OWNER' as const };
    }

    const provider = await this.prisma.provider.findUnique({
      where: { userId },
    });

    if (!provider) {
      throw new ForbiddenException(
        'You do not have permission to perform this action for this organization',
      );
    }

    const membership = await this.prisma.organizationMember.findUnique({
      where: {
        organizationId_providerId: {
          organizationId,
          providerId: provider.id,
        },
      },
    });

    if (!membership || (membership.role !== 'OWNER' && membership.role !== 'ADMIN')) {
      throw new ForbiddenException(
        'You do not have permission to perform this action for this organization',
      );
    }

    return { organization, role: membership.role };
  }

  async requestJoin(organizationId: string, userId: string) {
    const organization = await this.getOrganizationOrThrow(organizationId);

    const provider = await this.prisma.provider.findUnique({
      where: { userId },
    });

    if (!provider) {
      throw new NotFoundException('You must create a provider profile before joining an organization');
    }

    // Check if already a member
    const existingMembership = await this.prisma.organizationMember.findUnique({
      where: {
        organizationId_providerId: {
          organizationId,
          providerId: provider.id,
        },
      },
    });

    if (existingMembership) {
      throw new ConflictException('You are already a member of this organization');
    }

    const existingRequest = await this.prisma.organizationJoinRequest.findUnique({
      where: {
        organizationId_providerId: {
          organizationId,
          providerId: provider.id,
        },
      },
    });

    if (existingRequest) {
      if (existingRequest.status === 'PENDING') {
        throw new ConflictException('You already have a pending join request for this organization');
      }

      if (existingRequest.status === 'APPROVED') {
        throw new ConflictException('You are already approved for this organization');
      }
    }

    return this.prisma.organizationJoinRequest.create({
      data: {
        organizationId,
        providerId: provider.id,
      },
    });
  }

  async getMembers(organizationId: string) {
    await this.getOrganizationOrThrow(organizationId);

    const members = await this.prisma.organizationMember.findMany({
      where: { organizationId },
      include: {
        provider: {
          include: {
            category: true,
            group: true,
            _count: {
              select: {
                services: true,
                reviews: true,
              },
            },
          },
        },
      },
    });

    // Return providers with their organization role
    return members.map(member => ({
      ...member.provider,
      organizationRole: member.role,
    }));
  }

  async makeAdmin(organizationId: string, providerId: string, userId: string) {
    const organization = await this.getOrganizationOrThrow(organizationId);
    this.ensureIsOwner(organization, userId);

    const membership = await this.prisma.organizationMember.findUnique({
      where: {
        organizationId_providerId: {
          organizationId,
          providerId,
        },
      },
    });

    if (!membership) {
      throw new NotFoundException('Provider is not a member of this organization');
    }

    await this.prisma.organizationMember.update({
      where: {
        organizationId_providerId: {
          organizationId,
          providerId,
        },
      },
      data: { role: 'ADMIN' },
    });

    return { success: true };
  }

  async removeAdmin(organizationId: string, providerId: string, userId: string) {
    const organization = await this.getOrganizationOrThrow(organizationId);
    this.ensureIsOwner(organization, userId);

    const membership = await this.prisma.organizationMember.findUnique({
      where: {
        organizationId_providerId: {
          organizationId,
          providerId,
        },
      },
    });

    if (!membership) {
      throw new NotFoundException('Provider is not a member of this organization');
    }

    await this.prisma.organizationMember.update({
      where: {
        organizationId_providerId: {
          organizationId,
          providerId,
        },
      },
      data: { role: 'MEMBER' },
    });

    return { success: true };
  }

  async getJoinRequests(organizationId: string, userId: string) {
    const organization = await this.getOrganizationOrThrow(organizationId);
    this.ensureIsOwner(organization, userId);

    return this.prisma.organizationJoinRequest.findMany({
      where: { organizationId },
      include: {
        provider: {
          include: {
            category: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  async approveJoinRequest(organizationId: string, requestId: string, userId: string) {
    const organization = await this.getOrganizationOrThrow(organizationId);
    this.ensureIsOwner(organization, userId);

    const request = await this.prisma.organizationJoinRequest.findUnique({
      where: { id: requestId },
      include: {
        provider: {
          include: {
            user: true,
            category: true,
          },
        },
      },
    });

    if (!request || request.organizationId !== organizationId) {
      throw new NotFoundException('Join request not found for this organization');
    }

    if (request.status === 'APPROVED') {
      return request;
    }

    const result = await this.prisma.$transaction(async (tx) => {
      const updatedRequest = await tx.organizationJoinRequest.update({
        where: { id: requestId },
        data: { status: 'APPROVED' },
      });

      // Add provider to organization members
      await tx.organizationMember.create({
        data: {
          organizationId,
          providerId: request.providerId,
          role: 'MEMBER',
        },
      });

      return updatedRequest;
    });

    // Fire notifications outside transaction
    try {
      // Notify org owner about new member
      await this.notificationsService.create({
        userId: organization.createdById,
        organizationId: organization.id,
        providerId: request.providerId,
        type: NotificationType.ORG_ANNOUNCEMENT,
        audience: NotificationAudienceType.ORG_OWNER,
        title: 'New member joined your organization',
        body: `${request.provider?.name || 'A provider'} has been approved and added to your organization.`,
        data: {
          organizationId: organization.id,
          providerId: request.providerId,
          providerName: request.provider?.name,
        },
      });

      // Notify provider that their request was approved
      if (request.provider?.userId) {
        await this.notificationsService.create({
          userId: request.provider.userId,
          organizationId: organization.id,
          providerId: request.providerId,
          type: NotificationType.ORG_ANNOUNCEMENT,
          audience: NotificationAudienceType.PROVIDER,
          title: 'You have joined an organization',
          body: `Your request to join ${organization.name} has been approved.`,
          data: {
            organizationId: organization.id,
            organizationName: organization.name,
          },
        });
      }
    } catch (e) {
      console.error('Failed to create organization join notifications', e);
    }

    return result;
  }

  async rejectJoinRequest(organizationId: string, requestId: string, userId: string) {
    const organization = await this.getOrganizationOrThrow(organizationId);
    this.ensureIsOwner(organization, userId);

    const request = await this.prisma.organizationJoinRequest.findUnique({
      where: { id: requestId },
    });

    if (!request || request.organizationId !== organizationId) {
      throw new NotFoundException('Join request not found for this organization');
    }

    if (request.status === 'REJECTED') {
      return request;
    }

    return this.prisma.organizationJoinRequest.update({
      where: { id: requestId },
      data: { status: 'REJECTED' },
    });
  }

  async removeMember(organizationId: string, providerId: string, userId: string) {
    const organization = await this.getOrganizationOrThrow(organizationId);
    this.ensureIsOwner(organization, userId);

    const membership = await this.prisma.organizationMember.findUnique({
      where: {
        organizationId_providerId: {
          organizationId,
          providerId,
        },
      },
    });

    if (!membership) {
      throw new NotFoundException('Provider is not a member of this organization');
    }

    await this.prisma.organizationMember.delete({
      where: {
        organizationId_providerId: {
          organizationId,
          providerId,
        },
      },
    });

    return { success: true };
  }

  async leaveOrganization(organizationId: string, userId: string) {
    const organization = await this.getOrganizationOrThrow(organizationId);

    // Find the provider profile for this user
    const provider = await this.prisma.provider.findUnique({
      where: { userId },
    });

    if (!provider) {
      throw new NotFoundException('Provider profile not found');
    }

    const membership = await this.prisma.organizationMember.findUnique({
      where: {
        organizationId_providerId: {
          organizationId: organization.id,
          providerId: provider.id,
        },
      },
    });

    if (!membership) {
      throw new NotFoundException('You are not a member of this organization');
    }

    await this.prisma.organizationMember.delete({
      where: {
        organizationId_providerId: {
          organizationId: organization.id,
          providerId: provider.id,
        },
      },
    });

    return { success: true };
  }
}
