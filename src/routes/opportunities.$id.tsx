import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Bookmark, BookmarkCheck, CalendarDays, MapPin, Building2 } from "lucide-react";
import { toast } from "sonner";

import { SiteHeader } from "@/components/SiteHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { opportunityQuery, savedQuery, typeLabel } from "@/lib/opportunities";

export const Route = createFileRoute("/opportunities/$id")({
  head: () => ({
    meta: [
      { title: "Opportunity details — OpportunityHub" },
      {
        name: "description",
        content:
          "Full details for this student opportunity: role, company, location, compensation, deadline and how to apply.",
      },
      { property: "og:title", content: "Opportunity details — OpportunityHub" },
      {
        property: "og:description",
        content: "Role, company, location, compensation and deadline for this student opportunity.",
      },
    ],
  }),
  component: OpportunityDetail,
  errorComponent: () => (
    <div className="p-12 text-center text-sm text-muted-foreground">
      We couldn&apos;t load this opportunity.
    </div>
  ),
  notFoundComponent: () => (
    <div className="p-12 text-center text-sm text-muted-foreground">Opportunity not found.</div>
  ),
});

function OpportunityDetail() {
  const { id } = Route.useParams();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { data: o, isLoading } = useQuery(opportunityQuery(id));
  const { data: saved } = useQuery(savedQuery(user?.id));
  const isSaved = saved?.includes(id);

  async function toggleSave() {
    if (!user) return toast.error("Sign in to save opportunities");
    if (isSaved) {
      await supabase
        .from("saved_opportunities")
        .delete()
        .eq("opportunity_id", id)
        .eq("user_id", user.id);
    } else {
      await supabase.from("saved_opportunities").insert({ opportunity_id: id, user_id: user.id });
    }
    queryClient.invalidateQueries({ queryKey: ["saved"] });
  }

  async function apply() {
    if (!user) return toast.error("Sign in to track your application");
    const { error } = await supabase
      .from("applications")
      .upsert({ opportunity_id: id, user_id: user.id }, { onConflict: "user_id,opportunity_id" });
    if (error) return toast.error(error.message);
    toast.success("Added to your applications");
    queryClient.invalidateQueries({ queryKey: ["applications"] });
    if (o?.apply_url) window.open(o.apply_url, "_blank", "noopener");
  }

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main className="mx-auto w-full max-w-3xl px-5 py-10">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" /> Back to discover
        </Link>

        {isLoading && <Skeleton className="mt-8 h-72 rounded-2xl" />}

        {!isLoading && !o && (
          <p className="mt-10 text-sm text-muted-foreground">This opportunity no longer exists.</p>
        )}

        {o && (
          <article className="mt-6 rounded-2xl border border-border bg-card p-6 shadow-soft md:p-8">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="secondary" className="rounded-full">
                {typeLabel(o.type)}
              </Badge>
              {o.is_featured && (
                <Badge className="rounded-full bg-accent text-accent-foreground hover:bg-accent">
                  Featured
                </Badge>
              )}
            </div>

            <h1 className="mt-4 text-3xl font-semibold">{o.title}</h1>

            <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <Building2 className="h-4 w-4" /> {o.company}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-4 w-4" /> {o.is_remote ? "Remote" : o.location}
              </span>
              {o.deadline && (
                <span className="inline-flex items-center gap-1.5">
                  <CalendarDays className="h-4 w-4" /> Apply by{" "}
                  {new Date(o.deadline).toLocaleDateString()}
                </span>
              )}
            </div>

            {o.compensation && (
              <p className="mt-4 text-lg font-semibold text-primary">{o.compensation}</p>
            )}

            <p className="mt-6 leading-relaxed whitespace-pre-line text-foreground/90">
              {o.description}
            </p>

            {o.tags.length > 0 && (
              <div className="mt-6 flex flex-wrap gap-1.5">
                {o.tags.map((t) => (
                  <span
                    key={t}
                    className="rounded-full border border-border bg-muted px-3 py-1 text-xs text-muted-foreground"
                  >
                    {t}
                  </span>
                ))}
              </div>
            )}

            <div className="mt-8 flex flex-wrap gap-3">
              <Button onClick={apply} size="lg">
                Apply &amp; track
              </Button>
              <Button variant="outline" size="lg" onClick={toggleSave}>
                {isSaved ? (
                  <>
                    <BookmarkCheck className="mr-2 h-4 w-4" /> Saved
                  </>
                ) : (
                  <>
                    <Bookmark className="mr-2 h-4 w-4" /> Save
                  </>
                )}
              </Button>
            </div>
          </article>
        )}
      </main>
    </div>
  );
}
