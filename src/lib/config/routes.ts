/**
 * Central route table + access policy, consumed by middleware and guards.
 * Keep this the single source of truth - never hard-code paths elsewhere.
 */
export const ROUTES = {
  HOME: "/",
  SHOP: "/shop",
  PRODUCT: "/product",
  CART: "/cart",
  CHECKOUT: "/checkout",
  WISHLIST: "/wishlist",
  ORDERS: "/orders",
  ORDER: "/order",
  ACCOUNT: "/account",
  ADDRESSES: "/account/addresses",
  LOYALTY: "/account/loyalty",
  /** Legacy path - redirects to ADDRESSES. */
  ADDRESS: "/address",
  ABOUT: "/about",
  CONTACT: "/contact",
  SHIPPING: "/shipping",
  RETURNS: "/returns",
  SIZE_GUIDE: "/size-guide",
  FAQ: "/faq",
  COLLECTIONS: "/collections",
  FIT_FINDER: "/fit-finder",
  JOURNAL: "/journal",
  GALLERY: "/gallery",
  PRIVACY: "/privacy",
  TERMS: "/terms",
  LOGIN: "/login",
  SIGNUP: "/signup",
  FORGOT_PASSWORD: "/forgot-password",
  RESET_PASSWORD: "/reset-password",
  VERIFY_EMAIL: "/verify-email",
  AUTH_CALLBACK: "/auth/callback",
  ADMIN: "/admin",
  ADMIN_ORDERS: "/admin/orders",
  ADMIN_PRODUCTS: "/admin/products",
  ADMIN_CUSTOMERS: "/admin/customers",
  ADMIN_SETTINGS: "/admin/settings",
  ADMIN_AUDIT_LOGS: "/admin/audit-logs",
  ADMIN_REVIEWS: "/admin/reviews",
  ADMIN_ANALYTICS: "/admin/analytics",
  ADMIN_BUNDLES: "/admin/bundles",
  ADMIN_POSTS: "/admin/posts",
  ADMIN_PHOTOS: "/admin/photos",
  ACCESS_DENIED: "/access-denied",
  API_WEBHOOKS: "/api/webhooks",
} as const;

export type RoutePath = (typeof ROUTES)[keyof typeof ROUTES];

export const ROUTE_BUILDERS = {
  product: (id: string, slug: string) => `/product/${id}/${slug}`,
  collection: (slug: string) => `/collections/${slug}`,
  journalPost: (slug: string) => `/journal/${slug}`,
  adminOrder: (orderId: string) => `/admin/orders/${orderId}`,
  adminCustomer: (customerId: string) => `/admin/customers/${customerId}`,
  orderConfirmation: (orderId: string) => `/order/confirmation/${orderId}`,
  orderPaymentProof: (orderId: string) => `/order/payment-proof/${orderId}`,
} as const;

/**
 * Access policy used by middleware (edge) and page guards (server).
 * - public:     reachable signed-out or in; session is still refreshed.
 * - guestOnly:  signed-out only; verified users bounce to HOME,
 *               unverified users bounce to VERIFY_EMAIL.
 * - user:       any authenticated, email-verified user (CUSTOMER or ADMIN).
 * - admin:      authenticated ADMINs (role re-checked server-side; the edge
 *               can only enforce "signed in + verified").
 */
export const ROUTE_ACCESS = {
  public: [
    ROUTES.HOME,
    ROUTES.SHOP,
    ROUTES.PRODUCT,
    ROUTES.ABOUT,
    ROUTES.CONTACT,
    ROUTES.SHIPPING,
    ROUTES.RETURNS,
    ROUTES.SIZE_GUIDE,
    ROUTES.FAQ,
    ROUTES.COLLECTIONS,
    ROUTES.FIT_FINDER,
    ROUTES.JOURNAL,
    ROUTES.GALLERY,
    ROUTES.PRIVACY,
    ROUTES.TERMS,
    ROUTES.VERIFY_EMAIL,
    ROUTES.AUTH_CALLBACK,
  ],
  guestOnly: [
    ROUTES.LOGIN,
    ROUTES.SIGNUP,
    ROUTES.FORGOT_PASSWORD,
    ROUTES.RESET_PASSWORD,
  ],
  user: [
    ROUTES.CART,
    ROUTES.CHECKOUT,
    ROUTES.ORDERS,
    ROUTES.ORDER,
    ROUTES.WISHLIST,
    ROUTES.ADDRESS,
    ROUTES.ACCOUNT,
  ],
  admin: [ROUTES.ADMIN],
} as const;

function matchesAny(pathname: string, prefixes: readonly string[]): boolean {
  return prefixes.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`),
  );
}

export const isPublicRoute = (pathname: string) =>
  matchesAny(pathname, ROUTE_ACCESS.public);

export const isGuestOnlyRoute = (pathname: string) =>
  (ROUTE_ACCESS.guestOnly as readonly string[]).includes(pathname);

export const isUserRoute = (pathname: string) =>
  matchesAny(pathname, ROUTE_ACCESS.user);

export const isAdminRoute = (pathname: string) =>
  matchesAny(pathname, ROUTE_ACCESS.admin);

export const isProtectedRoute = (pathname: string) =>
  isUserRoute(pathname) || isAdminRoute(pathname);
