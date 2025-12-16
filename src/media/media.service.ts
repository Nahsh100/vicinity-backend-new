import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { MediaType } from '@prisma/client';
import * as fs from 'fs';
import * as path from 'path';

@Injectable()
export class MediaService {
  constructor(private prisma: PrismaService) {}

  async uploadMedia(
    providerId: string,
    userId: string,
    file: Express.Multer.File,
    type: MediaType,
  ) {
    // Verify provider exists and belongs to user
    const provider = await this.prisma.provider.findUnique({
      where: { id: providerId },
    });

    if (!provider) {
      throw new NotFoundException('Provider not found');
    }

    if (provider.userId !== userId) {
      throw new ForbiddenException(
        'You do not have permission to upload media for this provider',
      );
    }

    // Check media count limit for free users
    if (provider.subscriptionPlan === 'FREE') {
      const mediaCount = await this.prisma.providerMedia.count({
        where: { providerId },
      });

      if (mediaCount >= 5) {
        throw new BadRequestException(
          'Free plan allows maximum 5 media files. Upgrade to premium for unlimited.',
        );
      }
    }

    // Save file metadata to database
    // In production, you would upload to S3/CloudStorage and save the URL
    const url = `/uploads/${file.filename}`;

    const media = await this.prisma.providerMedia.create({
      data: {
        providerId,
        url,
        type,
      },
    });

    return media;
  }

  async getProviderMedia(providerId: string) {
    return this.prisma.providerMedia.findMany({
      where: { providerId },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  async deleteMedia(id: string, userId: string) {
    const media = await this.prisma.providerMedia.findUnique({
      where: { id },
      include: {
        provider: true,
      },
    });

    if (!media) {
      throw new NotFoundException('Media not found');
    }

    // Check ownership
    if (media.provider.userId !== userId) {
      throw new ForbiddenException(
        'You do not have permission to delete this media',
      );
    }

    // Delete file from filesystem
    try {
      const filepath = path.join(process.cwd(), media.url);
      if (fs.existsSync(filepath)) {
        fs.unlinkSync(filepath);
      }
    } catch (error) {
      console.error('Error deleting file:', error);
    }

    // Delete from database
    await this.prisma.providerMedia.delete({
      where: { id },
    });

    return { message: 'Media deleted successfully' };
  }
}
