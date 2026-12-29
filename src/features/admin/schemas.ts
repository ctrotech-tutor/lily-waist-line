import { z } from "zod";

/**
 * Admin product + settings inputs. Product schemas adapted from the
 * legacy admin actions (sizes S/M/L/XL, compression LIGHT/MEDIUM/HIGH,
 * total-stock redistribution, per-size price overrides, image refs).
 */

export const PRODUCT_SIZES = ["S", "M", "L", "XL"] as const;
export const PRODUCT_COMPRESSIONS = ["LIGHT", "MEDIUM", "HIGH"] as const;
export const PRODUCT_STATUSES = ["DRAFT", "ACTIVE", "ARCHIVED"] as const;

const imageRefSchema = z.object({
  url: z.string().min(1),
  storagePath: z.string().min(1),
  sortOrder: z.number().int().min(0).default(0),
});

const variantPricesSchema = z.record(z.string(), z.number().min(0));

export const createProductSchema = z.object({
  name: z.string().trim().min(1, "Product name is required").max(200),
  shortDescription: z.string().trim().max(500).default(""),
  description: z.string().trim().max(10000).default(""),
  basePrice: z.number().min(0, "Price must be positive"),
  compareAtPrice: z.number().min(0).nullable().optional(),
  sizes: z.array(z.enum(PRODUCT_SIZES)).min(1, "At least one size is required"),
  compressionLevels: z
    .array(z.enum(PRODUCT_COMPRESSIONS))
    .min(1, "At least one compression level is required"),
  variantPrices: variantPricesSchema.optional(),
  stockQuantity: z.number().int().min(0).default(0),
  status: z.enum(PRODUCT_STATUSES).default("DRAFT"),
  mainImage: imageRefSchema.optional(),
  imageUrls: z.array(imageRefSchema).default([]),
  /** size → optional per-size image applied to every variant of that size */
  variantImages: z
    .record(z.string(), z.object({ url: z.string().min(1), storagePath: z.string().min(1) }))
    .optional(),
});

export type CreateProductInput = z.infer<typeof createProductSchema>;

export const updateProductSchema = z
  .object({
    productId: z.string().min(1),
    name: z.string().trim().min(1).max(200).optional(),
    shortDescription: z.string().trim().max(500).optional(),
    description: z.string().trim().max(10000).optional(),
    basePrice: z.number().min(0).optional(),
    compareAtPrice: z.number().min(0).nullable().optional(),
    status: z.enum(PRODUCT_STATUSES).optional(),
    sizes: z.array(z.enum(PRODUCT_SIZES)).min(1).optional(),
    compressionLevels: z.array(z.enum(PRODUCT_COMPRESSIONS)).min(1).optional(),
    stockQuantity: z.number().int().min(0).optional(),
    variantPrices: variantPricesSchema.optional(),
    mainImage: imageRefSchema.optional(),
    imageUrls: z.array(imageRefSchema).optional(),
    imageIdsToRemove: z.array(z.string()).optional(),
    /** size → image to set, or null to clear that size's variant images */
    variantImages: z
      .record(
        z.string(),
        z
          .object({
            url: z.string().min(1),
            storagePath: z.string().min(1),
            existing: z.boolean(),
          })
          .nullable(),
      )
      .optional(),
  })
  .refine((data) => (data.sizes === undefined) === (data.compressionLevels === undefined), {
    message: "Sizes and compression levels must be updated together",
    path: ["compressionLevels"],
  });

export type UpdateProductInput = z.infer<typeof updateProductSchema>;

export const deleteProductSchema = z.object({
  productId: z.string().min(1),
});

export const setProductStatusSchema = z.object({
  productId: z.string().min(1),
  status: z.enum(PRODUCT_STATUSES),
});

/** Payment-method settings (legacy update-payment-config semantics). */
export const updatePaymentConfigsSchema = z.object({
  cashAppEnabled: z.boolean(),
  cashAppHandle: z
    .string()
    .trim()
    .regex(/^\$[A-Za-z0-9_]{1,30}$/, "Cash App handles look like $YourStore")
    .or(z.literal(""))
    .optional(),
  paypalEnabled: z.boolean(),
  paypalEmail: z
    .string()
    .trim()
    .email("Enter a valid PayPal email")
    .or(z.literal(""))
    .optional(),
  paypalHandle: z
    .string()
    .trim()
    .regex(/^[A-Za-z0-9._-]{1,50}$/, "Invalid PayPal handle")
    .or(z.literal(""))
    .optional(),
});

export type UpdatePaymentConfigsInput = z.infer<typeof updatePaymentConfigsSchema>;

/** Typed-confirmation phrase required to clear all store data. */
export const CLEAR_DATA_CONFIRM_PHRASE = "DELETE ALL DATA";

export const clearAllDataSchema = z.object({
  confirmPhrase: z.literal(CLEAR_DATA_CONFIRM_PHRASE, {
    message: `Type ${CLEAR_DATA_CONFIRM_PHRASE} to confirm`,
  }),
});
