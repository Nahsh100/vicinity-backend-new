-- CreateEnum
CREATE TYPE "NotificationAudienceType" AS ENUM ('USER', 'PROVIDER', 'ORG_OWNER', 'ORG_MEMBER');

-- CreateEnum
CREATE TYPE "NotificationChannel" AS ENUM ('IN_APP', 'EMAIL', 'PUSH');

-- CreateEnum
CREATE TYPE "NotificationStatus" AS ENUM ('UNREAD', 'READ');

-- CreateEnum
CREATE TYPE "NotificationType" AS ENUM ('NEARBY_SERVICE', 'BOOKING_REMINDER', 'PRICE_DROP', 'CATEGORY_NEW_PROVIDER', 'SAVED_PROVIDER_UPDATE', 'PROMOTION', 'RECOMMENDATION', 'NEW_LEAD', 'NEW_REVIEW', 'ANALYTICS_SUMMARY', 'SUBSCRIPTION_REMINDER', 'INCOMPLETE_PROFILE', 'ORG_ANNOUNCEMENT', 'GROUP_UPDATE', 'SAFETY_ALERT', 'VERIFICATION_REMINDER');

-- CreateTable
CREATE TABLE "notifications" (
    "id" TEXT NOT NULL,
    "userId" TEXT,
    "provider_id" TEXT,
    "organization_id" TEXT,
    "type" "NotificationType" NOT NULL,
    "audience" "NotificationAudienceType" NOT NULL,
    "channel" "NotificationChannel" NOT NULL DEFAULT 'IN_APP',
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "data" JSONB,
    "status" "NotificationStatus" NOT NULL DEFAULT 'UNREAD',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "read_at" TIMESTAMP(3),

    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "notifications_userId_idx" ON "notifications"("userId");

-- CreateIndex
CREATE INDEX "notifications_provider_id_idx" ON "notifications"("provider_id");

-- CreateIndex
CREATE INDEX "notifications_organization_id_idx" ON "notifications"("organization_id");

-- CreateIndex
CREATE INDEX "notifications_type_idx" ON "notifications"("type");
