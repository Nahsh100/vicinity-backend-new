import { Module } from '@nestjs/common';
import { SearchService } from './search.service';
import { SearchController } from './search.controller';
import { CacheService } from './cache.service';

@Module({
  providers: [SearchService, CacheService],
  controllers: [SearchController],
  exports: [SearchService, CacheService],
})
export class SearchModule {}
