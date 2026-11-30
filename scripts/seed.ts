/**
 * Idempotent seed:
 *  - ensures an admin account exists (ADMIN_EMAIL / ADMIN_PASSWORD)
 *  - inserts a sample menu when the catalog is empty (skip with SEED_SAMPLE_MENU=0)
 */
import { randomUUID } from "node:crypto";
import { hashPassword } from "better-auth/crypto";
import { eq } from "drizzle-orm";
import { createDb, type Db } from "../src/server/db/client";
import type { ModifierKind } from "../src/lib/modifier-kinds";
import * as s from "../src/server/db/schema";

const { DATABASE_URL, ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_NAME = "Admin", SEED_SAMPLE_MENU = "1" } = process.env;
if (!DATABASE_URL) throw new Error("DATABASE_URL is required");

const { db, pool } = createDb(DATABASE_URL);

async function seedAdmin() {
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD) return console.log("· ADMIN_EMAIL/ADMIN_PASSWORD not set, skipping admin");
  if (ADMIN_PASSWORD.length < 12) throw new Error("ADMIN_PASSWORD must be at least 12 characters");
  const email = ADMIN_EMAIL.toLowerCase();

  const existing = await db.query.user.findFirst({ where: eq(s.user.email, email) });
  if (existing) {
    await db.update(s.user).set({ role: "admin" }).where(eq(s.user.id, existing.id));
    return console.log(`✓ admin ${email} exists (role ensured)`);
  }

  const id = randomUUID();
  await db.transaction(async (tx) => {
    await tx.insert(s.user).values({ id, email, name: ADMIN_NAME, role: "admin", emailVerified: true });
    await tx.insert(s.account).values({
      id: randomUUID(),
      userId: id,
      accountId: id,
      providerId: "credential",
      password: await hashPassword(ADMIN_PASSWORD),
    });
  });
  console.log(`✓ admin ${email} created`);
}

const MAD = (v: number) => Math.round(v * 100);

/** `titles`: what customers read over the group in an included and in a paid section (the name when absent). */
async function group(db: Db, name: string, kind: ModifierKind, options: [string, number][], titles: { included?: string; paid?: string } = {}) {
  const [g] = await db
    .insert(s.modifierGroup)
    .values({ name, kind, includedTitle: titles.included ?? null, paidTitle: titles.paid ?? null })
    .returning();
  await db.insert(s.modifierOption).values(options.map(([n, p], i) => ({ groupId: g.id, name: n, price: MAD(p), sortOrder: i })));
  return g.id;
}

async function seedMenu() {
  if (SEED_SAMPLE_MENU === "0") return;
  if (await db.query.category.findFirst()) return console.log("· catalog not empty, skipping sample menu");

  const [tacos, burgers, sides, drinks] = await db
    .insert(s.category)
    .values([
      { name: "Tacos", sortOrder: 0 },
      { name: "Burgers", sortOrder: 1 },
      { name: "Accompagnements", sortOrder: 2 },
      { name: "Boissons", sortOrder: 3 },
    ])
    .returning();

  const sauces = await group(db, "Sauces", "sauce", [["Algérienne", 5], ["Samouraï", 5], ["Biggy", 5], ["Blanche", 5], ["Harissa", 5]], {
    included: "Choisissez vos sauces",
    paid: "Des sauces en plus ?",
  });
  const extras = await group(db, "Suppléments", "extra", [["Bacon", 10], ["Cheddar", 6], ["Oeuf", 5], ["Frites dedans", 8]], {
    paid: "Envie de suppléments ?",
  });
  const gratine = await group(db, "Gratiné", "option", [["Cheddar", 10], ["Mozzarella", 10], ["Raclette", 15]], { paid: "Gratiner votre tacos ?" });
  const size = await group(db, "Taille", "option", [["M", 0], ["L", 15], ["XL", 30]], { paid: "Quelle taille ?" });

  const products = await db
    .insert(s.product)
    .values([
      { categoryId: tacos.id, name: "Tacos Poulet", basePrice: MAD(45), description: "Poulet mariné, frites, sauce fromagère" },
      { categoryId: tacos.id, name: "Tacos Viande Hachée", basePrice: MAD(50) },
      { categoryId: burgers.id, name: "Cheese Burger", basePrice: MAD(40) },
      { categoryId: drinks.id, name: "Coca-Cola 33cl", basePrice: MAD(12) },
      { categoryId: drinks.id, name: "Eau 50cl", basePrice: MAD(6) },
      { categoryId: tacos.id, name: "Tacos Mixte", basePrice: MAD(55), description: "Poulet et viande hachée, frites, sauce fromagère" },
      { categoryId: burgers.id, name: "Double Cheese", basePrice: MAD(55), description: "Deux steaks, double cheddar, oignons" },
      { categoryId: burgers.id, name: "Chicken Burger", basePrice: MAD(45), description: "Poulet croustillant, salade, sauce blanche" },
      { categoryId: sides.id, name: "Frites", basePrice: MAD(15) },
      { categoryId: sides.id, name: "Nuggets x6", basePrice: MAD(25) },
      { categoryId: drinks.id, name: "Jus d'orange", basePrice: MAD(15), description: "Pressé minute" },
    ])
    .returning();
  const [poulet, viande, burger, coca, eau, mixte, doubleCheese, chicken] = products;

  // Sections take their group's title; one has a product-specific title of its own.
  const tacosSections = (productId: string) => [
    { productId, groupId: size, minSelect: 1, maxSelect: 1, included: false, sortOrder: 0 },
    { productId, groupId: sauces, label: "Vos sauces (2 incluses)", minSelect: 0, maxSelect: 2, included: true, sortOrder: 1 },
    { productId, groupId: sauces, minSelect: 0, maxSelect: 3, included: false, sortOrder: 2 },
    { productId, groupId: gratine, minSelect: 0, maxSelect: 1, included: false, sortOrder: 3 },
    { productId, groupId: extras, minSelect: 0, maxSelect: 5, included: false, maxPerOption: 2, sortOrder: 4 },
  ];
  await db.insert(s.productModifierSection).values([
    ...tacosSections(poulet.id),
    ...tacosSections(viande.id),
    ...tacosSections(mixte.id),
    ...[burger, doubleCheese, chicken].flatMap(({ id: productId }) => [
      { productId, groupId: sauces, minSelect: 0, maxSelect: 1, included: true, sortOrder: 0 },
      { productId, groupId: extras, minSelect: 0, maxSelect: 4, included: false, sortOrder: 1 },
    ]),
  ]);

  const [menu] = await db
    .insert(s.deal)
    .values({ name: "Menu Tacos", discountPercent: 15, description: "1 tacos + 1 boisson" })
    .returning();
  const [main, drink] = await db
    .insert(s.dealSlot)
    .values([
      { dealId: menu.id, name: "Votre tacos", sortOrder: 0 },
      { dealId: menu.id, name: "Votre boisson", sortOrder: 1 },
    ])
    .returning();
  await db.insert(s.dealSlotProduct).values([
    { slotId: main.id, productId: poulet.id },
    { slotId: main.id, productId: viande.id },
    { slotId: drink.id, productId: coca.id },
    { slotId: drink.id, productId: eau.id },
  ]);
  console.log("✓ sample menu inserted (photos: pnpm db:sample-images)");
}

seedAdmin()
  .then(seedMenu)
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
