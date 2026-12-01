-- Rasana Multi-Marketplace Platform Initial Relational Schema
-- Uses Decimal(18,2) for all monetary columns, strict FK constraints, unique tenant-scoped keys, and soft deletion.

CREATE TYPE "RoleName" AS ENUM ('OWNER', 'ADMIN', 'OPERATOR', 'VIEWER');
CREATE TYPE "ProductStatus" AS ENUM ('DRAFT', 'ACTIVE', 'ARCHIVED', 'OUT_OF_STOCK');
CREATE TYPE "ChannelType" AS ENUM ('DIGIKALA', 'BASALAM', 'DIVAR', 'MANUAL');
CREATE TYPE "ChannelAccountStatus" AS ENUM ('CONNECTED', 'DISCONNECTED', 'ERROR');
CREATE TYPE "ListingStatus" AS ENUM ('DRAFT', 'QUEUED', 'SYNCING', 'PENDING_REVIEW', 'LIVE', 'REJECTED', 'FAILED');
CREATE TYPE "SyncJobType" AS ENUM ('CREATE', 'UPDATE', 'PRICE', 'INVENTORY', 'DELETE', 'FULL_SYNC', 'FETCH_ORDERS');
CREATE TYPE "SyncJobStatus" AS ENUM ('PENDING', 'PROCESSING', 'COMPLETED', 'FAILED', 'CANCELLED');
CREATE TYPE "LogLevel" AS ENUM ('INFO', 'WARN', 'ERROR');
CREATE TYPE "OrderStatus" AS ENUM ('PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED');
CREATE TYPE "PaymentStatus" AS ENUM ('UNPAID', 'PAID', 'REFUNDED', 'FAILED');
CREATE TYPE "ImportJobStatus" AS ENUM ('PENDING', 'VALIDATED', 'COMPLETED', 'FAILED');
CREATE TYPE "AIContentStatus" AS ENUM ('PENDING', 'ACCEPTED', 'REJECTED', 'EDITED');

CREATE TABLE "User" (
  "id" TEXT PRIMARY KEY,
  "email" TEXT NOT NULL UNIQUE,
  "passwordHash" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  "deletedAt" TIMESTAMP(3)
);

CREATE TABLE "Organization" (
  "id" TEXT PRIMARY KEY,
  "name" TEXT NOT NULL,
  "slug" TEXT NOT NULL UNIQUE,
  "plan" TEXT NOT NULL DEFAULT 'PRO_MVP',
  "syncIntervalMinutes" INTEGER NOT NULL DEFAULT 30,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  "deletedAt" TIMESTAMP(3)
);

CREATE TABLE "Role" (
  "id" TEXT PRIMARY KEY,
  "name" "RoleName" NOT NULL UNIQUE,
  "description" TEXT
);

CREATE TABLE "Permission" (
  "id" TEXT PRIMARY KEY,
  "code" TEXT NOT NULL UNIQUE,
  "description" TEXT
);

CREATE TABLE "RolePermission" (
  "roleId" TEXT NOT NULL REFERENCES "Role"("id") ON DELETE CASCADE,
  "permissionId" TEXT NOT NULL REFERENCES "Permission"("id") ON DELETE CASCADE,
  PRIMARY KEY ("roleId", "permissionId")
);

CREATE TABLE "OrganizationMember" (
  "id" TEXT PRIMARY KEY,
  "userId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,
  "organizationId" TEXT NOT NULL REFERENCES "Organization"("id") ON DELETE CASCADE,
  "roleId" TEXT NOT NULL REFERENCES "Role"("id") ON DELETE RESTRICT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  UNIQUE ("userId", "organizationId")
);

CREATE TABLE "PasswordResetToken" (
  "id" TEXT PRIMARY KEY,
  "userId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,
  "tokenHash" TEXT NOT NULL UNIQUE,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "usedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE "Category" (
  "id" TEXT PRIMARY KEY,
  "slug" TEXT NOT NULL UNIQUE,
  "nameFa" TEXT NOT NULL,
  "nameEn" TEXT NOT NULL,
  "parentId" TEXT REFERENCES "Category"("id") ON DELETE SET NULL
);

CREATE TABLE "Product" (
  "id" TEXT PRIMARY KEY,
  "organizationId" TEXT NOT NULL REFERENCES "Organization"("id") ON DELETE CASCADE,
  "sku" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "description" TEXT NOT NULL,
  "price" DECIMAL(18,2) NOT NULL,
  "originalPrice" DECIMAL(18,2),
  "inventoryQuantity" INTEGER NOT NULL DEFAULT 0,
  "categoryId" TEXT NOT NULL DEFAULT 'cat-digital' REFERENCES "Category"("id") ON DELETE RESTRICT,
  "status" "ProductStatus" NOT NULL DEFAULT 'ACTIVE',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  "deletedAt" TIMESTAMP(3),
  UNIQUE ("organizationId", "sku")
);

CREATE TABLE "ProductImage" (
  "id" TEXT PRIMARY KEY,
  "productId" TEXT NOT NULL REFERENCES "Product"("id") ON DELETE CASCADE,
  "key" TEXT NOT NULL,
  "url" TEXT NOT NULL,
  "order" INTEGER NOT NULL DEFAULT 0,
  "isPrimary" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE "ProductAttribute" (
  "id" TEXT PRIMARY KEY,
  "productId" TEXT NOT NULL REFERENCES "Product"("id") ON DELETE CASCADE,
  "name" TEXT NOT NULL,
  "value" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE "MarketplaceConnection" (
  "id" TEXT PRIMARY KEY,
  "organizationId" TEXT NOT NULL REFERENCES "Organization"("id") ON DELETE CASCADE,
  "provider" "ChannelType" NOT NULL,
  "status" "ChannelAccountStatus" NOT NULL DEFAULT 'CONNECTED',
  "encryptedCredentials" TEXT NOT NULL,
  "lastSyncedAt" TIMESTAMP(3),
  "lastError" TEXT,
  "metadata" TEXT,
  "connectedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  UNIQUE ("organizationId", "provider")
);

CREATE TABLE "MarketplaceProductMapping" (
  "id" TEXT PRIMARY KEY,
  "productId" TEXT NOT NULL REFERENCES "Product"("id") ON DELETE CASCADE,
  "connectionId" TEXT REFERENCES "MarketplaceConnection"("id") ON DELETE SET NULL,
  "provider" "ChannelType" NOT NULL,
  "externalId" TEXT,
  "status" "ListingStatus" NOT NULL DEFAULT 'DRAFT',
  "externalPrice" DECIMAL(18,2),
  "lastSyncedAt" TIMESTAMP(3),
  "lastError" TEXT,
  "rejectionReason" TEXT,
  "expiresAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  UNIQUE ("productId", "provider")
);

CREATE TABLE "Customer" (
  "id" TEXT PRIMARY KEY,
  "organizationId" TEXT NOT NULL REFERENCES "Organization"("id") ON DELETE CASCADE,
  "name" TEXT NOT NULL,
  "phone" TEXT NOT NULL,
  "email" TEXT,
  "city" TEXT NOT NULL DEFAULT 'تهران',
  "address" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL
);

CREATE TABLE "Order" (
  "id" TEXT PRIMARY KEY,
  "organizationId" TEXT NOT NULL REFERENCES "Organization"("id") ON DELETE CASCADE,
  "customerId" TEXT NOT NULL REFERENCES "Customer"("id") ON DELETE RESTRICT,
  "orderNumber" TEXT NOT NULL,
  "sourceProvider" "ChannelType" NOT NULL DEFAULT 'MANUAL',
  "externalOrderId" TEXT,
  "status" "OrderStatus" NOT NULL DEFAULT 'PENDING',
  "paymentStatus" "PaymentStatus" NOT NULL DEFAULT 'UNPAID',
  "totalAmount" DECIMAL(18,2) NOT NULL,
  "shippingMethod" TEXT NOT NULL DEFAULT 'پست پیشتاز',
  "trackingCode" TEXT,
  "shippingAddress" TEXT NOT NULL,
  "notes" TEXT,
  "orderedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  UNIQUE ("organizationId", "orderNumber")
);

CREATE TABLE "OrderItem" (
  "id" TEXT PRIMARY KEY,
  "orderId" TEXT NOT NULL REFERENCES "Order"("id") ON DELETE CASCADE,
  "productId" TEXT REFERENCES "Product"("id") ON DELETE SET NULL,
  "sku" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "quantity" INTEGER NOT NULL,
  "unitPrice" DECIMAL(18,2) NOT NULL,
  "totalPrice" DECIMAL(18,2) NOT NULL
);

CREATE TABLE "SyncJob" (
  "id" TEXT PRIMARY KEY,
  "organizationId" TEXT NOT NULL REFERENCES "Organization"("id") ON DELETE CASCADE,
  "connectionId" TEXT REFERENCES "MarketplaceConnection"("id") ON DELETE SET NULL,
  "mappingId" TEXT REFERENCES "MarketplaceProductMapping"("id") ON DELETE CASCADE,
  "provider" "ChannelType" NOT NULL,
  "operation" "SyncJobType" NOT NULL,
  "status" "SyncJobStatus" NOT NULL DEFAULT 'PENDING',
  "payload" TEXT NOT NULL,
  "retryCount" INTEGER NOT NULL DEFAULT 0,
  "maxRetries" INTEGER NOT NULL DEFAULT 3,
  "idempotencyKey" TEXT NOT NULL UNIQUE,
  "errorMessage" TEXT,
  "result" TEXT,
  "startedAt" TIMESTAMP(3),
  "completedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL
);

CREATE TABLE "SyncLog" (
  "id" TEXT PRIMARY KEY,
  "syncJobId" TEXT REFERENCES "SyncJob"("id") ON DELETE CASCADE,
  "mappingId" TEXT REFERENCES "MarketplaceProductMapping"("id") ON DELETE CASCADE,
  "level" "LogLevel" NOT NULL DEFAULT 'INFO',
  "message" TEXT NOT NULL,
  "meta" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE "ActivityLog" (
  "id" TEXT PRIMARY KEY,
  "organizationId" TEXT NOT NULL REFERENCES "Organization"("id") ON DELETE CASCADE,
  "actorId" TEXT REFERENCES "User"("id") ON DELETE SET NULL,
  "actorEmail" TEXT,
  "action" TEXT NOT NULL,
  "resource" TEXT NOT NULL,
  "resourceId" TEXT,
  "result" TEXT NOT NULL DEFAULT 'SUCCESS',
  "ipAddress" TEXT,
  "metadata" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE "ImportJob" (
  "id" TEXT PRIMARY KEY,
  "organizationId" TEXT NOT NULL REFERENCES "Organization"("id") ON DELETE CASCADE,
  "userId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,
  "filename" TEXT NOT NULL,
  "format" TEXT NOT NULL,
  "status" "ImportJobStatus" NOT NULL DEFAULT 'PENDING',
  "totalRows" INTEGER NOT NULL DEFAULT 0,
  "validRows" INTEGER NOT NULL DEFAULT 0,
  "importedRows" INTEGER NOT NULL DEFAULT 0,
  "failedRows" INTEGER NOT NULL DEFAULT 0,
  "errorsJson" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "completedAt" TIMESTAMP(3)
);

CREATE TABLE "AIContentGeneration" (
  "id" TEXT PRIMARY KEY,
  "organizationId" TEXT NOT NULL REFERENCES "Organization"("id") ON DELETE CASCADE,
  "userId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,
  "productId" TEXT REFERENCES "Product"("id") ON DELETE SET NULL,
  "providerMode" TEXT NOT NULL DEFAULT 'DEMO',
  "taskType" TEXT NOT NULL,
  "promptInput" TEXT NOT NULL,
  "generatedOutputJson" TEXT NOT NULL,
  "status" "AIContentStatus" NOT NULL DEFAULT 'PENDING',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL
);

CREATE INDEX "Product_organizationId_idx" ON "Product"("organizationId");
CREATE INDEX "Product_status_idx" ON "Product"("status");
CREATE INDEX "Order_organizationId_idx" ON "Order"("organizationId");
CREATE INDEX "Order_status_idx" ON "Order"("status");
CREATE INDEX "SyncJob_organizationId_idx" ON "SyncJob"("organizationId");
CREATE INDEX "SyncJob_status_idx" ON "SyncJob"("status");
CREATE INDEX "ActivityLog_organizationId_idx" ON "ActivityLog"("organizationId");
CREATE INDEX "ActivityLog_createdAt_idx" ON "ActivityLog"("createdAt");
