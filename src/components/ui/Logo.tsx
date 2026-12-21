import Image from "next/image";
import { APP_NAME } from "@/config/app";

const SIZES = {
  sm: { icon: 20, text: "text-lg" },
  md: { icon: 28, text: "text-2xl" },
  lg: { icon: 48, text: "text-5xl" },
} as const;

/** Logo provisoire d'Arthur (deux mains, public/logo-main.png) + nom de l'application, tiré de APP_NAME. */
export function Logo({ size = "md" }: { size?: keyof typeof SIZES }) {
  const s = SIZES[size];
  return (
    <span className="inline-flex items-center gap-2 font-extrabold tracking-tight text-ink-900">
      <Image src="/logo-main.png" alt="" width={s.icon} height={s.icon} aria-hidden="true" />
      <span className={s.text}>{APP_NAME}</span>
    </span>
  );
}
