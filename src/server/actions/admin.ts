"use server";

import { z } from "zod";
import { ORDER_STATUSES } from "@/lib/order-status";
import { uuid } from "@/lib/validators/common";
import {
  categoryInput,
  dealInput,
  modifierGroupInput,
  productInput,
  productReorderInput,
  reorderInput,
  visibilityInput,
} from "@/lib/validators/menu";
import { settingsInput } from "@/lib/validators/settings";
import { signUpload } from "@/server/cloudinary";
import { IMAGE_FOLDERS } from "@/server/cloudinary-params";
import { deleteCategory, reorderCategories, saveCategory } from "@/server/services/categories";
import { deleteDeal, saveDeal } from "@/server/services/deals";
import { deleteModifierGroup, saveModifierGroup } from "@/server/services/modifiers";
import { updateOrderStatus } from "@/server/services/orders";
import { deleteProduct, duplicateProduct, reorderProducts, saveProduct, setProductAvailability } from "@/server/services/products";
import { saveSettings } from "@/server/services/settings";
import { setIsActive } from "@/server/services/_helpers";
import { defineAction } from "./define-action";

// Every export here is admin-only; the role check lives in defineAction.

/** `{ id?: uuid, data }` → create when id is absent, update otherwise. */
const upsert = <S extends z.ZodType>(data: S) => z.object({ id: uuid.optional(), data });
const byId = z.object({ id: uuid });

/** Builds the save + delete action pair for a catalog entity. */
function crudActions<S extends z.ZodType, R>(
  name: string,
  schema: S,
  save: (id: string | null, input: z.output<S>) => Promise<R>,
  remove: (id: string) => Promise<void>,
) {
  return {
    save: defineAction({ name: `${name}.save`, access: "admin", schema: upsert(schema) }, (input) => {
      const { id, data } = input as { id?: string; data: z.output<S> };
      return save(id ?? null, data);
    },
    ),
    remove: defineAction({ name: `${name}.delete`, access: "admin", schema: byId }, ({ id }) => remove(id)),
  };
}

const categories = crudActions("category", categoryInput, saveCategory, deleteCategory);
const products = crudActions("product", productInput, saveProduct, deleteProduct);
const modifiers = crudActions("modifier", modifierGroupInput, saveModifierGroup, deleteModifierGroup);
const deals = crudActions("deal", dealInput, saveDeal, deleteDeal);

export const saveCategoryAction = categories.save;
export const deleteCategoryAction = categories.remove;
export const saveProductAction = products.save;
export const deleteProductAction = products.remove;
export const saveModifierGroupAction = modifiers.save;
export const deleteModifierGroupAction = modifiers.remove;
export const saveDealAction = deals.save;
export const deleteDealAction = deals.remove;

export const setProductAvailabilityAction = defineAction(
  { name: "product.availability", access: "admin", schema: z.object({ id: uuid, isAvailable: z.boolean() }) },
  ({ id, isAvailable }) => setProductAvailability(id, isAvailable),
);

/** Copies a product, hidden from the menu; returns the copy's id. */
export const duplicateProductAction = defineAction(
  { name: "product.duplicate", access: "admin", rateLimitPerMinute: 30, schema: byId },
  ({ id }) => duplicateProduct(id),
);

/** Shows or hides a category, product, deal or option group on the menu. */
export const setVisibilityAction = defineAction(
  { name: "catalog.visibility", access: "admin", schema: visibilityInput },
  ({ entity, id, isActive }) => setIsActive(entity, id, isActive),
);

/** Puts the menu's categories in a new order. */
export const reorderCategoriesAction = defineAction(
  { name: "category.reorder", access: "admin", rateLimitPerMinute: 60, schema: reorderInput },
  ({ ids }) => reorderCategories(ids),
);

/** Puts one category's products in a new order. */
export const reorderProductsAction = defineAction(
  { name: "product.reorder", access: "admin", rateLimitPerMinute: 60, schema: productReorderInput },
  ({ categoryId, ids }) => reorderProducts(categoryId, ids),
);

export const updateOrderStatusAction = defineAction(
  { name: "order.status", access: "admin", schema: z.object({ id: uuid, status: z.enum(ORDER_STATUSES) }) },
  ({ id, status }) => updateOrderStatus(id, status),
);

export const saveSettingsAction = defineAction({ name: "settings.save", access: "admin", schema: settingsInput }, saveSettings);

export const getUploadSignatureAction = defineAction(
  {
    name: "upload.sign",
    access: "admin",
    rateLimitPerMinute: 30,
    schema: z.object({ folder: z.enum(IMAGE_FOLDERS) }),
  },
  async ({ folder }) => signUpload(folder),
);
