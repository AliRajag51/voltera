/*
 * Public checkout entry point. Customers see /checkout; the handoff to the
 * native WooCommerce checkout stays server-side in /api/checkout.
 */
export { GET } from "@/app/api/checkout/route";
