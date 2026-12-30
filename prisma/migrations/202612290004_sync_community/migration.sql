-- AlterTable
ALTER TABLE "UserAnimeStatus" ADD COLUMN     "retryAt" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "ProgressReceipt" (
    "userId" TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ProgressReceipt_pkey" PRIMARY KEY ("userId","eventId")
);

-- CreateTable
CREATE TABLE "Discussion" (
    "id" TEXT NOT NULL,
    "animeId" TEXT NOT NULL,
    "owner" TEXT NOT NULL,
    "author" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "spoiler" BOOLEAN NOT NULL,
    "rating" INTEGER,
    "created" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "votes" JSONB NOT NULL DEFAULT '{}',

    CONSTRAINT "Discussion_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ProgressReceipt_createdAt_idx" ON "ProgressReceipt"("createdAt");

-- CreateIndex
CREATE INDEX "Discussion_animeId_created_id_idx" ON "Discussion"("animeId", "created", "id");

-- CreateIndex
CREATE INDEX "Discussion_owner_created_idx" ON "Discussion"("owner", "created");

-- CreateIndex
CREATE INDEX "Discussion_spoiler_created_idx" ON "Discussion"("spoiler", "created");

-- AddForeignKey
ALTER TABLE "ProgressReceipt" ADD CONSTRAINT "ProgressReceipt_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
