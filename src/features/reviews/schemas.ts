import { z } from "zod";

/** Customer-submitted product review (validated again server-side). */
export const submitReviewSchema = z.object({
  productId: z.string().min(1, "Product is required"),
  rating: z.number().int().min(1, "Please choose a star rating").max(5),
  title: z.string().trim().max(120).optional(),
  body: z
    .string()
    .trim()
    .min(10, "Please write at least a sentence about the fit and feel")
    .max(2000),
  sizePurchased: z.string().trim().max(16).nullable().optional(),
});

export type SubmitReviewInput = z.infer<typeof submitReviewSchema>;
