# My Finder Backend

Backend API for the Local Services & Products Finder application built with NestJS, Prisma, PostgreSQL, and PostGIS.

## Features

- 🔐 JWT Authentication with refresh tokens
- 📍 Location-based search with PostGIS
- 🔍 Advanced multi-parameter search
- 👥 Organization and Group management
- ⭐ Reviews and Ratings
- 📊 Analytics tracking
- 📸 Media uploads
- 🏢 Provider profiles with services
- 🎯 Category-based filtering

## Tech Stack

- **Framework**: NestJS
- **Database**: PostgreSQL with PostGIS extension
- **ORM**: Prisma
- **Authentication**: JWT + Passport
- **Validation**: class-validator
- **Documentation**: Swagger/OpenAPI

## Prerequisites

- Node.js 18+
- PostgreSQL 14+ with PostGIS extension
- npm or yarn

## Installation

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Set up environment variables**:
   ```bash
   cp .env.example .env
   ```

   Edit `.env` and configure your database connection:
   ```env
   DATABASE_URL="postgresql://postgres:password@localhost:5432/my_finder?schema=public"
   JWT_SECRET="your-secret-key"
   JWT_REFRESH_SECRET="your-refresh-secret"
   ```

3. **Set up PostgreSQL with PostGIS**:

   Install PostGIS extension:
   ```sql
   CREATE DATABASE my_finder;
   \c my_finder
   CREATE EXTENSION IF NOT EXISTS postgis;
   CREATE EXTENSION IF NOT EXISTS pg_trgm;
   ```

4. **Run database migrations**:
   ```bash
   npx prisma migrate dev
   ```

5. **Generate Prisma Client**:
   ```bash
   npx prisma generate
   ```

6. **Seed the database** (optional):
   ```bash
   npm run prisma:seed
   ```

## Running the Application

### Development Mode
```bash
npm run start:dev
```

The API will be available at `http://localhost:3000`

### Production Mode
```bash
npm run build
npm run start:prod
```

## API Documentation

Once the server is running, access the Swagger documentation at:
```
http://localhost:3000/api/docs
```

## Database Schema

### Core Models

- **User** - User accounts with roles (USER, PROVIDER, ADMIN)
- **Provider** - Service provider profiles with location data
- **Service** - Individual services offered by providers
- **ServiceCategory** - Service categorization
- **Organization** - Organizations (churches, companies, etc.)
- **Group** - Groups within organizations
- **Review** - User reviews and ratings
- **ProviderMedia** - Photos and videos
- **ProviderAnalytics** - View and click tracking

### PostGIS Features

The `Provider` model includes `latitude` and `longitude` fields for location-based searching:

```typescript
latitude  Float?
longitude Float?
```

These fields are used with PostGIS functions like:
- `ST_Distance` - Calculate distance between points
- `ST_DWithin` - Find providers within a radius
- `ST_MakePoint` - Create geographic points

## Available Scripts

- `npm run start` - Start the application
- `npm run start:dev` - Start in development mode with hot reload
- `npm run start:prod` - Start in production mode
- `npm run build` - Build the application
- `npm run lint` - Run ESLint
- `npm run test` - Run unit tests
- `npm run test:e2e` - Run end-to-end tests
- `npm run prisma:generate` - Generate Prisma Client
- `npm run prisma:migrate` - Run database migrations
- `npm run prisma:studio` - Open Prisma Studio
- `npm run prisma:seed` - Seed the database

## API Endpoints

### Authentication
- `POST /api/v1/auth/register` - Register new user
- `POST /api/v1/auth/login` - Login user
- `POST /api/v1/auth/refresh` - Refresh access token
- `GET /api/v1/auth/me` - Get current user

### Search
- `GET /api/v1/search/providers` - Advanced provider search
  - Query params: `keyword`, `categoryId`, `minPrice`, `maxPrice`, `organizationId`, `groupId`, `lat`, `lng`, `radius`, `sortBy`
- `GET /api/v1/search/nearby` - Get nearby providers

### Providers
- `POST /api/v1/providers` - Create provider profile
- `GET /api/v1/providers` - Get all providers
- `GET /api/v1/providers/me` - Get current user's provider profile
- `GET /api/v1/providers/:id` - Get provider by ID
- `PUT /api/v1/providers/:id` - Update provider
- `DELETE /api/v1/providers/:id` - Delete provider

### Categories
- `GET /api/v1/categories` - Get all categories
- `POST /api/v1/categories` - Create category (Admin only)

### Organizations
- `POST /api/v1/organizations` - Create organization
- `GET /api/v1/organizations` - Get all organizations
- `GET /api/v1/organizations/:id` - Get organization by ID
- `GET /api/v1/organizations/:id/providers` - Get providers in organization

### Groups
- `POST /api/v1/groups` - Create group
- `GET /api/v1/groups` - Get all groups
- `GET /api/v1/groups/:id/providers` - Get providers in group

### Services
- `POST /api/v1/services` - Create service
- `GET /api/v1/services` - Get all services
- `PUT /api/v1/services/:id` - Update service
- `DELETE /api/v1/services/:id` - Delete service

### Reviews
- `POST /api/v1/reviews` - Create review
- `GET /api/v1/reviews` - Get all reviews
- `PUT /api/v1/reviews/:id` - Update review
- `DELETE /api/v1/reviews/:id` - Delete review

### Analytics
- `GET /api/v1/analytics/provider/:providerId` - Get provider analytics
- `GET /api/v1/analytics/provider/:providerId/summary` - Get provider summary

### Media
- `POST /api/v1/media/upload/:providerId` - Upload media
- `GET /api/v1/media/provider/:providerId` - Get provider media
- `DELETE /api/v1/media/:id` - Delete media

## Database Management

### View Database with Prisma Studio
```bash
npm run prisma:studio
```

### Create New Migration
```bash
npx prisma migrate dev --name migration_name
```

### Reset Database
```bash
npx prisma migrate reset
```

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `DATABASE_URL` | PostgreSQL connection string | - |
| `JWT_SECRET` | Secret for JWT access tokens | - |
| `JWT_REFRESH_SECRET` | Secret for refresh tokens | - |
| `JWT_EXPIRATION` | Access token expiration | `15m` |
| `JWT_REFRESH_EXPIRATION` | Refresh token expiration | `7d` |
| `PORT` | Server port | `3000` |
| `CORS_ORIGIN` | Allowed CORS origin | `http://localhost:5173` |
| `UPLOAD_DIR` | Upload directory | `./uploads` |

## Security Features

- Password hashing with bcrypt
- JWT access and refresh tokens
- Role-based access control (RBAC)
- Input validation with class-validator
- SQL injection prevention (Prisma ORM)
- Rate limiting
- Helmet security headers
- CORS configuration

## Performance Optimizations

- Database indexes on frequently queried fields
- PostGIS spatial indexes (GIST) for location queries
- Full-text search indexes with pg_trgm
- Connection pooling
- Response compression

## Troubleshooting

### PostGIS Extension Not Found
If you get an error about PostGIS extension:
```sql
CREATE EXTENSION IF NOT EXISTS postgis;
```

### Permission Errors
Make sure your PostgreSQL user has proper permissions:
```sql
GRANT ALL PRIVILEGES ON DATABASE my_finder TO your_user;
```

### Port Already in Use
Change the port in `.env`:
```env
PORT=3001
```

## License

MIT
