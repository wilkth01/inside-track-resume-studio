-- CreateTable
CREATE TABLE "SourceDocument" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "filename" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "original" BLOB NOT NULL,
    "pdf" BLOB,
    "conversion" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "SourceDocument_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Review" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "resumeId" TEXT,
    "sourceText" TEXT NOT NULL,
    "workingText" TEXT,
    "reviewType" TEXT NOT NULL,
    "industryListId" TEXT,
    "rubricVersionId" TEXT NOT NULL,
    "postingId" TEXT,
    "previousReviewId" TEXT,
    "documentId" TEXT,
    "docLayout" JSONB,
    "overallScore" INTEGER NOT NULL,
    "overallComment" TEXT NOT NULL DEFAULT '',
    "criterionScores" JSONB NOT NULL,
    "keywordReport" JSONB NOT NULL,
    "lineFeedback" JSONB NOT NULL,
    "deterministicChecks" JSONB NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Review_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Review_resumeId_fkey" FOREIGN KEY ("resumeId") REFERENCES "Resume" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Review_rubricVersionId_fkey" FOREIGN KEY ("rubricVersionId") REFERENCES "Rubric" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Review_postingId_fkey" FOREIGN KEY ("postingId") REFERENCES "JobPosting" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Review_documentId_fkey" FOREIGN KEY ("documentId") REFERENCES "SourceDocument" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_Review" ("createdAt", "criterionScores", "deterministicChecks", "id", "industryListId", "keywordReport", "lineFeedback", "overallComment", "overallScore", "postingId", "previousReviewId", "resumeId", "reviewType", "rubricVersionId", "sourceText", "userId", "workingText") SELECT "createdAt", "criterionScores", "deterministicChecks", "id", "industryListId", "keywordReport", "lineFeedback", "overallComment", "overallScore", "postingId", "previousReviewId", "resumeId", "reviewType", "rubricVersionId", "sourceText", "userId", "workingText" FROM "Review";
DROP TABLE "Review";
ALTER TABLE "new_Review" RENAME TO "Review";
CREATE TABLE "new_RubricCriterion" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "rubricId" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "weight" INTEGER NOT NULL,
    "category" TEXT NOT NULL DEFAULT 'GENERAL',
    "levels" JSONB NOT NULL,
    "order" INTEGER NOT NULL,
    CONSTRAINT "RubricCriterion_rubricId_fkey" FOREIGN KEY ("rubricId") REFERENCES "Rubric" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_RubricCriterion" ("description", "id", "key", "levels", "name", "order", "rubricId", "weight") SELECT "description", "id", "key", "levels", "name", "order", "rubricId", "weight" FROM "RubricCriterion";
DROP TABLE "RubricCriterion";
ALTER TABLE "new_RubricCriterion" RENAME TO "RubricCriterion";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- Put existing rubric criteria into score categories by key. Admins can change these in the rubric editor.
UPDATE "RubricCriterion" SET "category" = 'FORMATTING' WHERE "key" IN ('format', 'concision', 'citations');
UPDATE "RubricCriterion" SET "category" = 'CONTENT' WHERE "key" IN ('bullets', 'impact', 'skills', 'research');
