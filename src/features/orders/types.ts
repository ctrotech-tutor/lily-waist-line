/**
 * Serializable order read-model types shared by queries, pages and
 * components (Decimals → numbers, Dates → ISO strings at the boundary).
 */
export interface OrderItemSummary {
  id: string;
  productId: string;
  variantId: string;
  productName: string;
  size: string;
  compressionLevel: string;
  color: string | null;
  sku: string;
  quantity: number;
  unitPrice: number;
  discountAmount: number;
}

export interface ShipmentSummary {
  id: string;
  carrier: string;
  trackingNumber: string | null;
  trackingUrl: string | null;
  status: string;
  estimatedDelivery: string | null;
  shippedAt: string | null;
  deliveredAt: string | null;
  createdAt: string;
}

export interface OrderSummary {
  id: string;
  orderNumber: string;
  createdAt: string;
  paymentStatus: string;
  fulfillmentStatus: string;
  paymentMethod: string;
  total: number;
  currency: string;
  itemCount: number;
  items: OrderItemSummary[];
  shipments: ShipmentSummary[];
}

export interface OrderDetail extends OrderSummary {
  userId: string;
  subtotal: number;
  shippingFee: number;
  taxAmount: number;
  discountAmount: number;
  bundleDiscountAmount: number;
  loyaltyDiscountAmount: number;
  loyaltyPointsRedeemed: number;
  couponCode: string | null;
  paymentRecipient: string | null;
  paymentUrl: string | null;
  paidAt: string | null;
  fulfilledAt: string | null;
  shipping: {
    firstName: string;
    lastName: string;
    company: string | null;
    addressLine1: string;
    addressLine2: string | null;
    city: string;
    state: string;
    postalCode: string;
    country: string;
    phone: string | null;
  };
}

export interface AdminOrderSummary extends OrderSummary {
  user: {
    id: string;
    fullName: string;
    email: string;
  };
}
