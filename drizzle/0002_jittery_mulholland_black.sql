CREATE TABLE "malaysia_products" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"image" text DEFAULT '' NOT NULL,
	"price_sen" integer NOT NULL,
	"active" boolean DEFAULT true NOT NULL
);
