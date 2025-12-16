-- Enable PostgreSQL extensions for advanced search
CREATE EXTENSION IF NOT EXISTS pg_trgm; -- For fuzzy text search
CREATE EXTENSION IF NOT EXISTS btree_gin; -- For combined GIN indexes
CREATE EXTENSION IF NOT EXISTS postgis; -- For geospatial queries (if not already enabled)

-- ============================================================================
-- FULL-TEXT SEARCH INDEXES
-- ============================================================================

-- Add tsvector columns for full-text search on providers
ALTER TABLE providers ADD COLUMN IF NOT EXISTS search_vector tsvector
  GENERATED ALWAYS AS (
    setweight(to_tsvector('english', coalesce(name, '')), 'A') ||
    setweight(to_tsvector('english', coalesce(bio, '')), 'B') ||
    setweight(to_tsvector('english', coalesce(address, '')), 'C')
  ) STORED;

-- GIN index for full-text search on providers
CREATE INDEX IF NOT EXISTS idx_providers_search_vector
  ON providers USING GIN (search_vector);

-- Add tsvector columns for full-text search on services
ALTER TABLE services ADD COLUMN IF NOT EXISTS search_vector tsvector
  GENERATED ALWAYS AS (
    setweight(to_tsvector('english', coalesce(title, '')), 'A') ||
    setweight(to_tsvector('english', coalesce(description, '')), 'B')
  ) STORED;

-- GIN index for full-text search on services
CREATE INDEX IF NOT EXISTS idx_services_search_vector
  ON services USING GIN (search_vector);

-- ============================================================================
-- FUZZY SEARCH INDEXES (pg_trgm)
-- ============================================================================

-- Trigram indexes for fuzzy matching on provider name and bio
CREATE INDEX IF NOT EXISTS idx_providers_name_trgm
  ON providers USING GIN (name gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_providers_bio_trgm
  ON providers USING GIN (bio gin_trgm_ops);

-- Trigram indexes for fuzzy matching on service title and description
CREATE INDEX IF NOT EXISTS idx_services_title_trgm
  ON services USING GIN (title gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_services_description_trgm
  ON services USING GIN (description gin_trgm_ops);

-- ============================================================================
-- GEOSPATIAL INDEXES
-- ============================================================================

-- Separate indexes for latitude and longitude for basic location queries
CREATE INDEX IF NOT EXISTS idx_providers_latitude
  ON providers (latitude)
  WHERE latitude IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_providers_longitude
  ON providers (longitude)
  WHERE longitude IS NOT NULL;

-- Composite index for location bounding box queries
CREATE INDEX IF NOT EXISTS idx_providers_lat_lng
  ON providers (latitude, longitude)
  WHERE latitude IS NOT NULL AND longitude IS NOT NULL;

-- ============================================================================
-- FILTER & SORT INDEXES
-- ============================================================================

-- Composite index for category filtering with sorting
CREATE INDEX IF NOT EXISTS idx_providers_category_rating
  ON providers (category_id, is_featured DESC, subscription_plan DESC, rating_average DESC, rating_count DESC)
  WHERE category_id IS NOT NULL;

-- Composite index for price range filtering
CREATE INDEX IF NOT EXISTS idx_providers_price_range
  ON providers (price_range_min, price_range_max)
  WHERE price_range_min IS NOT NULL OR price_range_max IS NOT NULL;

-- Index for group filtering
CREATE INDEX IF NOT EXISTS idx_providers_group_id
  ON providers (group_id)
  WHERE group_id IS NOT NULL;

-- Index for featured/subscription sorting
CREATE INDEX IF NOT EXISTS idx_providers_featured_subscription_rating
  ON providers (is_featured DESC, subscription_plan DESC, rating_average DESC, rating_count DESC, created_at DESC);

-- Index for verification status
CREATE INDEX IF NOT EXISTS idx_providers_verified
  ON providers (is_verified)
  WHERE is_verified = true;

-- ============================================================================
-- ORGANIZATION MEMBERSHIP INDEXES
-- ============================================================================

-- Composite index for organization membership lookups
CREATE INDEX IF NOT EXISTS idx_org_members_org_provider
  ON organization_members (organization_id, provider_id, role);

-- Index for provider's organizations lookup
CREATE INDEX IF NOT EXISTS idx_org_members_provider_role
  ON organization_members (provider_id, role);

-- ============================================================================
-- SERVICE INDEXES
-- ============================================================================

-- Index on service tags array for tag-based searching
CREATE INDEX IF NOT EXISTS idx_services_tags_gin
  ON services USING GIN (tags);

-- Composite index for provider's services
CREATE INDEX IF NOT EXISTS idx_services_provider_category
  ON services (provider_id, category_id);

-- Index for service kind filtering
CREATE INDEX IF NOT EXISTS idx_services_kind
  ON services (kind);

-- ============================================================================
-- REVIEW INDEXES
-- ============================================================================

-- Composite index for provider reviews
CREATE INDEX IF NOT EXISTS idx_reviews_provider_rating
  ON reviews (provider_id, rating DESC, created_at DESC);

-- Index for user's reviews
CREATE INDEX IF NOT EXISTS idx_reviews_user
  ON reviews (user_id, created_at DESC);

-- ============================================================================
-- ANALYTICS & PERFORMANCE INDEXES
-- ============================================================================

-- Index for provider analytics aggregation
CREATE INDEX IF NOT EXISTS idx_provider_analytics_date
  ON provider_analytics (provider_id, date DESC);

-- Index for recent analytics (last 30 days)
CREATE INDEX IF NOT EXISTS idx_provider_analytics_recent
  ON provider_analytics (date DESC, provider_id);

-- ============================================================================
-- PARTIAL INDEXES FOR COMMON QUERIES
-- ============================================================================

-- Active providers with location
CREATE INDEX IF NOT EXISTS idx_providers_active_with_location
  ON providers (created_at DESC)
  WHERE latitude IS NOT NULL
    AND longitude IS NOT NULL
    AND is_verified = true;

-- Featured providers
CREATE INDEX IF NOT EXISTS idx_providers_featured
  ON providers (subscription_plan DESC, rating_average DESC)
  WHERE is_featured = true;

-- Premium providers
CREATE INDEX IF NOT EXISTS idx_providers_premium
  ON providers (rating_average DESC, created_at DESC)
  WHERE subscription_plan IN ('PREMIUM', 'FEATURED');

-- ============================================================================
-- STATISTICS UPDATE
-- ============================================================================

-- Update statistics for better query planning
ANALYZE providers;
ANALYZE services;
ANALYZE reviews;
ANALYZE organization_members;
ANALYZE provider_analytics;
