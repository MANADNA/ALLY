import type { ReactNode } from "react";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { POST_KIND_LABELS, formatCount } from "@/lib/organizations/content";
import type { OrganizationPost } from "@/lib/organizations/posts";
import { formatDate } from "./ContributionTable";

/** Publication d’une association : actualité, résultat (avec chiffre d’impact) ou message à la communauté. */
export function PostCard({ post, organizationName, footer }: { post: OrganizationPost; organizationName?: string; footer?: ReactNode }) {
  return (
    <Card className="flex flex-col gap-3 overflow-hidden p-0">
      {post.image_url && (
        // eslint-disable-next-line @next/next/no-img-element -- images externes choisies par l’association
        <img src={post.image_url} alt="" className="h-40 w-full object-cover" />
      )}
      <div className="flex flex-col gap-2 px-5 pt-4 pb-5">
        <div className="flex flex-wrap items-center gap-2 text-xs text-ink-500">
          <Badge tone={post.kind === "result" ? "success" : post.kind === "message" ? "neutral" : "brand"}>{POST_KIND_LABELS[post.kind]}</Badge>
          {organizationName && <span className="font-semibold text-ink-700">{organizationName}</span>}
          <span>{formatDate(post.created_at)}</span>
          {post.project_title && <span>· {post.project_title}</span>}
        </div>
        <h3 className="font-bold leading-snug text-ink-900">{post.title}</h3>
        {post.impact_value !== null && post.impact_unit && (
          <p className="text-2xl font-extrabold text-brand-600">{formatCount(post.impact_value)} <span className="text-base font-bold text-ink-700">{post.impact_unit}</span></p>
        )}
        {post.body && <p className="line-clamp-6 whitespace-pre-line text-sm text-ink-700">{post.body}</p>}
        {footer}
      </div>
    </Card>
  );
}
