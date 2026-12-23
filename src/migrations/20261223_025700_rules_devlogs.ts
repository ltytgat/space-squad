import { MigrateDownArgs, MigrateUpArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    CREATE TYPE "public"."enum_rules_devlogs_changes_type" AS ENUM('ajout', 'modification', 'suppression');

    CREATE TABLE "rules_devlogs" (
      "id" serial PRIMARY KEY NOT NULL,
      "version" varchar NOT NULL,
      "tableau" varchar,
      "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
      "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
    );

    CREATE TABLE "rules_devlogs_changes" (
      "_order" integer NOT NULL,
      "_parent_id" integer NOT NULL,
      "id" varchar PRIMARY KEY NOT NULL,
      "title" varchar NOT NULL,
      "type" "enum_rules_devlogs_changes_type" NOT NULL,
      "description" varchar NOT NULL
    );

    ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "rules_devlogs_id" integer;

    ALTER TABLE "rules_devlogs_changes" ADD CONSTRAINT "rules_devlogs_changes_parent_id_fk"
      FOREIGN KEY ("_parent_id") REFERENCES "public"."rules_devlogs"("id") ON DELETE cascade ON UPDATE no action;
    ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_rules_devlogs_fk"
      FOREIGN KEY ("rules_devlogs_id") REFERENCES "public"."rules_devlogs"("id") ON DELETE cascade ON UPDATE no action;

    CREATE INDEX "rules_devlogs_changes_order_idx" ON "rules_devlogs_changes" USING btree ("_order");
    CREATE INDEX "rules_devlogs_changes_parent_id_idx" ON "rules_devlogs_changes" USING btree ("_parent_id");
    CREATE UNIQUE INDEX "rules_devlogs_version_idx" ON "rules_devlogs" USING btree ("version");
    CREATE INDEX "rules_devlogs_updated_at_idx" ON "rules_devlogs" USING btree ("updated_at");
    CREATE INDEX "rules_devlogs_created_at_idx" ON "rules_devlogs" USING btree ("created_at");
    CREATE INDEX "payload_locked_documents_rels_rules_devlogs_id_idx"
      ON "payload_locked_documents_rels" USING btree ("rules_devlogs_id");
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE "rules_devlogs_changes" DISABLE ROW LEVEL SECURITY;
    ALTER TABLE "rules_devlogs" DISABLE ROW LEVEL SECURITY;

    ALTER TABLE "payload_locked_documents_rels"
      DROP CONSTRAINT "payload_locked_documents_rels_rules_devlogs_fk";
    DROP INDEX "payload_locked_documents_rels_rules_devlogs_id_idx";
    ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "rules_devlogs_id";

    DROP TABLE "rules_devlogs_changes" CASCADE;
    DROP TABLE "rules_devlogs" CASCADE;
    DROP TYPE "public"."enum_rules_devlogs_changes_type";
  `)
}