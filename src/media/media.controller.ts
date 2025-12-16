import {
  Controller,
  Post,
  Get,
  Delete,
  Param,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
  Query,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiConsumes, ApiBody } from '@nestjs/swagger';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { MediaService } from './media.service';
import { ClerkAuthGuard } from '../clerk/clerk-auth.guard';
import { ClerkUser } from '../clerk/decorators/clerk-user.decorator';
import { MediaType } from '@prisma/client';

// Multer configuration
const storage = diskStorage({
  destination: './uploads',
  filename: (req, file, callback) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    const ext = extname(file.originalname);
    callback(null, `${file.fieldname}-${uniqueSuffix}${ext}`);
  },
});

const imageFileFilter = (req: any, file: any, callback: any) => {
  if (!file.originalname.match(/\.(jpg|jpeg|png|gif|webp)$/)) {
    return callback(new BadRequestException('Only image files are allowed!'), false);
  }
  callback(null, true);
};

@ApiTags('Media')
@Controller('media')
@UseGuards(ClerkAuthGuard)
@ApiBearerAuth()
export class MediaController {
  constructor(private readonly mediaService: MediaService) {}

  @Post('upload/:providerId')
  @ApiOperation({ summary: 'Upload media for provider' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: {
          type: 'string',
          format: 'binary',
        },
        type: {
          type: 'string',
          enum: ['IMAGE', 'VIDEO'],
        },
      },
    },
  })
  @UseInterceptors(
    FileInterceptor('file', {
      storage,
      fileFilter: imageFileFilter,
      limits: {
        fileSize: 5 * 1024 * 1024, // 5MB
      },
    }),
  )
  uploadMedia(
    @Param('providerId') providerId: string,
    @ClerkUser() user: any,
    @UploadedFile() file: Express.Multer.File,
    @Query('type') type: MediaType = MediaType.IMAGE,
  ) {
    if (!file) {
      throw new BadRequestException('No file uploaded');
    }

    return this.mediaService.uploadMedia(providerId, user.id, file, type);
  }

  @Get('provider/:providerId')
  @ApiOperation({ summary: 'Get all media for a provider' })
  getProviderMedia(@Param('providerId') providerId: string) {
    return this.mediaService.getProviderMedia(providerId);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete media' })
  deleteMedia(@Param('id') id: string, @ClerkUser() user: any) {
    return this.mediaService.deleteMedia(id, user.id);
  }
}
