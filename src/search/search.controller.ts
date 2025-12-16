import { Controller, Get, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { SearchService } from './search.service';
import { SearchProvidersDto } from './dto/search-providers.dto';
import { Public } from '../auth/decorators/public.decorator';

@ApiTags('Search')
@Controller('search')
@Public()
export class SearchController {
  constructor(private readonly searchService: SearchService) {}

  @Get('providers')
  @ApiOperation({ summary: 'Advanced provider search with filters' })
  @ApiQuery({ name: 'keyword', required: false })
  @ApiQuery({ name: 'categoryId', required: false })
  @ApiQuery({ name: 'minPrice', required: false })
  @ApiQuery({ name: 'maxPrice', required: false })
  @ApiQuery({ name: 'organizationId', required: false })
  @ApiQuery({ name: 'groupId', required: false })
  @ApiQuery({ name: 'lat', required: false })
  @ApiQuery({ name: 'lng', required: false })
  @ApiQuery({ name: 'radius', required: false, description: 'Radius in kilometers' })
  @ApiQuery({ name: 'sortBy', required: false, enum: ['relevance', 'distance', 'rating'] })
  @ApiQuery({ name: 'page', required: false })
  @ApiQuery({ name: 'limit', required: false })
  searchProviders(@Query() searchDto: SearchProvidersDto) {
    return this.searchService.searchProviders(searchDto);
  }

  @Get('nearby')
  @ApiOperation({ summary: 'Get nearby providers' })
  @ApiQuery({ name: 'lat', required: true })
  @ApiQuery({ name: 'lng', required: true })
  @ApiQuery({ name: 'radius', required: false, description: 'Radius in kilometers, default 5km' })
  getNearbyProviders(
    @Query('lat') lat: number,
    @Query('lng') lng: number,
    @Query('radius') radius?: number,
  ) {
    return this.searchService.getNearbyProviders(lat, lng, radius);
  }

  @Get('services/nearby')
  @ApiOperation({ summary: 'Get nearby services' })
  @ApiQuery({ name: 'lat', required: true })
  @ApiQuery({ name: 'lng', required: true })
  @ApiQuery({ name: 'radius', required: false, description: 'Radius in kilometers, default 10km' })
  @ApiQuery({ name: 'limit', required: false, description: 'Maximum number of services to return, default 50' })
  getNearbyServices(
    @Query('lat') lat: number,
    @Query('lng') lng: number,
    @Query('radius') radius?: number,
    @Query('limit') limit?: number,
  ) {
    return this.searchService.getNearbyServices(lat, lng, radius, limit);
  }
}
