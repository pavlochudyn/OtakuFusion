ALTER TABLE "User" ADD COLUMN "alertsEnabled" BOOLEAN NOT NULL DEFAULT true;
CREATE TABLE "AnimeSubscription" (
 "userId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
 "animeId" INTEGER NOT NULL,
 "since" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 PRIMARY KEY ("userId","animeId")
);
CREATE TABLE "EpisodeNotice" (
 "id" TEXT PRIMARY KEY,
 "userId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
 "animeId" INTEGER NOT NULL,
 "episode" INTEGER NOT NULL,
 "title" TEXT NOT NULL,
 "airedAt" TIMESTAMP(3) NOT NULL,
 "read" BOOLEAN NOT NULL DEFAULT false
);
CREATE UNIQUE INDEX "EpisodeNotice_userId_animeId_episode_key" ON "EpisodeNotice"("userId","animeId","episode");
CREATE INDEX "EpisodeNotice_userId_airedAt_idx" ON "EpisodeNotice"("userId","airedAt");