import { notFound } from "next/navigation";
import { APP_NAME } from "@/config/app";
import type { PublicPayment } from "@/lib/encashments/queries";
import { donationPresetsCents } from "@/lib/encashments/schema";
import { PaymentPreview } from "./PaymentPreview";

export function PaymentPage({ payment, source, publicId }: { payment: PublicPayment | null; source: "lien" | "magasin"; publicId: string }) {
  if (!payment) notFound();
  const presets = donationPresetsCents(payment.requestAmountCents !== null ? "free_amount" : "product");
  return <PaymentPreview payment={payment} presets={presets} appName={APP_NAME} source={source} publicId={publicId} />;
}
