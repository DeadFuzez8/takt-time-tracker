CREATE TABLE "User" (
  "id" UUID PRIMARY KEY,
  "name" TEXT NOT NULL,
  "email" TEXT NOT NULL,
  "passwordHash" TEXT NOT NULL,
  "tokenVersion" INTEGER NOT NULL DEFAULT 0
);
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

CREATE TABLE "Project" (
  "id" UUID PRIMARY KEY,
  "userId" UUID NOT NULL REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "name" TEXT NOT NULL,
  "description" TEXT NOT NULL,
  "color" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE UNIQUE INDEX "Project_id_userId_key" ON "Project"("id", "userId");
CREATE INDEX "Project_userId_createdAt_idx" ON "Project"("userId", "createdAt");

CREATE TABLE "TimeEntry" (
  "id" UUID PRIMARY KEY,
  "userId" UUID NOT NULL REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "projectId" UUID NOT NULL,
  "description" TEXT NOT NULL,
  "startedAt" TIMESTAMP(3) NOT NULL,
  "resumedAt" TIMESTAMP(3),
  "stoppedAt" TIMESTAMP(3),
  "elapsedMs" BIGINT NOT NULL DEFAULT 0,
  "revision" INTEGER NOT NULL DEFAULT 0,
  CONSTRAINT "TimeEntry_projectId_userId_fkey" FOREIGN KEY ("projectId", "userId")
    REFERENCES "Project"("id", "userId") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "TimeEntry_userId_stoppedAt_startedAt_idx" ON "TimeEntry"("userId", "stoppedAt", "startedAt");
CREATE UNIQUE INDEX "TimeEntry_one_active_per_user" ON "TimeEntry"("userId") WHERE "stoppedAt" IS NULL;
