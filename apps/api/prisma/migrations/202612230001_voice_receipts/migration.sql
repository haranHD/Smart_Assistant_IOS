CREATE TABLE "voice_receipts" (
  "ownerId" TEXT NOT NULL,
  "requestId" UUID NOT NULL,
  "sessionId" UUID NOT NULL,
  "fingerprint" TEXT NOT NULL,
  "intent" TEXT NOT NULL,
  "recordId" UUID,
  "version" TIMESTAMPTZ(6),
  "state" TEXT NOT NULL,
  "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY ("ownerId", "requestId")
);
