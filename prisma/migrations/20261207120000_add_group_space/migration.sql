-- CreateTable
CREATE TABLE "group_messages" (
    "id" UUID NOT NULL,
    "group_type" TEXT NOT NULL,
    "group_id" UUID NOT NULL,
    "sender_id" UUID NOT NULL,
    "content" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "group_messages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "group_resources" (
    "id" UUID NOT NULL,
    "group_type" TEXT NOT NULL,
    "group_id" UUID NOT NULL,
    "added_by" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "description" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "group_resources_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "group_messages_group_type_group_id_created_at_idx" ON "group_messages"("group_type", "group_id", "created_at");

-- CreateIndex
CREATE INDEX "group_resources_group_type_group_id_created_at_idx" ON "group_resources"("group_type", "group_id", "created_at");

-- AddForeignKey
ALTER TABLE "group_messages" ADD CONSTRAINT "group_messages_sender_id_fkey" FOREIGN KEY ("sender_id") REFERENCES "profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "group_resources" ADD CONSTRAINT "group_resources_added_by_fkey" FOREIGN KEY ("added_by") REFERENCES "profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;
