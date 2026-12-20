import { EmptyState } from "@/components/dashboard/EmptyState";
import { PostCard } from "@/components/dashboard/PostCard";
import type { OrganizationPost } from "@/lib/organizations/posts";
import { withdrawPost } from "../actions";

/** Publications de l’association, avec bouton pour retirer (masquer) chacune. */
export function PostList({ posts, emptyTitle, emptyText }: { posts: OrganizationPost[]; emptyTitle: string; emptyText: string }) {
  const visible = posts.filter((p) => !p.hidden);
  if (visible.length === 0) return <EmptyState title={emptyTitle}>{emptyText}</EmptyState>;
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {visible.map((p) => (
        <PostCard key={p.id} post={p} footer={
          <form action={withdrawPost} className="pt-1">
            <input type="hidden" name="postId" value={p.id} />
            <button type="submit" className="text-xs font-semibold text-ink-500 underline hover:text-danger-700">Retirer cette publication</button>
          </form>
        } />
      ))}
    </div>
  );
}
