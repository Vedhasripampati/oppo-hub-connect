import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

export type Opportunity = Tables<"opportunities">;
export type OpportunityType = Opportunity["type"];

export const OPPORTUNITY_TYPES: { value: OpportunityType; label: string }[] = [
  { value: "internship", label: "Internships" },
  { value: "job", label: "Full-time" },
  { value: "freelance", label: "Freelance" },
  { value: "hackathon", label: "Hackathons" },
];

export function typeLabel(type: OpportunityType) {
  return { internship: "Internship", job: "Full-time", freelance: "Freelance", hackathon: "Hackathon" }[
    type
  ];
}

export const opportunitiesQuery = {
  queryKey: ["opportunities"] as const,
  queryFn: async (): Promise<Opportunity[]> => {
    const { data, error } = await supabase
      .from("opportunities")
      .select("*")
      .order("is_featured", { ascending: false })
      .order("created_at", { ascending: false });
    if (error) throw error;
    return data ?? [];
  },
};

export const opportunityQuery = (id: string) => ({
  queryKey: ["opportunity", id] as const,
  queryFn: async (): Promise<Opportunity | null> => {
    const { data, error } = await supabase
      .from("opportunities")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    if (error) throw error;
    return data;
  },
});

export const savedQuery = (userId?: string) => ({
  queryKey: ["saved", userId] as const,
  enabled: Boolean(userId),
  queryFn: async (): Promise<string[]> => {
    const { data, error } = await supabase.from("saved_opportunities").select("opportunity_id");
    if (error) throw error;
    return (data ?? []).map((r) => r.opportunity_id);
  },
});
