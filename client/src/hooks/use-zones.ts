import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@shared/routes";
import type { InsertZone } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";

export function useZones() {
  return useQuery({
    queryKey: [api.zones.list.path],
    queryFn: async () => {
      const res = await fetch(api.zones.list.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch zones");
      return api.zones.list.responses[200].parse(await res.json());
    },
  });
}

export function useCreateZone() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (data: InsertZone) => {
      const res = await fetch(api.zones.create.path, {
        method: api.zones.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });

      if (!res.ok) throw new Error("Failed to create zone");
      return api.zones.create.responses[201].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.zones.list.path] });
      toast({
        title: "Zone Added",
        description: "Service zone has been successfully defined.",
      });
    },
  });
}
