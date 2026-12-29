/**
 * Serializable review read-model shapes shared by queries (server),
 * components (client), and pages.
 */
export interface ReviewItem {
  id: string;
  authorName: string;
  rating: number;
  title: string | null;
  body: string;
  sizePurchased: string | null;
  verifiedPurchase: boolean;
  createdAt: string;
}

/** What the product page needs to decide which review UI to show. */
export interface ReviewEligibility {
  /** Signed-in customer with a paid order containing this product. */
  canReview: boolean;
  /** The paid order that qualifies them, when canReview is true. */
  orderId: string | null;
  /** Size from that order, for display in the form. */
  sizePurchased: string | null;
  /** The customer's existing review (to edit), if any. */
  existingReview: ReviewItem | null;
}

export const NO_ELIGIBILITY: ReviewEligibility = {
  canReview: false,
  orderId: null,
  sizePurchased: null,
  existingReview: null,
};
