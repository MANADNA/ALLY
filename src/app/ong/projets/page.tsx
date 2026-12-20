import { Suspense } from "react";
import { EmptyState, SectionTitle } from "@/components/dashboard/EmptyState";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { formatCents } from "@/lib/money/parse";
import { requireOrganizationMember } from "@/lib/organizations/membership";
import { listPosts, listProjects, type OrganizationProject } from "@/lib/organizations/posts";
import { setProjectStatus } from "../actions";
import { PostForm, ProjectForm } from "../_components/Forms";
import { PostList } from "../_components/PostList";
import { Loading, NoOrganization, PageHeader } from "../_components/Shared";

async function Projects() {
  const { org } = await requireOrganizationMember();
  if (!org) return <NoOrganization />;
  const [projects, posts] = await Promise.all([
    listProjects([org.id], { publicOnly: true }),
    listPosts([org.id], { publicOnly: true, kinds: ["news", "message"] }),
  ]);
  return (
    <>
      <PageHeader title="Projets et communauté" />
      <section className="flex flex-col gap-3">
        <SectionTitle>Vos projets</SectionTitle>
        {projects.length === 0 ? (
          <EmptyState title="Aucun projet publié">Présentez ce que financent les dons : vos soutiens le verront sur votre fiche et dans leur espace.</EmptyState>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">{projects.map((p) => <ProjectCard key={p.id} project={p} />)}</div>
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <h2 className="mb-4 text-lg font-bold">Nouveau projet</h2>
          <ProjectForm />
        </Card>
        <Card>
          <h2 className="mb-1 text-lg font-bold">Communiquer avec la communauté</h2>
          <p className="mb-4 text-sm text-ink-500">Une actualité ou un message de remerciement, envoyé dans l’espace de chaque personne qui vous a soutenu.</p>
          <PostForm kinds={["news", "message"]} projects={projects.filter((p) => p.status === "active").map((p) => ({ id: p.id, title: p.title }))} />
        </Card>
      </div>

      <section className="flex flex-col gap-3">
        <SectionTitle>Actualités et messages publiés</SectionTitle>
        <PostList posts={posts} emptyTitle="Rien de publié pour l’instant" emptyText="Vos actualités apparaîtront ici, sur votre fiche publique et chez vos soutiens." />
      </section>
    </>
  );
}

function ProjectCard({ project: p }: { project: OrganizationProject }) {
  return (
    <Card className="flex flex-col gap-3 overflow-hidden p-0">
      {p.image_url && (
        // eslint-disable-next-line @next/next/no-img-element -- image externe choisie par l’association
        <img src={p.image_url} alt="" className="h-36 w-full object-cover" />
      )}
      <div className="flex flex-1 flex-col gap-2 px-5 pt-4 pb-5">
        <div className="flex items-center gap-2">
          <Badge tone={p.status === "completed" ? "success" : "brand"}>{p.status === "completed" ? "Terminé" : "En cours"}</Badge>
          {p.goal_cents && <span className="text-xs font-semibold text-ink-500">Objectif {formatCents(p.goal_cents)}</span>}
        </div>
        <h3 className="font-bold text-ink-900">{p.title}</h3>
        {p.summary && <p className="line-clamp-4 whitespace-pre-line text-sm text-ink-700">{p.summary}</p>}
        <div className="mt-auto flex flex-wrap gap-3 pt-2 text-xs font-semibold">
          <StatusButton id={p.id} status={p.status === "completed" ? "active" : "completed"} label={p.status === "completed" ? "Rouvrir" : "Marquer comme terminé"} />
          <StatusButton id={p.id} status="archived" label="Archiver" muted />
        </div>
      </div>
    </Card>
  );
}

function StatusButton({ id, status, label, muted }: { id: string; status: string; label: string; muted?: boolean }) {
  return (
    <form action={setProjectStatus}>
      <input type="hidden" name="projectId" value={id} />
      <input type="hidden" name="status" value={status} />
      <button type="submit" className={muted ? "text-ink-500 underline" : "text-brand-600 underline"}>{label}</button>
    </form>
  );
}

export default function ProjectsPage() {
  return <main className="flex max-w-5xl flex-col gap-6"><Suspense fallback={<Loading />}><Projects /></Suspense></main>;
}
