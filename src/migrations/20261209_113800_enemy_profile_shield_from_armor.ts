import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE "enemy_profiles_rels" DROP CONSTRAINT "enemy_profiles_rels_armors_fk";
    DROP INDEX "enemy_profiles_rels_armors_id_idx";
    ALTER TABLE "enemy_profiles_rels" DROP COLUMN "armors_id";
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE "enemy_profiles_rels" ADD COLUMN "armors_id" integer;
    ALTER TABLE "enemy_profiles_rels" ADD CONSTRAINT "enemy_profiles_rels_armors_fk" FOREIGN KEY ("armors_id") REFERENCES "public"."armors"("id") ON DELETE cascade ON UPDATE no action;
    CREATE INDEX "enemy_profiles_rels_armors_id_idx" ON "enemy_profiles_rels" USING btree ("armors_id");
  `)
}