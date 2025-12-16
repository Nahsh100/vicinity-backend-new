import { Controller, Get, Param, UseGuards, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { AnalyticsService } from './analytics.service';
import { ClerkAuthGuard } from '../clerk/clerk-auth.guard';
import { ClerkUser } from '../clerk/decorators/clerk-user.decorator';

@ApiTags('Analytics')
@Controller('analytics')
@UseGuards(ClerkAuthGuard)
@ApiBearerAuth()
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  @Get('provider/:providerId')
  @ApiOperation({ summary: 'Get provider analytics' })
  @ApiQuery({ name: 'days', required: false, description: 'Number of days (default 30)' })
  getProviderAnalytics(
    @Param('providerId') providerId: string,
    @ClerkUser() user: any,
    @Query('days') days?: number,
  ) {
    return this.analyticsService.getProviderAnalytics(providerId, user.id, days || 30);
  }

  @Get('provider/:providerId/summary')
  @ApiOperation({ summary: 'Get provider summary' })
  getProviderSummary(@Param('providerId') providerId: string, @ClerkUser() user: any) {
    return this.analyticsService.getProviderSummary(providerId, user.id);
  }
}
