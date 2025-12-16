import { Injectable, OnModuleInit } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { SearchProvidersDto } from './dto/search-providers.dto';
import { CacheService } from './cache.service';
import { Prisma } from '@prisma/client';

@Injectable()
export class SearchService implements OnModuleInit {
  private cleanupInterval: NodeJS.Timeout;

  constructor(
    private prisma: PrismaService,
    private cacheService: CacheService,
  ) {}

  onModuleInit() {
    // Run cache cleanup every 10 minutes
    this.cleanupInterval = setInterval(() => {
      this.cacheService.cleanup();
    }, 10 * 60 * 1000);
  }

  onModuleDestroy() {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
    }
  }

  async searchProviders(searchDto: SearchProvidersDto) {
    const {
      keyword,
      categoryId,
      minPrice,
      maxPrice,
      organizationId,
      groupId,
      lat,
      lng,
      radius = 10, // Default 10km
      sortBy = 'relevance',
      page = 1,
      limit = 20,
    } = searchDto;

    // Generate cache key from search parameters
    const cacheKey = `search:${JSON.stringify({
      keyword,
      categoryId,
      minPrice,
      maxPrice,
      organizationId,
      groupId,
      lat: lat ? Math.round(lat * 100) / 100 : null, // Round to 2 decimals for cache efficiency
      lng: lng ? Math.round(lng * 100) / 100 : null,
      radius,
      sortBy,
      page,
      limit,
    })}`;

    // Check cache
    const cached = this.cacheService.get(cacheKey);
    if (cached) {
      return cached;
    }

    // Build WHERE conditions
    const conditions: string[] = ['1=1']; // Always true base condition
    const params: any[] = [];
    let paramIndex = 1;

    // Keyword search using PostgreSQL full-text search (much faster for large datasets)
    // Falls back to fuzzy matching with pg_trgm for typo tolerance
    if (keyword) {
      // Convert keyword to tsquery format (handles multiple words)
      const tsQuery = keyword
        .trim()
        .split(/\s+/)
        .map(word => word.replace(/[^a-zA-Z0-9]/g, ''))
        .filter(word => word.length > 0)
        .join(' & ');

      conditions.push(
        `(
          -- Full-text search on provider (name, bio, address)
          p.search_vector @@ to_tsquery('english', $${paramIndex})

          -- Full-text search on related services
          OR EXISTS (
            SELECT 1 FROM services s
            WHERE s.provider_id = p.id
            AND s.search_vector @@ to_tsquery('english', $${paramIndex})
          )

          -- Tag matching (exact or partial)
          OR EXISTS (
            SELECT 1 FROM services s2
            WHERE s2.provider_id = p.id
            AND $${paramIndex + 1} = ANY(s2.tags)
          )

          -- Fuzzy matching fallback using pg_trgm for typo tolerance
          OR similarity(p.name, $${paramIndex + 2}) > 0.3
          OR similarity(p.bio, $${paramIndex + 2}) > 0.3
        )`,
      );

      params.push(tsQuery, keyword.toLowerCase(), keyword);
      paramIndex += 3;
    }

    // Category filter
    if (categoryId) {
      conditions.push(`p.category_id = $${paramIndex}`);
      params.push(categoryId);
      paramIndex++;
    }

    // Price range filter
    if (minPrice !== undefined) {
      conditions.push(`p.price_range_min >= $${paramIndex}`);
      params.push(minPrice);
      paramIndex++;
    }

    if (maxPrice !== undefined) {
      conditions.push(`p.price_range_max <= $${paramIndex}`);
      params.push(maxPrice);
      paramIndex++;
    }

    // Organization filter - using organizationMemberships join table
    if (organizationId) {
      conditions.push(`
        EXISTS (
          SELECT 1 FROM organization_members om
          WHERE om.provider_id = p.id
          AND om.organization_id = $${paramIndex}
        )
      `);
      params.push(organizationId);
      paramIndex++;
    }

    // Group filter
    if (groupId) {
      conditions.push(`p.group_id = $${paramIndex}`);
      params.push(groupId);
      paramIndex++;
    }

    // Location-based filter (PostGIS)
    let distanceSelect = 'NULL as distance';
    if (lat !== undefined && lng !== undefined) {
      distanceSelect = `
        ST_Distance(
          ST_MakePoint(p.longitude, p.latitude)::geography,
          ST_MakePoint($${paramIndex}, $${paramIndex + 1})::geography
        ) / 1000 as distance
      `;
      params.push(lng, lat);
      paramIndex += 2;

      // Add radius filter
      if (radius) {
        conditions.push(`
          ST_DWithin(
            ST_MakePoint(p.longitude, p.latitude)::geography,
            ST_MakePoint($${paramIndex}, $${paramIndex + 1})::geography,
            $${paramIndex + 2} * 1000
          )
        `);
        params.push(lng, lat, radius);
        paramIndex += 3;
      }
    }

    // Build ORDER BY clause
    let orderBy = '';
    switch (sortBy) {
      case 'distance':
        orderBy = lat && lng ? 'distance ASC' : 'p.created_at DESC';
        break;
      case 'rating':
        orderBy = 'p.rating_average DESC, p.rating_count DESC';
        break;
      case 'relevance':
      default:
        // If searching, order by relevance (keyword match), else by rating
        orderBy = keyword
          ? 'p.rating_average DESC, p.created_at DESC'
          : 'p.rating_average DESC, p.rating_count DESC';
        break;
    }

    // Featured providers first
    orderBy = `p.is_featured DESC, p.subscription_plan DESC, ${orderBy}`;

    // Pagination
    const offset = (page - 1) * limit;

    // Execute search query
    const whereClause = conditions.join(' AND ');

    const query = `
      SELECT DISTINCT ON (p.id)
        p.id,
        p.name,
        p.bio,
        p.profile_image,
        p.banner_image,
        p.address,
        p.phone,
        p.whatsapp,
        p.email,
        p.price_range_min,
        p.price_range_max,
        p.latitude,
        p.longitude,
        p.rating_average,
        p.rating_count,
        p.subscription_plan,
        p.is_featured,
        p.is_verified,
        p.created_at,
        p.updated_at,
        p.user_id,
        p.category_id,
        p.group_id,
        ${distanceSelect},
        c.name as category_name,
        c.icon as category_icon,
        g.name as group_name,
        u.name as user_name,
        u.email as user_email,
        (SELECT COUNT(*) FROM services WHERE provider_id = p.id) as services_count,
        (SELECT COUNT(*) FROM reviews WHERE provider_id = p.id) as reviews_count,
        (SELECT COUNT(*) FROM provider_media WHERE provider_id = p.id) as media_count
      FROM providers p
      LEFT JOIN service_categories c ON p.category_id = c.id
      LEFT JOIN groups g ON p.group_id = g.id
      LEFT JOIN users u ON p.user_id = u.id
      WHERE ${whereClause}
      ORDER BY p.id, ${orderBy}
      LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
    `;

    params.push(limit, offset);

    // Count query for total results
    const countQuery = `
      SELECT COUNT(*) as total
      FROM providers p
      WHERE ${whereClause}
    `;

    // countQuery uses the same WHERE clause parameters as the main query,
    // but does not include the pagination (LIMIT/OFFSET) parameters.
    // At this point, `paramIndex` is the index used for LIMIT, so the
    // WHERE clause parameters are everything before the last two entries
    // (which are limit and offset).
    const countParams = params.slice(0, params.length - 2);

    // Execute queries
    const [results, countResult] = await Promise.all([
      this.prisma.$queryRawUnsafe<any[]>(query, ...params),
      this.prisma.$queryRawUnsafe<any[]>(countQuery, ...countParams),
    ]);

    const total = parseInt(countResult[0]?.total || '0');
    const totalPages = Math.ceil(total / limit);

    const result = {
      results: results.map((provider) => ({
        id: provider.id,
        name: provider.name,
        bio: provider.bio,
        profileImage: provider.profile_image,
        bannerImage: provider.banner_image,
        address: provider.address,
        phone: provider.phone,
        whatsapp: provider.whatsapp,
        email: provider.email,
        priceRangeMin: provider.price_range_min,
        priceRangeMax: provider.price_range_max,
        latitude: provider.latitude,
        longitude: provider.longitude,
        ratingAverage: provider.rating_average,
        ratingCount: provider.rating_count,
        subscriptionPlan: provider.subscription_plan,
        isFeatured: provider.is_featured,
        isVerified: provider.is_verified,
        distance: provider.distance,
        category: provider.category_id
          ? {
              id: provider.category_id,
              name: provider.category_name,
              icon: provider.category_icon,
            }
          : null,
        group: provider.group_id
          ? {
              id: provider.group_id,
              name: provider.group_name,
            }
          : null,
        user: {
          name: provider.user_name,
          email: provider.user_email,
        },
        _count: {
          services: Number(provider.services_count || 0),
          reviews: Number(provider.reviews_count || 0),
          media: Number(provider.media_count || 0),
        },
      })),
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasMore: page < totalPages,
      },
    };

    // Cache the result (shorter TTL for searches with location since they're more dynamic)
    const cacheTTL = (lat && lng) ? 2 * 60 * 1000 : 5 * 60 * 1000; // 2 or 5 minutes
    this.cacheService.set(cacheKey, result, cacheTTL);

    return result;
  }

  async getNearbyProviders(lat: number, lng: number, radiusKm: number = 5) {
    const query = `
      SELECT
        p.id,
        p.name,
        p.bio,
        p.profile_image,
        p.banner_image,
        p.address,
        p.latitude,
        p.longitude,
        p.rating_average,
        p.rating_count,
        p.subscription_plan,
        p.is_featured,
        p.is_verified,
        p.category_id,
        ST_Distance(
          ST_MakePoint(p.longitude, p.latitude)::geography,
          ST_MakePoint($1, $2)::geography
        ) / 1000 as distance,
        c.name as category_name,
        c.icon as category_icon
      FROM providers p
      LEFT JOIN service_categories c ON p.category_id = c.id
      WHERE ST_DWithin(
        ST_MakePoint(p.longitude, p.latitude)::geography,
        ST_MakePoint($1, $2)::geography,
        $3 * 1000
      )
      AND p.latitude IS NOT NULL
      AND p.longitude IS NOT NULL
      ORDER BY p.is_featured DESC, p.subscription_plan DESC, distance ASC
      LIMIT 50
    `;

    const results = await this.prisma.$queryRawUnsafe<any[]>(
      query,
      lng,
      lat,
      radiusKm,
    );

    return results.map((provider) => ({
      id: provider.id,
      name: provider.name,
      bio: provider.bio,
      profileImage: provider.profile_image,
      bannerImage: provider.banner_image,
      address: provider.address,
      latitude: provider.latitude,
      longitude: provider.longitude,
      ratingAverage: provider.rating_average,
      ratingCount: provider.rating_count,
      distance: provider.distance,
      category: provider.category_id
        ? {
            id: provider.category_id,
            name: provider.category_name,
            icon: provider.category_icon,
          }
        : null,
    }));
  }

  async getNearbyServices(lat: number, lng: number, radiusKm: number = 10, limit: number = 50) {
    const query = `
      SELECT
        s.id,
        s.title,
        s.description,
        s.price,
        s.price_type,
        s.image,
        s.tags,
        s.category_id,
        s.provider_id,
        p.name as provider_name,
        p.latitude,
        p.longitude,
        ST_Distance(
          ST_MakePoint(p.longitude, p.latitude)::geography,
          ST_MakePoint($1, $2)::geography
        ) / 1000 as distance,
        c.name as category_name,
        c.icon as category_icon
      FROM services s
      JOIN providers p ON s.provider_id = p.id
      LEFT JOIN service_categories c ON s.category_id = c.id
      WHERE p.latitude IS NOT NULL
        AND p.longitude IS NOT NULL
        AND ST_DWithin(
          ST_MakePoint(p.longitude, p.latitude)::geography,
          ST_MakePoint($1, $2)::geography,
          $3 * 1000
        )
      ORDER BY distance ASC
      LIMIT $4
    `;

    const results = await this.prisma.$queryRawUnsafe<any[]>(
      query,
      lng,
      lat,
      radiusKm,
      limit,
    );

    return results.map((row) => ({
      id: row.id,
      title: row.title,
      description: row.description,
      price: row.price,
      priceType: row.price_type,
      image: row.image,
      tags: row.tags || [],
      providerId: row.provider_id,
      providerName: row.provider_name,
      latitude: row.latitude,
      longitude: row.longitude,
      distance: row.distance,
      category: row.category_id
        ? {
            id: row.category_id,
            name: row.category_name,
            icon: row.category_icon,
          }
        : null,
    }));
  }
}
