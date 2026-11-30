import { relations, sql } from "drizzle-orm";
import { boolean, check, index, integer, pgEnum, pgTable, text, uuid } from "drizzle-orm/pg-core";
import { MODIFIER_KINDS } from "../../../lib/modifier-kinds";
import { id, imageColumns, isActive, money, sortOrder, timestamps, translations } from "./_shared";

export const modifierKind = pgEnum("modifier_kind", MODIFIER_KINDS);

export const category = pgTable("category", {
  id: id(),
  name: text("name").notNull(),
  description: text("description"),
  translations: translations<"name" | "description">(),
  ...imageColumns(),
  sortOrder: sortOrder(),
  isActive: isActive(),
  ...timestamps(),
});

export const product = pgTable(
  "product",
  {
    id: id(),
    categoryId: uuid("category_id")
      .notNull()
      .references(() => category.id, { onDelete: "restrict" }),
    name: text("name").notNull(),
    description: text("description"),
    translations: translations<"name" | "description">(),
    basePrice: money("base_price"),
    ...imageColumns(),
    isAvailable: boolean("is_available").notNull().default(true),
    sortOrder: sortOrder(),
    isActive: isActive(),
    ...timestamps(),
  },
  (t) => [
    index("product_category_available_idx").on(t.categoryId, t.isAvailable),
    check("product_base_price_positive", sql`${t.basePrice} >= 0`),
  ],
);

/** Reusable option library: "Sauces", "Extras", "Gratiné"... */
export const modifierGroup = pgTable("modifier_group", {
  id: id(),
  /** What staff call it ("Sauces"): the order message and dashboard read it. */
  name: text("name").notNull(),
  /** The question a customer reads over the group, in an included or a paid section; the name when empty. */
  includedTitle: text("included_title"),
  paidTitle: text("paid_title"),
  translations: translations<"name" | "includedTitle" | "paidTitle">(),
  kind: modifierKind("kind").notNull(),
  sortOrder: sortOrder(),
  isActive: isActive(),
  ...timestamps(),
});

export const modifierOption = pgTable(
  "modifier_option",
  {
    id: id(),
    groupId: uuid("group_id")
      .notNull()
      .references(() => modifierGroup.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    translations: translations<"name">(),
    price: money("price"),
    isAvailable: boolean("is_available").notNull().default(true),
    sortOrder: sortOrder(),
    ...timestamps(),
  },
  (t) => [
    index("modifier_option_group_idx").on(t.groupId),
    check("modifier_option_price_positive", sql`${t.price} >= 0`),
  ],
);

/** How a group is offered on one product: its picks are either included (free) or paid at each option's price. */
export const productModifierSection = pgTable(
  "product_modifier_section",
  {
    id: id(),
    productId: uuid("product_id")
      .notNull()
      .references(() => product.id, { onDelete: "cascade" }),
    groupId: uuid("group_id")
      .notNull()
      .references(() => modifierGroup.id, { onDelete: "restrict" }),
    /** This product's own title for the section; null inherits the group's title for its type. */
    label: text("label"),
    translations: translations<"label">(),
    minSelect: integer("min_select").notNull().default(0),
    maxSelect: integer("max_select").notNull().default(1),
    included: boolean("included").notNull().default(false),
    maxPerOption: integer("max_per_option").notNull().default(1),
    sortOrder: sortOrder(),
  },
  (t) => [
    index("pms_product_idx").on(t.productId),
    check(
      "pms_bounds",
      sql`${t.minSelect} >= 0 AND ${t.maxSelect} >= 1 AND ${t.minSelect} <= ${t.maxSelect} AND ${t.maxPerOption} >= 1`,
    ),
  ],
);

export const categoryRelations = relations(category, ({ many }) => ({ products: many(product) }));

export const productRelations = relations(product, ({ one, many }) => ({
  category: one(category, { fields: [product.categoryId], references: [category.id] }),
  sections: many(productModifierSection),
}));

export const modifierGroupRelations = relations(modifierGroup, ({ many }) => ({
  options: many(modifierOption),
}));

export const modifierOptionRelations = relations(modifierOption, ({ one }) => ({
  group: one(modifierGroup, { fields: [modifierOption.groupId], references: [modifierGroup.id] }),
}));

export const productModifierSectionRelations = relations(productModifierSection, ({ one }) => ({
  product: one(product, { fields: [productModifierSection.productId], references: [product.id] }),
  group: one(modifierGroup, { fields: [productModifierSection.groupId], references: [modifierGroup.id] }),
}));
