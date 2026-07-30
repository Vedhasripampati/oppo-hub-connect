import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Search, Sparkles, ArrowRight } from "lucide-react";
import { toast } from "sonner";

import { SiteHeader } from "@/components/SiteHeader";
import { OpportunityCard } from "@/components/OpportunityCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import {
  OPPORTUNITY_TYPES,
  opportunitiesQuery,
  savedQuery,
  type OpportunityType,
} from "@/lib/opportunities";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "OpportunityHub — Internships, Jobs & Hackathons for Students" },
      {
        name: "description",
        content:
          "Search curated internships, full-time jobs, freelance gigs and hackathons. Filter by category, save roles and track your applications in one place.",
      },
      { property: "og:title", content: "OpportunityHub — Opportunities for students" },
      {
        property: "og:description",
        content:
          "Curated internships, jobs, freelance gigs and hackathons for students, all in one minimal hub.",
      },
    ],
  }),
  component: Home,
});

function Home() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [type, setType] = useState<OpportunityType | "all">("all");
  const [remoteOnly, setRemoteOnly] = useState(false);

  const { data: opportunities, isLoading } = useQuery(opportunitiesQuery);
  const { data: saved } = useQuery(savedQuery(user?.id));

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (opportunities ?? []).filter((o) => {
      if (type !== "all" && o.type !== type) return false;
      if (remoteOnly && !o.is_remote) return false;
      if (!q) return true;
      return (
        o.title.toLowerCase().includes(q) ||
        o.company.toLowerCase().includes(q) ||
        o.location.toLowerCase().includes(q) ||
        o.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [opportunities, search, type, remoteOnly]);

  async function toggleSave(id: string) {
    if (!user) {
      toast.error("Sign in to save opportunities");
      return;
    }
    const isSaved = saved?.includes(id);
    if (isSaved) {
      const { error } = await supabase
        .from("saved_opportunities")
        .delete()
        .eq("opportunity_id", id)
        .eq("user_id", user.id);
      if (error) return toast.error(error.message);
      toast.success("Removed from saved");
    } else {
      const { error } = await supabase
        .from("saved_opportunities")
        .insert({ opportunity_id: id, user_id: user.id });
      if (error) return toast.error(error.message);
      toast.success("Saved");
    }
    queryClient.invalidateQueries({ queryKey: ["saved"] });
  }

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />

      <main>
        <section className="grain-panel border-b border-border">
          <div className="mx-auto w-full max-w-6xl px-5 py-16 md:py-24">
            <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
              <Sparkles className="h-3.5 w-3.5 text-accent" />
              Fresh opportunities added every week
            </span>
            <h1 className="mt-6 max-w-3xl text-4xl leading-[1.05] font-semibold md:text-6xl">
              Every student opportunity,
              <span className="text-primary"> in one calm place.</span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-muted-foreground md:text-lg">
              Internships, full-time roles, freelance gigs and hackathons — curated, searchable and
              saveable. No noise, no endless job boards.
            </p>

            <div className="mt-8 flex w-full max-w-xl items-center gap-2 rounded-2xl border border-border bg-card p-2 shadow-soft">
              <Search className="ml-2 h-5 w-5 shrink-0 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search roles, companies, skills or cities"
                aria-label="Search opportunities"
                className="border-0 bg-transparent shadow-none focus-visible:ring-0"
              />
              <Button asChild className="hidden shrink-0 sm:inline-flex">
                <a href="#browse">
                  Browse <ArrowRight className="ml-1.5 h-4 w-4" />
                </a>
              </Button>
            </div>

            <dl className="mt-10 grid max-w-lg grid-cols-3 gap-6">
              {[
                { k: "Live listings", v: opportunities?.length ?? "—" },
                { k: "Categories", v: 4 },
                { k: "Cost to students", v: "Free" },
              ].map((s) => (
                <div key={s.k}>
                  <dt className="text-xs tracking-wide text-muted-foreground uppercase">{s.k}</dt>
                  <dd className="font-display mt-1 text-2xl font-semibold">{s.v}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section id="browse" className="mx-auto w-full max-w-6xl px-5 py-12">
          <div className="flex flex-wrap items-center gap-2">
            <FilterChip active={type === "all"} onClick={() => setType("all")}>
              All
            </FilterChip>
            {OPPORTUNITY_TYPES.map((t) => (
              <FilterChip key={t.value} active={type === t.value} onClick={() => setType(t.value)}>
                {t.label}
              </FilterChip>
            ))}
            <div className="ml-auto">
              <FilterChip active={remoteOnly} onClick={() => setRemoteOnly((v) => !v)}>
                Remote only
              </FilterChip>
            </div>
          </div>

          <p className="mt-6 text-sm text-muted-foreground">
            {isLoading ? "Loading opportunities…" : `${filtered.length} opportunities`}
          </p>

          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {isLoading
              ? Array.from({ length: 6 }).map((_, i) => (
                  <Skeleton key={i} className="h-56 rounded-2xl" />
                ))
              : filtered.map((o) => (
                  <OpportunityCard
                    key={o.id}
                    opportunity={o}
                    saved={saved?.includes(o.id)}
                    onToggleSave={toggleSave}
                  />
                ))}
          </div>

          {!isLoading && filtered.length === 0 && (
            <div className="rounded-2xl border border-dashed border-border p-12 text-center">
              <p className="font-medium">No matches yet</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Try a different keyword or clear your filters.
              </p>
            </div>
          )}
        </section>

        <section className="border-t border-border bg-surface">
          <div className="mx-auto flex w-full max-w-6xl flex-col items-start justify-between gap-6 px-5 py-14 md:flex-row md:items-center">
            <div>
              <h2 className="text-2xl font-semibold">Keep track of every application</h2>
              <p className="mt-2 max-w-md text-sm text-muted-foreground">
                Create a free account to save opportunities, log applications and see your progress
                in one dashboard.
              </p>
            </div>
            <Button asChild size="lg">
              <Link to="/auth">Get started free</Link>
            </Button>
          </div>
        </section>
      </main>

      <footer className="border-t border-border">
        <div className="mx-auto w-full max-w-6xl px-5 py-8 text-sm text-muted-foreground">
          © {new Date().getFullYear()} OpportunityHub. Built for students.
        </div>
      </footer>
    </div>
  );
}

function FilterChip({
  active,
  onClick,
  children,
}: {
  active?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "rounded-full border border-border px-4 py-2 text-sm font-medium transition-colors",
        active
          ? "border-primary bg-primary text-primary-foreground"
          : "bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground",
      )}
    >
      {children}
    </button>
  );
}
