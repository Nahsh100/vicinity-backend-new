import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateProjectDto } from './dto/create-project.dto';
import { UpdateProjectDto } from './dto/update-project.dto';

const FREE_PLAN_MAX_PROJECTS = 5;

@Injectable()
export class ProjectsService {
  constructor(private prisma: PrismaService) {}

  async create(userId: string, createProjectDto: CreateProjectDto) {
    const provider = await this.prisma.provider.findUnique({
      where: { id: createProjectDto.providerId },
    });

    if (!provider) {
      throw new NotFoundException('Provider not found');
    }

    if (provider.userId !== userId) {
      throw new ForbiddenException(
        'You do not have permission to create projects for this provider',
      );
    }

    // Enforce free-plan limit
    if (provider.subscriptionPlan === 'FREE') {
      const count = await this.prisma.project.count({
        where: { providerId: provider.id },
      });

      if (count >= FREE_PLAN_MAX_PROJECTS) {
        throw new ForbiddenException(
          `Free plan allows up to ${FREE_PLAN_MAX_PROJECTS} projects. Upgrade your plan to add more.`,
        );
      }
    }

    return this.prisma.project.create({
      data: createProjectDto,
    });
  }

  async findAll(providerId?: string) {
    const where = providerId ? { providerId } : {};

    return this.prisma.project.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string) {
    const project = await this.prisma.project.findUnique({ where: { id } });

    if (!project) {
      throw new NotFoundException('Project not found');
    }

    return project;
  }

  async update(id: string, userId: string, updateProjectDto: UpdateProjectDto) {
    const project = await this.prisma.project.findUnique({
      where: { id },
      include: {
        provider: true,
      },
    });

    if (!project) {
      throw new NotFoundException('Project not found');
    }

    if (project.provider.userId !== userId) {
      throw new ForbiddenException('You do not have permission to update this project');
    }

    return this.prisma.project.update({
      where: { id },
      data: updateProjectDto,
    });
  }

  async remove(id: string, userId: string) {
    const project = await this.prisma.project.findUnique({
      where: { id },
      include: {
        provider: true,
      },
    });

    if (!project) {
      throw new NotFoundException('Project not found');
    }

    if (project.provider.userId !== userId) {
      throw new ForbiddenException('You do not have permission to delete this project');
    }

    return this.prisma.project.delete({ where: { id } });
  }

  async updateProjectImage(id: string, userId: string, url: string) {
    const project = await this.prisma.project.findUnique({
      where: { id },
      include: {
        provider: true,
      },
    });

    if (!project) {
      throw new NotFoundException('Project not found');
    }

    if (project.provider.userId !== userId) {
      throw new ForbiddenException('You do not have permission to update this project');
    }

    return this.prisma.project.update({
      where: { id },
      data: { image: url },
    });
  }
}
