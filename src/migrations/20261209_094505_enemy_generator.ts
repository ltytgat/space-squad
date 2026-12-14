import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enemy_specialization_attribute" AS ENUM('force', 'habilite', 'connaissances', 'culture', 'anticipation', 'perception');
  CREATE TYPE "public"."enemy_specialization_skill" AS ENUM('Chasseur', 'Bombardier', 'Poids Lourds', 'Transport de Troupes', 'Canonnier', 'Médecine de terrain', 'Concentration', 'Mécanicien', 'Stabilisation', 'Assaut', 'Sniper', 'Shotgun', 'Grenadier', 'Combat rapproché', 'Analyse', 'Réactivité', 'Furtivité', 'Diplomate', 'Culture');
  CREATE TYPE "public"."enemy_profile_species" AS ENUM('Humain', 'Strani', 'Vada');
  CREATE TYPE "public"."enemy_sheet_skill" AS ENUM('Chasseur', 'Bombardier', 'Poids Lourds', 'Transport de Troupes', 'Canonnier', 'Médecine de terrain', 'Concentration', 'Mécanicien', 'Stabilisation', 'Assaut', 'Sniper', 'Shotgun', 'Grenadier', 'Combat rapproché', 'Analyse', 'Réactivité', 'Furtivité', 'Diplomate', 'Culture');
  CREATE TYPE "public"."enemy_weapon_slot" AS ENUM('principale', 'secondaire');
  CREATE TYPE "public"."enemy_sheet_origin" AS ENUM('Humain', 'Strani', 'Vada');
  CREATE TABLE "enemy_specializations_priorite_caracteristiques" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"caracteristique" "enemy_specialization_attribute" NOT NULL
  );
  
  CREATE TABLE "enemy_specializations_priorite_competences" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"competence" "enemy_specialization_skill" NOT NULL
  );
  
  CREATE TABLE "enemy_specializations" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"nom" varchar NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "enemy_profiles_especes_autorisees" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enemy_profile_species",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "enemy_profiles_equipement_par_rang" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"rang_min" numeric NOT NULL,
  	"rang_max" numeric NOT NULL
  );
  
  CREATE TABLE "enemy_profiles" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"nom" varchar NOT NULL,
  	"type" varchar NOT NULL,
  	"specialisation_id" integer NOT NULL,
  	"actif" boolean DEFAULT true,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "enemy_profiles_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"weapons_id" integer,
  	"armor_sets_id" integer,
  	"armors_id" integer
  );
  
  CREATE TABLE "enemies_competences" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"competence" "enemy_sheet_skill" NOT NULL,
  	"valeur" numeric NOT NULL
  );
  
  CREATE TABLE "enemies_armes" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"emplacement" "enemy_weapon_slot" NOT NULL,
  	"snapshot" jsonb NOT NULL,
  	"chargeur_actuel" numeric NOT NULL,
  	"chauffe" numeric NOT NULL
  );
  
  CREATE TABLE "enemies" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"owner_id" integer NOT NULL,
  	"nom" varchar NOT NULL,
  	"profil_nom" varchar NOT NULL,
  	"type" varchar NOT NULL,
  	"specialisation" varchar NOT NULL,
  	"rang" numeric NOT NULL,
  	"origine" "enemy_sheet_origin" NOT NULL,
  	"pb_maximum" numeric NOT NULL,
  	"points_de_rang" numeric NOT NULL,
  	"points_de_competence" numeric NOT NULL,
  	"bonus_points_de_blessures" numeric NOT NULL,
  	"force" numeric NOT NULL,
  	"habilite" numeric NOT NULL,
  	"connaissances" numeric NOT NULL,
  	"culture" numeric NOT NULL,
  	"anticipation" numeric NOT NULL,
  	"perception" numeric NOT NULL,
  	"equipement" jsonb NOT NULL,
  	"notes" varchar,
  	"masque" boolean DEFAULT false,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "enemy_specializations_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "enemy_profiles_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "enemies_id" integer;
  ALTER TABLE "enemy_specializations_priorite_caracteristiques" ADD CONSTRAINT "enemy_specializations_priorite_caracteristiques_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."enemy_specializations"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "enemy_specializations_priorite_competences" ADD CONSTRAINT "enemy_specializations_priorite_competences_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."enemy_specializations"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "enemy_profiles_especes_autorisees" ADD CONSTRAINT "enemy_profiles_especes_autorisees_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."enemy_profiles"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "enemy_profiles_equipement_par_rang" ADD CONSTRAINT "enemy_profiles_equipement_par_rang_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."enemy_profiles"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "enemy_profiles" ADD CONSTRAINT "enemy_profiles_specialisation_id_enemy_specializations_id_fk" FOREIGN KEY ("specialisation_id") REFERENCES "public"."enemy_specializations"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "enemy_profiles_rels" ADD CONSTRAINT "enemy_profiles_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."enemy_profiles"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "enemy_profiles_rels" ADD CONSTRAINT "enemy_profiles_rels_weapons_fk" FOREIGN KEY ("weapons_id") REFERENCES "public"."weapons"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "enemy_profiles_rels" ADD CONSTRAINT "enemy_profiles_rels_armor_sets_fk" FOREIGN KEY ("armor_sets_id") REFERENCES "public"."armor_sets"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "enemy_profiles_rels" ADD CONSTRAINT "enemy_profiles_rels_armors_fk" FOREIGN KEY ("armors_id") REFERENCES "public"."armors"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "enemies_competences" ADD CONSTRAINT "enemies_competences_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."enemies"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "enemies_armes" ADD CONSTRAINT "enemies_armes_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."enemies"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "enemies" ADD CONSTRAINT "enemies_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "enemy_specializations_priorite_caracteristiques_order_idx" ON "enemy_specializations_priorite_caracteristiques" USING btree ("_order");
  CREATE INDEX "enemy_specializations_priorite_caracteristiques_parent_id_idx" ON "enemy_specializations_priorite_caracteristiques" USING btree ("_parent_id");
  CREATE INDEX "enemy_specializations_priorite_competences_order_idx" ON "enemy_specializations_priorite_competences" USING btree ("_order");
  CREATE INDEX "enemy_specializations_priorite_competences_parent_id_idx" ON "enemy_specializations_priorite_competences" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "enemy_specializations_nom_idx" ON "enemy_specializations" USING btree ("nom");
  CREATE INDEX "enemy_specializations_updated_at_idx" ON "enemy_specializations" USING btree ("updated_at");
  CREATE INDEX "enemy_specializations_created_at_idx" ON "enemy_specializations" USING btree ("created_at");
  CREATE INDEX "enemy_profiles_especes_autorisees_order_idx" ON "enemy_profiles_especes_autorisees" USING btree ("order");
  CREATE INDEX "enemy_profiles_especes_autorisees_parent_idx" ON "enemy_profiles_especes_autorisees" USING btree ("parent_id");
  CREATE INDEX "enemy_profiles_equipement_par_rang_order_idx" ON "enemy_profiles_equipement_par_rang" USING btree ("_order");
  CREATE INDEX "enemy_profiles_equipement_par_rang_parent_id_idx" ON "enemy_profiles_equipement_par_rang" USING btree ("_parent_id");
  CREATE INDEX "enemy_profiles_specialisation_idx" ON "enemy_profiles" USING btree ("specialisation_id");
  CREATE INDEX "enemy_profiles_updated_at_idx" ON "enemy_profiles" USING btree ("updated_at");
  CREATE INDEX "enemy_profiles_created_at_idx" ON "enemy_profiles" USING btree ("created_at");
  CREATE INDEX "enemy_profiles_rels_order_idx" ON "enemy_profiles_rels" USING btree ("order");
  CREATE INDEX "enemy_profiles_rels_parent_idx" ON "enemy_profiles_rels" USING btree ("parent_id");
  CREATE INDEX "enemy_profiles_rels_path_idx" ON "enemy_profiles_rels" USING btree ("path");
  CREATE INDEX "enemy_profiles_rels_weapons_id_idx" ON "enemy_profiles_rels" USING btree ("weapons_id");
  CREATE INDEX "enemy_profiles_rels_armor_sets_id_idx" ON "enemy_profiles_rels" USING btree ("armor_sets_id");
  CREATE INDEX "enemy_profiles_rels_armors_id_idx" ON "enemy_profiles_rels" USING btree ("armors_id");
  CREATE INDEX "enemies_competences_order_idx" ON "enemies_competences" USING btree ("_order");
  CREATE INDEX "enemies_competences_parent_id_idx" ON "enemies_competences" USING btree ("_parent_id");
  CREATE INDEX "enemies_armes_order_idx" ON "enemies_armes" USING btree ("_order");
  CREATE INDEX "enemies_armes_parent_id_idx" ON "enemies_armes" USING btree ("_parent_id");
  CREATE INDEX "enemies_owner_idx" ON "enemies" USING btree ("owner_id");
  CREATE INDEX "enemies_updated_at_idx" ON "enemies" USING btree ("updated_at");
  CREATE INDEX "enemies_created_at_idx" ON "enemies" USING btree ("created_at");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_enemy_specializations_fk" FOREIGN KEY ("enemy_specializations_id") REFERENCES "public"."enemy_specializations"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_enemy_profiles_fk" FOREIGN KEY ("enemy_profiles_id") REFERENCES "public"."enemy_profiles"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_enemies_fk" FOREIGN KEY ("enemies_id") REFERENCES "public"."enemies"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_enemy_specializations_id_idx" ON "payload_locked_documents_rels" USING btree ("enemy_specializations_id");
  CREATE INDEX "payload_locked_documents_rels_enemy_profiles_id_idx" ON "payload_locked_documents_rels" USING btree ("enemy_profiles_id");
  CREATE INDEX "payload_locked_documents_rels_enemies_id_idx" ON "payload_locked_documents_rels" USING btree ("enemies_id");`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE "enemy_specializations_priorite_caracteristiques" DISABLE ROW LEVEL SECURITY;
    ALTER TABLE "enemy_specializations_priorite_competences" DISABLE ROW LEVEL SECURITY;
    ALTER TABLE "enemy_specializations" DISABLE ROW LEVEL SECURITY;
    ALTER TABLE "enemy_profiles_especes_autorisees" DISABLE ROW LEVEL SECURITY;
    ALTER TABLE "enemy_profiles_equipement_par_rang" DISABLE ROW LEVEL SECURITY;
    ALTER TABLE "enemy_profiles" DISABLE ROW LEVEL SECURITY;
    ALTER TABLE "enemy_profiles_rels" DISABLE ROW LEVEL SECURITY;
    ALTER TABLE "enemies_competences" DISABLE ROW LEVEL SECURITY;
    ALTER TABLE "enemies_armes" DISABLE ROW LEVEL SECURITY;
    ALTER TABLE "enemies" DISABLE ROW LEVEL SECURITY;

    ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_enemy_specializations_fk";
    ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_enemy_profiles_fk";
    ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_enemies_fk";
    DROP INDEX "payload_locked_documents_rels_enemy_specializations_id_idx";
    DROP INDEX "payload_locked_documents_rels_enemy_profiles_id_idx";
    DROP INDEX "payload_locked_documents_rels_enemies_id_idx";
    ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "enemy_specializations_id";
    ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "enemy_profiles_id";
    ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "enemies_id";

    DROP TABLE "enemy_specializations_priorite_caracteristiques";
    DROP TABLE "enemy_specializations_priorite_competences";
    DROP TABLE "enemy_profiles_especes_autorisees";
    DROP TABLE "enemy_profiles_equipement_par_rang";
    DROP TABLE "enemy_profiles_rels";
    DROP TABLE "enemies_competences";
    DROP TABLE "enemies_armes";
    DROP TABLE "enemy_profiles";
    DROP TABLE "enemies";
    DROP TABLE "enemy_specializations";

    DROP TYPE "public"."enemy_specialization_attribute";
    DROP TYPE "public"."enemy_specialization_skill";
    DROP TYPE "public"."enemy_profile_species";
    DROP TYPE "public"."enemy_sheet_skill";
    DROP TYPE "public"."enemy_weapon_slot";
    DROP TYPE "public"."enemy_sheet_origin";`)
}
