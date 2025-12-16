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
import { OrganizationsService } from './organizations.service';
import { CreateOrganizationDto } from './dto/create-organization.dto';
import { UpdateOrganizationDto } from './dto/update-organization.dto';
import { ClerkAuthGuard } from '../clerk/clerk-auth.guard';
import { ClerkUser } from '../clerk/decorators/clerk-user.decorator';
import { Public } from '../auth/decorators/public.decorator';

// Multer configuration for organization image uploads
const orgStorage = diskStorage({
  destination: './uploads',
  filename: (req, file, callback) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    const ext = extname(file.originalname);
    callback(null, `organization-${uniqueSuffix}${ext}`);
  },
});

const orgImageFileFilter = (req: any, file: any, callback: any) => {
  if (!file.originalname.match(/\.(jpg|jpeg|png|gif|webp)$/)) {
    return callback(new BadRequestException('Only image files are allowed!'), false);
  }
  callback(null, true);
};

@ApiTags('Organizations')
@Controller('organizations')
export class OrganizationsController {
  constructor(private readonly organizationsService: OrganizationsService) {}

  @Post()
  @UseGuards(ClerkAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a new organization' })
  create(
    @ClerkUser() user: any,
    @Body() createOrganizationDto: CreateOrganizationDto,
  ) {
    return this.organizationsService.create(user.id, createOrganizationDto);
  }

  @Post('upload-image')
  @UseGuards(ClerkAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Upload organization image' })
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
      storage: orgStorage,
      fileFilter: orgImageFileFilter,
      limits: {
        fileSize: 5 * 1024 * 1024, // 5MB
      },
    }),
  )
  async uploadOrganizationImage(@UploadedFile() file: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException('No file uploaded');
    }

    const url = `/uploads/${file.filename}`;
    // ImageUpload expects a URL-like field in the response
    return { url };
  }

  @Get()
  @Public()
  @ApiOperation({ summary: 'Get all organizations' })
  @ApiQuery({ name: 'search', required: false })
  findAll(@Query('search') search?: string) {
    return this.organizationsService.findAll(search);
  }

  @Get(':id')
  @Public()
  @ApiOperation({ summary: 'Get organization by ID' })
  findOne(@Param('id') id: string) {
    return this.organizationsService.findOne(id);
  }

  @Get(':id/providers')
  @Public()
  @ApiOperation({ summary: 'Get all providers in an organization' })
  getProviders(@Param('id') id: string) {
    return this.organizationsService.getProviders(id);
  }

  @Get(':id/groups')
  @Public()
  @ApiOperation({ summary: 'Get all groups in an organization' })
  getGroups(@Param('id') id: string) {
    return this.organizationsService.getGroups(id);
  }

  @Put(':id')
  @UseGuards(ClerkAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update organization' })
  update(
    @Param('id') id: string,
    @ClerkUser() user: any,
    @Body() updateOrganizationDto: UpdateOrganizationDto,
  ) {
    return this.organizationsService.update(id, user.id, updateOrganizationDto);
  }

  @Delete(':id')
  @UseGuards(ClerkAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete organization' })
  remove(@Param('id') id: string, @ClerkUser() user: any) {
    return this.organizationsService.remove(id, user.id);
  }

  // Membership & join requests

  @Post(':id/join')
  @UseGuards(ClerkAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Request to join organization as a provider' })
  requestJoin(@Param('id') id: string, @ClerkUser() user: any) {
    return this.organizationsService.requestJoin(id, user.id);
  }

  @Get(':id/members')
  @Public()
  @ApiOperation({ summary: 'Get providers who are members of this organization' })
  getMembers(@Param('id') id: string) {
    return this.organizationsService.getMembers(id);
  }

  @Get(':id/join-requests')
  @UseGuards(ClerkAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get pending join requests for this organization (owner only)' })
  getJoinRequests(@Param('id') id: string, @ClerkUser() user: any) {
    return this.organizationsService.getJoinRequests(id, user.id);
  }

  @Post(':id/join-requests/:requestId/approve')
  @UseGuards(ClerkAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Approve a join request (owner only)' })
  approveJoinRequest(
    @Param('id') id: string,
    @Param('requestId') requestId: string,
    @ClerkUser() user: any,
  ) {
    return this.organizationsService.approveJoinRequest(id, requestId, user.id);
  }

  @Post(':id/join-requests/:requestId/reject')
  @UseGuards(ClerkAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Reject a join request (owner only)' })
  rejectJoinRequest(
    @Param('id') id: string,
    @Param('requestId') requestId: string,
    @ClerkUser() user: any,
  ) {
    return this.organizationsService.rejectJoinRequest(id, requestId, user.id);
  }

  @Delete(':id/members/:providerId')
  @UseGuards(ClerkAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Remove a provider from this organization (owner only)' })
  removeMember(
    @Param('id') id: string,
    @Param('providerId') providerId: string,
    @ClerkUser() user: any,
  ) {
    return this.organizationsService.removeMember(id, providerId, user.id);
  }

  @Post(':id/members/:providerId/make-admin')
  @UseGuards(ClerkAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Grant admin rights to a provider in this organization (owner only)' })
  makeAdmin(
    @Param('id') id: string,
    @Param('providerId') providerId: string,
    @ClerkUser() user: any,
  ) {
    return this.organizationsService.makeAdmin(id, providerId, user.id);
  }

  @Post(':id/members/:providerId/remove-admin')
  @UseGuards(ClerkAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Revoke admin rights from a provider in this organization (owner only)' })
  removeAdmin(
    @Param('id') id: string,
    @Param('providerId') providerId: string,
    @ClerkUser() user: any,
  ) {
    return this.organizationsService.removeAdmin(id, providerId, user.id);
  }

  @Delete(':id/leave')
  @UseGuards(ClerkAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Leave this organization as the current provider' })
  leaveOrganization(@Param('id') id: string, @ClerkUser() user: any) {
    return this.organizationsService.leaveOrganization(id, user.id);
  }
}
