import { redirect } from "next/navigation";

import { ROUTES } from "@/lib/config/routes";

/** Legacy /address path (pre-rebuild) - canonical location is /account/addresses. */
export default function LegacyAddressPage() {
  redirect(ROUTES.ADDRESSES);
}
