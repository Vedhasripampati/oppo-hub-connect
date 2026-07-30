import { Link } from "@tanstack/react-router";
import { Bookmark, BookmarkCheck, MapPin, CalendarDays } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { typeLabel, type Opportunity } from "@/lib/opportunities";

type Props = {
  opportunity: Opportunity;
  saved?: boolean;
  onToggleSave?: (id: string) => void;
};

export function OpportunityCard({ opportunity: o, saved, onToggleSave }: Props) {
  return (
    <article className="card-hover relative flex h-full flex-col rounded-2xl border border-border bg-card p-5 shadow-soft">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary" className="rounded-full font-medium">
              {typeLabel(o.type)}
            </Badge>
            {o.is_featured && (
              <Badge className="rounded-full bg-accent text-accent-foreground hover:bg-accent">
                Featured
              </Badge>
            )}
          </div>
          <h3 className="mt-3 truncate text-base font-semibold">
            <Link to="/opportunities/$id" params={{ id: o.id }} className="hover:underline">
              {o.title}
            </Link>
          </h3>
          <p className="mt-0.5 text-sm text-muted-foreground">{o.company}</p>
        </div>
        <Button
          variant="ghost"
          size="icon"
          aria-label={saved ? "Remove from saved" : "Save opportunity"}
          onClick={() => onToggleSave?.(o.id)}
          className="shrink-0 text-muted-foreground hover:text-primary"
        >
          {saved ? <BookmarkCheck className="h-5 w-5 text-primary" /> : <Bookmark className="h-5 w-5" />}
        </Button>
      </div>

      <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
        {o.description}
      </p>

      <div className="mt-4 flex flex-wrap gap-1.5">
        {o.tags.slice(0, 3).map((tag) => (
          <span
            key={tag}
            className="rounded-full border border-border bg-muted px-2.5 py-1 text-xs text-muted-foreground"
          >
            {tag}
          </span>
        ))}
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-border/70 pt-4 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <MapPin className="h-3.5 w-3.5" /> {o.is_remote ? "Remote" : o.location}
        </span>
        {o.deadline && (
          <span className="inline-flex items-center gap-1.5">
            <CalendarDays className="h-3.5 w-3.5" />
            {new Date(o.deadline).toLocaleDateString(undefined, {
              month: "short",
              day: "numeric",
            })}
          </span>
        )}
        {o.compensation && (
          <span className="ml-auto font-medium text-foreground">{o.compensation}</span>
        )}
      </div>
    </article>
  );
}
