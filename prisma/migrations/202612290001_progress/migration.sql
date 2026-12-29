CREATE TABLE "EpisodeProgress" (
 "userId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
 "animeId" TEXT NOT NULL,
 "episode" TEXT NOT NULL,
 "entry" JSONB,
 "completion" JSONB,
 "seconds" INTEGER NOT NULL DEFAULT 0,
 "updatedAt" TIMESTAMP(3) NOT NULL,
 PRIMARY KEY ("userId","animeId","episode")
);
CREATE INDEX "EpisodeProgress_userId_updatedAt_idx" ON "EpisodeProgress"("userId","updatedAt");