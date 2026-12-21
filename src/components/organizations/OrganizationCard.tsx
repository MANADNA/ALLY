import Link from "next/link";
import { Card } from "@/components/ui/Card";
import type { Category, OrganizationSummary } from "@/lib/organizations/queries";
import { causeIcon } from "@/lib/organizations/causes";
import { OrganizationBadges, TransparencyMeter } from "./OrganizationBadges";

export function OrganizationAvatar({ org, size = 48 }: { org: Pick<OrganizationSummary, "name" | "logo_url">; size?: number }) {
  if (org.logo_url) {
    // eslint-disable-next-line @next/next/no-img-element -- logos externes, dimensions inconnues
    return <img src={org.logo_url} alt="" width={size} height={size} className="rounded-xl object-cover" />;
  }
  const initials = org.name.replace(/\[.*?\]\s*/, "").split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("");
  return (
    <div style={{ width: size, height: size }}
      className="flex shrink-0 items-center justify-center rounded-xl bg-brand-50 font-bold text-brand-700">
      {initials || "♥"}
    </div>
  );
}

export function OrganizationCard({ org, categories }: { org: OrganizationSummary; categories: Category[] }) {
  const primary = org.categories.find((c) => c.is_primary) ?? org.categories[0];
  const cause = categories.find((c) => c.id === primary?.category_id);
  return (
    <Link href={`/associations/${org.slug}`} className="group block">
      <Card className="flex h-full flex-col gap-3 transition group-hover:-translate-y-0.5 group-hover:border-brand-300">
        <div className="flex items-start gap-3">
          <OrganizationAvatar org={org} />
          <div className="min-w-0">
            <h3 className="font-bold leading-tight text-ink-900">{org.name}</h3>
            {cause && (
              <p className="text-xs font-medium text-brand-600">
                <span aria-hidden="true">{causeIcon(cause.slug)}</span> {cause.name}
              </p>
            )}
          </div>
        </div>
        {org.description && <p className="line-clamp-3 text-sm text-ink-500">{org.description}</p>}
        <div className="mt-auto flex flex-col gap-2">
          <TransparencyMeter score={org.transparency_score} />
          <OrganizationBadges org={org} />
        </div>
      </Card>
    </Link>
  );
}
