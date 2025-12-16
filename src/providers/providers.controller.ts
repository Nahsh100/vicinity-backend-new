import {
  Controller,
  Get,
  Post,
  Body,
  Put,
  Param,
  Delete,
  UseGuards,
  Query,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiQuery,
  ApiConsumes,
  ApiBody,
} from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { ProvidersService } from './providers.service';
import { CreateProviderDto } from './dto/create-provider.dto';
import { UpdateProviderDto } from './dto/update-provider.dto';
import { ClerkAuthGuard } from '../clerk/clerk-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { ClerkUser } from '../clerk/decorators/clerk-user.decorator';
import { UserRole } from '@prisma/client';
import { Public } from '../auth/decorators/public.decorator';

// Multer configuration for image uploads
const storage = diskStorage({
  destination: './uploads',
  filename: (req, file, callback) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    const ext = extname(file.originalname);
    callback(null, `provider-${uniqueSuffix}${ext}`);
  },
});

const imageFileFilter = (req: any, file: any, callback: any) => {
  if (!file.originalname.match(/\.(jpg|jpeg|png|gif|webp)$/)) {
    return callback(new BadRequestException('Only image files are allowed!'), false);
  }
  callback(null, true);
};

@ApiTags('Providers')
@Controller('providers')
export class ProvidersController {
  constructor(private readonly providersService: ProvidersService) {}

  @Post()
  @UseGuards(ClerkAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create provider profile' })
  create(
    @ClerkUser() user: any,
    @Body() createProviderDto: CreateProviderDto,
  ) {
    return this.providersService.create(user.id, createProviderDto);
  }

  @Get()
  @Public()
  @ApiOperation({ summary: 'Get all providers' })
  @ApiQuery({ name: 'categoryId', required: false })
  @ApiQuery({ name: 'organizationId', required: false })
  @ApiQuery({ name: 'groupId', required: false })
  findAll(
    @Query('categoryId') categoryId?: string,
    @Query('organizationId') organizationId?: string,
    @Query('groupId') groupId?: string,
  ) {
    return this.providersService.findAll({
      categoryId,
      organizationId,
      groupId,
    });
  }

  @Get('me')
  @UseGuards(ClerkAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get current user provider profile' })
  getMyProfile(@ClerkUser() user: any) {
    return this.providersService.findByUserId(user.id);
  }

  @Get(':id')
  @Public()
  @ApiOperation({ summary: 'Get provider by ID' })
  @ApiQuery({ name: 'lat', required: false })
  @ApiQuery({ name: 'lng', required: false })
  findOne(
    @Param('id') id: string,
    @Query('lat') lat?: number,
    @Query('lng') lng?: number,
  ) {
    return this.providersService.findOne(id, lat, lng);
  }

  @Put(':id')
  @UseGuards(ClerkAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update provider profile' })
  update(
    @Param('id') id: string,
    @ClerkUser() user: any,
    @Body() updateProviderDto: UpdateProviderDto,
  ) {
    return this.providersService.update(id, user.id, updateProviderDto);
  }

  @Delete(':id')
  @UseGuards(ClerkAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete provider profile' })
  remove(@Param('id') id: string, @ClerkUser() user: any) {
    return this.providersService.remove(id, user.id);
  }

  @Post(':id/view')
  @Public()
  @ApiOperation({ summary: 'Increment provider view count' })
  incrementViews(@Param('id') id: string) {
    return this.providersService.incrementViews(id);
  }

  @Post(':id/click')
  @Public()
  @ApiOperation({ summary: 'Increment provider click count' })
  incrementClicks(@Param('id') id: string) {
    return this.providersService.incrementClicks(id);
  }

  @Post(':id/upload-profile-image')
  @UseGuards(ClerkAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Upload provider profile image' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: {
          type: 'string',
          format: 'binary',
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
  async uploadProfileImage(
    @Param('id') id: string,
    @ClerkUser() user: any,
    @UploadedFile() file: Express.Multer.File,
  ) {
    if (!file) {
      throw new BadRequestException('No file uploaded');
    }

    const url = `/uploads/${file.filename}`;
    return this.providersService.updateProfileImage(id, user.id, url);
  }

  @Post(':id/upload-banner-image')
  @UseGuards(ClerkAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Upload provider banner image' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: {
          type: 'string',
          format: 'binary',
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
  async uploadBannerImage(
    @Param('id') id: string,
    @ClerkUser() user: any,
    @UploadedFile() file: Express.Multer.File,
  ) {
    if (!file) {
      throw new BadRequestException('No file uploaded');
    }

    const url = `/uploads/${file.filename}`;
    return this.providersService.updateBannerImage(id, user.id, url);
  }
}
