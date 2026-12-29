/**
 * Orders feature barrel. Client components must import policy/types
 * from their source modules directly — this barrel also re-exports
 * server-only queries/actions for server-side consumers.
 */
export {
  VALID_TRANSITIONS,
  getNextFulfillmentStatuses,
  canTransitionFulfillment,
  canCustomerCancelOrder,
  canExpireUnpaidOrder,
  type FulfillmentStatus,
  type PaymentStatus,
  type OrderLifecycleLike,
} from "./policy";
export {
  createShippingAddressSnapshot,
  createOrderItemSnapshot,
  type ShippingAddressSnapshotInput,
  type OrderVariantSnapshotInput,
} from "./snapshots";
export type {
  OrderSummary,
  OrderDetail,
  OrderItemSummary,
  ShipmentSummary,
  AdminOrderSummary,
} from "./types";
export { getUserOrders, getOrderDetailForViewer } from "./queries";
export { cancelOrderAction } from "./actions-customer";
