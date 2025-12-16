import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateGroupDto } from './dto/create-group.dto';
import { UpdateGroupDto } from './dto/update-group.dto';

@Injectable()
export class GroupsService {
  constructor(private prisma: PrismaService) {}

  async create(createGroupDto: CreateGroupDto) {
    // Verify organization exists
    const organization = await this.prisma.organization.findUnique({
      where: { id: createGroupDto.organizationId },
    });

    if (!organization) {
      throw new NotFoundException(
        `Organization with ID ${createGroupDto.organizationId} not found`,
      );
    }

    return this.prisma.group.create({
      data: createGroupDto,
      include: {
        organization: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });
  }

  async findAll(organizationId?: string) {
    const where = organizationId ? { organizationId } : {};

    return this.prisma.group.findMany({
      where,
      include: {
        organization: {
          select: {
            id: true,
            name: true,
          },
        },
        _count: {
          select: {
            providers: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  async findOne(id: string) {
    const group = await this.prisma.group.findUnique({
      where: { id },
      include: {
        organization: {
          select: {
            id: true,
            name: true,
          },
        },
        _count: {
          select: {
            providers: true,
          },
        },
      },
    });

    if (!group) {
      throw new NotFoundException(`Group with ID ${id} not found`);
    }

    return group;
  }

  async update(id: string, updateGroupDto: UpdateGroupDto) {
    try {
      return await this.prisma.group.update({
        where: { id },
        data: updateGroupDto,
        include: {
          organization: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      });
    } catch (error) {
      throw new NotFoundException(`Group with ID ${id} not found`);
    }
  }

  async remove(id: string) {
    try {
      return await this.prisma.group.delete({
        where: { id },
      });
    } catch (error) {
      throw new NotFoundException(`Group with ID ${id} not found`);
    }
  }

  async getProviders(id: string) {
    const group = await this.prisma.group.findUnique({
      where: { id },
    });

    if (!group) {
      throw new NotFoundException(`Group with ID ${id} not found`);
    }

    return this.prisma.provider.findMany({
      where: { groupId: id },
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
        _count: {
          select: {
            services: true,
            reviews: true,
          },
        },
      },
    });
  }
}
