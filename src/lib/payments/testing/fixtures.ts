import type { FrozenCheckout } from "../transaction";

// Le premier paiement de test réel : 500 € d'œuvre, 10 % pour l'ONG, 20 € de don, 2 € de contribution.
export const CHECKOUT_522: FrozenCheckout = {
  id: "chk_1", status: "open", currency: "eur", price_cents: 50000, ngo_share_bps: 1000,
  professional_contribution_cents: 0, free_donation_cents: 2000, platform_tip_cents: 200,
  gross_cents: 52200, ngo_total_cents: 7000, professional_net_cents: 45000,
  commission_bps: 0, contribution_mode: "deducted_from_professional", stripe_fee_bearer: "platform",
};
