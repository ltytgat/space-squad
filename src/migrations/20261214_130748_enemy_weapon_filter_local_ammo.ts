import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enemy_profile_weapon_category" AS ENUM('fusil-assaut', 'shotgun', 'sniper', 'pistolet', 'melee', 'lourde');
  CREATE TYPE "public"."enemy_profile_damage_type" AS ENUM('cinetique', 'thermique', 'plasma');
  CREATE TABLE "enemy_profiles_equipement_par_rang_categories_armes" (
  	"order" integer NOT NULL,
  	"parent_id" varchar NOT NULL,
  	"value" "enemy_profile_weapon_category",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "enemy_profiles_equipement_par_rang_types_degats" (
  	"order" integer NOT NULL,
  	"parent_id" varchar NOT NULL,
  	"value" "enemy_profile_damage_type",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  ALTER TABLE "enemy_profiles_rels" DROP CONSTRAINT "enemy_profiles_rels_weapons_fk";
  
  DROP INDEX "enemy_profiles_rels_weapons_id_idx";
  ALTER TABLE "enemy_profiles_equipement_par_rang_categories_armes" ADD CONSTRAINT "enemy_profiles_equipement_par_rang_categories_armes_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."enemy_profiles_equipement_par_rang"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "enemy_profiles_equipement_par_rang_types_degats" ADD CONSTRAINT "enemy_profiles_equipement_par_rang_types_degats_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."enemy_profiles_equipement_par_rang"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "enemy_profiles_equipement_par_rang_categories_armes_order_idx" ON "enemy_profiles_equipement_par_rang_categories_armes" USING btree ("order");
  CREATE INDEX "enemy_profiles_equipement_par_rang_categories_armes_parent_idx" ON "enemy_profiles_equipement_par_rang_categories_armes" USING btree ("parent_id");
  CREATE INDEX "enemy_profiles_equipement_par_rang_types_degats_order_idx" ON "enemy_profiles_equipement_par_rang_types_degats" USING btree ("order");
  CREATE INDEX "enemy_profiles_equipement_par_rang_types_degats_parent_idx" ON "enemy_profiles_equipement_par_rang_types_degats" USING btree ("parent_id");
  ALTER TABLE "enemy_profiles_rels" DROP COLUMN "weapons_id";
  ALTER TABLE "enemies_armes" DROP COLUMN "chargeur_actuel";
  ALTER TABLE "enemies_armes" DROP COLUMN "chauffe";`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "enemy_profiles_equipement_par_rang_categories_armes" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "enemy_profiles_equipement_par_rang_types_degats" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "enemy_profiles_equipement_par_rang_categories_armes" CASCADE;
  DROP TABLE "enemy_profiles_equipement_par_rang_types_degats" CASCADE;
  ALTER TABLE "enemy_profiles_rels" ADD COLUMN "weapons_id" integer;
  ALTER TABLE "enemies_armes" ADD COLUMN "chargeur_actuel" numeric DEFAULT 0 NOT NULL;
  ALTER TABLE "enemies_armes" ADD COLUMN "chauffe" numeric DEFAULT 0 NOT NULL;
  ALTER TABLE "enemy_profiles_rels" ADD CONSTRAINT "enemy_profiles_rels_weapons_fk" FOREIGN KEY ("weapons_id") REFERENCES "public"."weapons"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "enemy_profiles_rels_weapons_id_idx" ON "enemy_profiles_rels" USING btree ("weapons_id");
  DROP TYPE "public"."enemy_profile_weapon_category";
  DROP TYPE "public"."enemy_profile_damage_type";`)
}
