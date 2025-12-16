import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateServiceDto } from './dto/create-service.dto';
import { UpdateServiceDto } from './dto/update-service.dto';

@Injectable()
export class ServicesService {
  constructor(private prisma: PrismaService) {}

  async create(userId: string, createServiceDto: CreateServiceDto) {
    // Verify provider belongs to user
    const provider = await this.prisma.provider.findUnique({
      where: { id: createServiceDto.providerId },
    });

    if (!provider) {
      throw new NotFoundException('Provider not found');
    }

    if (provider.userId !== userId) {
      throw new ForbiddenException(
        'You do not have permission to create services for this provider',
      );
    }

    return this.prisma.service.create({
      data: createServiceDto,
      include: {
        category: true,
        provider: {
          include: {
            category: true,
          },
        },
      },
    });
  }

  async findAll(providerId?: string, categoryId?: string) {
    const where: any = {};

    if (providerId) {
      where.providerId = providerId;
    }

    if (categoryId) {
      where.categoryId = categoryId;
    }

    return this.prisma.service.findMany({
      where,
      include: {
        category: true,
        provider: {
          include: {
            category: true,
            user: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  async findOne(id: string) {
    const service = await this.prisma.service.findUnique({
      where: { id },
      include: {
        category: true,
        provider: {
          include: {
            category: true,
            user: {
              select: {
                id: true,
                name: true,
                email: true,
              },
            },
          },
        },
      },
    });

    if (!service) {
      throw new NotFoundException(`Service with ID ${id} not found`);
    }

    return service;
  }

  async update(id: string, userId: string, updateServiceDto: UpdateServiceDto) {
    const service = await this.prisma.service.findUnique({
      where: { id },
      include: {
        provider: true,
      },
    });

    if (!service) {
      throw new NotFoundException(`Service with ID ${id} not found`);
    }

    // Check ownership
    if (service.provider.userId !== userId) {
      throw new ForbiddenException(
        'You do not have permission to update this service',
      );
    }

    return this.prisma.service.update({
      where: { id },
      data: updateServiceDto,
      include: {
        category: true,
        provider: true,
      },
    });
  }

  async remove(id: string, userId: string) {
    const service = await this.prisma.service.findUnique({
      where: { id },
      include: {
        provider: true,
      },
    });

    if (!service) {
      throw new NotFoundException(`Service with ID ${id} not found`);
    }

    // Check ownership
    if (service.provider.userId !== userId) {
      throw new ForbiddenException(
        'You do not have permission to delete this service',
      );
    }

    return this.prisma.service.delete({
      where: { id },
    });
  }

  async updateServiceImage(id: string, userId: string, url: string) {
    const service = await this.prisma.service.findUnique({
      where: { id },
      include: {
        provider: true,
      },
    });

    if (!service) {
      throw new NotFoundException(`Service with ID ${id} not found`);
    }

    // Check ownership
    if (service.provider.userId !== userId) {
      throw new ForbiddenException(
        'You do not have permission to update this service',
      );
    }

    return this.prisma.service.update({
      where: { id },
      data: { image: url },
      include: {
        category: true,
        provider: true,
      },
    });
  }
}
