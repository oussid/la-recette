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

async function group(db: Db, name: string, kind: ModifierKind, options: [string, number][]) {
  const [g] = await db.insert(s.modifierGroup).values({ name, kind }).returning();
  await db.insert(s.modifierOption).values(options.map(([n, p], i) => ({ groupId: g.id, name: n, price: MAD(p), sortOrder: i })));
  return g.id;
}

async function seedMenu() {
  if (SEED_SAMPLE_MENU === "0") return;
  if (await db.query.category.findFirst()) return console.log("· catalog not empty, skipping sample menu");

  const [tacos, burgers, sides, drinks] = await db
    .insert(s.category)
    .values([
      { name: "Tacos", slug: "tacos", sortOrder: 0 },
      { name: "Burgers", slug: "burgers", sortOrder: 1 },
      { name: "Accompagnements", slug: "accompagnements", sortOrder: 2 },
      { name: "Boissons", slug: "boissons", sortOrder: 3 },
    ])
    .returning();

  const sauces = await group(db, "Sauces", "sauce", [["Algérienne", 5], ["Samouraï", 5], ["Biggy", 5], ["Blanche", 5], ["Harissa", 5]]);
  const extras = await group(db, "Suppléments", "extra", [["Bacon", 10], ["Cheddar", 6], ["Oeuf", 5], ["Frites dedans", 8]]);
  const gratine = await group(db, "Gratiné", "option", [["Cheddar", 10], ["Mozzarella", 10], ["Raclette", 15]]);
  const size = await group(db, "Taille", "option", [["M", 0], ["L", 15], ["XL", 30]]);

  const products = await db
    .insert(s.product)
    .values([
      { categoryId: tacos.id, name: "Tacos Poulet", slug: "tacos-poulet", basePrice: MAD(45), description: "Poulet mariné, frites, sauce fromagère" },
      { categoryId: tacos.id, name: "Tacos Viande Hachée", slug: "tacos-viande-hachee", basePrice: MAD(50) },
      { categoryId: burgers.id, name: "Cheese Burger", slug: "cheese-burger", basePrice: MAD(40) },
      { categoryId: drinks.id, name: "Coca-Cola 33cl", slug: "coca-cola", basePrice: MAD(12) },
      { categoryId: drinks.id, name: "Eau 50cl", slug: "eau", basePrice: MAD(6) },
      { categoryId: tacos.id, name: "Tacos Mixte", slug: "tacos-mixte", basePrice: MAD(55), description: "Poulet et viande hachée, frites, sauce fromagère" },
      { categoryId: burgers.id, name: "Double Cheese", slug: "double-cheese", basePrice: MAD(55), description: "Deux steaks, double cheddar, oignons" },
      { categoryId: burgers.id, name: "Chicken Burger", slug: "chicken-burger", basePrice: MAD(45), description: "Poulet croustillant, salade, sauce blanche" },
      { categoryId: sides.id, name: "Frites", slug: "frites", basePrice: MAD(15) },
      { categoryId: sides.id, name: "Nuggets x6", slug: "nuggets", basePrice: MAD(25) },
      { categoryId: drinks.id, name: "Jus d'orange", slug: "jus-orange", basePrice: MAD(15), description: "Pressé minute" },
    ])
    .returning();
  const [poulet, viande, burger, coca, eau, mixte, doubleCheese, chicken] = products;

  const tacosSections = (productId: string) => [
    { productId, groupId: size, label: "Taille", minSelect: 1, maxSelect: 1, freeQuantity: 0, sortOrder: 0 },
    { productId, groupId: sauces, label: "Vos sauces (2 incluses)", minSelect: 0, maxSelect: 2, freeQuantity: 2, sortOrder: 1 },
    { productId, groupId: sauces, label: "Sauces en plus", minSelect: 0, maxSelect: 3, freeQuantity: 0, sortOrder: 2 },
    { productId, groupId: gratine, label: "Gratiné", minSelect: 0, maxSelect: 1, freeQuantity: 0, sortOrder: 3 },
    { productId, groupId: extras, label: "Suppléments", minSelect: 0, maxSelect: 5, freeQuantity: 0, maxPerOption: 2, sortOrder: 4 },
  ];
  await db.insert(s.productModifierSection).values([
    ...tacosSections(poulet.id),
    ...tacosSections(viande.id),
    ...tacosSections(mixte.id),
    ...[burger, doubleCheese, chicken].flatMap(({ id: productId }) => [
      { productId, groupId: sauces, label: "Votre sauce (1 incluse)", minSelect: 0, maxSelect: 1, freeQuantity: 1, sortOrder: 0 },
      { productId, groupId: extras, label: "Suppléments", minSelect: 0, maxSelect: 4, freeQuantity: 0, sortOrder: 1 },
    ]),
  ]);

  const [menu] = await db
    .insert(s.deal)
    .values({ name: "Menu Tacos", slug: "menu-tacos", price: MAD(59), description: "1 tacos + 1 boisson" })
    .returning();
  const [main, drink] = await db
    .insert(s.dealSlot)
    .values([
      { dealId: menu.id, name: "Votre tacos", sortOrder: 0 },
      { dealId: menu.id, name: "Votre boisson", sortOrder: 1 },
    ])
    .returning();
  await db.insert(s.dealSlotProduct).values([
    { slotId: main.id, productId: poulet.id, extraPrice: 0 },
    { slotId: main.id, productId: viande.id, extraPrice: MAD(5) },
    { slotId: drink.id, productId: coca.id, extraPrice: 0 },
    { slotId: drink.id, productId: eau.id, extraPrice: 0 },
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
