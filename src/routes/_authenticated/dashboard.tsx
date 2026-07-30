import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";

import { SiteHeader } from "@/components/SiteHeader";
import { OpportunityCard } from "@/components/OpportunityCard";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { typeLabel, type Opportunity } from "@/lib/opportunities";

type SavedRow = { id: string; opportunity_id: string; opportunities: Opportunity | null };
type ApplicationRow = {
  id: string;
  status: string;
  created_at: string;
  opportunities: Opportunity | null;
};

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "My hub — saved opportunities & applications | OpportunityHub" },
      {
        name: "description",
        content:
          "Your personal hub: saved internships, jobs, freelance gigs and hackathons plus every application you are tracking.",
      },
      { property: "og:title", content: "My hub — OpportunityHub" },
      {
        property: "og:description",
        content: "Saved opportunities and tracked applications in one dashboard.",
      },
    ],
  }),
  component: Dashboard,
});

function Dashboard() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const saved = useQuery({
    queryKey: ["saved-full", user?.id],
    enabled: Boolean(user?.id),
    queryFn: async (): Promise<SavedRow[]> => {
      const { data, error } = await supabase
        .from("saved_opportunities")
        .select("id, opportunity_id, opportunities(*)")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as unknown as SavedRow[];
    },
  });

  const applications = useQuery({
    queryKey: ["applications", user?.id],
    enabled: Boolean(user?.id),
    queryFn: async (): Promise<ApplicationRow[]> => {
      const { data, error } = await supabase
        .from("applications")
        .select("id, status, created_at, opportunities(*)")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as unknown as ApplicationRow[];
    },
  });

  async function unsave(id: string) {
    if (!user) return;
    const { error } = await supabase
      .from("saved_opportunities")
      .delete()
      .eq("opportunity_id", id)
      .eq("user_id", user.id);
    if (error) return toast.error(error.message);
    queryClient.invalidateQueries({ queryKey: ["saved-full"] });
    queryClient.invalidateQueries({ queryKey: ["saved"] });
  }

  async function removeApplication(rowId: string) {
    const { error } = await supabase.from("applications").delete().eq("id", rowId);
    if (error) return toast.error(error.message);
    toast.success("Application removed");
    queryClient.invalidateQueries({ queryKey: ["applications"] });
  }

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl px-5 py-10">
        <h1 className="text-3xl font-semibold">My hub</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Everything you&apos;ve saved and every application you&apos;re tracking.
        </p>

        <Tabs defaultValue="saved" className="mt-8">
          <TabsList>
            <TabsTrigger value="saved">Saved ({saved.data?.length ?? 0})</TabsTrigger>
            <TabsTrigger value="applications">
              Applications ({applications.data?.length ?? 0})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="saved" className="mt-6">
            {saved.isLoading && (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {Array.from({ length: 3 }).map((_, i) => (
                  <Skeleton key={i} className="h-56 rounded-2xl" />
                ))}
              </div>
            )}
            {!saved.isLoading && (saved.data?.length ?? 0) === 0 && (
              <EmptyState
                title="Nothing saved yet"
                body="Bookmark opportunities while browsing and they'll appear here."
              />
            )}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {(saved.data ?? [])
                .filter((row) => row.opportunities)
                .map((row) => (
                  <OpportunityCard
                    key={row.id}
                    opportunity={row.opportunities as Opportunity}
                    saved
                    onToggleSave={unsave}
                  />
                ))}
            </div>
          </TabsContent>

          <TabsContent value="applications" className="mt-6">
            {applications.isLoading && <Skeleton className="h-32 rounded-2xl" />}
            {!applications.isLoading && (applications.data?.length ?? 0) === 0 && (
              <EmptyState
                title="No applications tracked"
                body="Use “Apply & track” on any opportunity to log it here."
              />
            )}
            <div className="space-y-3">
              {(applications.data ?? [])
                .filter((row) => row.opportunities)
                .map((row) => {
                  const o = row.opportunities as Opportunity;
                  return (
                    <div
                      key={row.id}
                      className="flex flex-wrap items-center gap-4 rounded-2xl border border-border bg-card p-5 shadow-soft"
                    >
                      <div className="min-w-0 flex-1">
                        <Link
                          to="/opportunities/$id"
                          params={{ id: o.id }}
                          className="font-semibold hover:underline"
                        >
                          {o.title}
                        </Link>
                        <p className="text-sm text-muted-foreground">
                          {o.company} · {typeLabel(o.type)}
                        </p>
                      </div>
                      <Badge variant="secondary" className="rounded-full capitalize">
                        {row.status}
                      </Badge>
                      <span className="text-xs text-muted-foreground">
                        {new Date(row.created_at).toLocaleDateString()}
                      </span>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label="Remove application"
                        onClick={() => removeApplication(row.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  );
                })}
            </div>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}

function EmptyState({ title, body }: { title: string; body: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-border p-12 text-center">
      <p className="font-medium">{title}</p>
      <p className="mt-1 text-sm text-muted-foreground">{body}</p>
      <Button asChild className="mt-5">
        <Link to="/">Browse opportunities</Link>
      </Button>
    </div>
  );
}
