import { useQuery } from "@tanstack/react-query";

interface Scheme {
  id: number;
  name: string;
  description: string | null;
  createdAt: Date;
  updatedAt: Date;
}

async function fetchSchemes(): Promise<Scheme[]> {
  try {
    const response = await fetch("/api/schemes", {
      credentials: "include",
    });
    
    if (!response.ok) {
      const errorText = await response.text();
      console.error("API Error:", response.status, errorText);
      throw new Error(`Failed to fetch schemes: ${response.status} ${errorText}`);
    }
    
    const data = await response.json();
    console.log("Fetched schemes:", data);
    return data;
  } catch (error) {
    console.error("Error in fetchSchemes:", error);
    throw error;
  }
}

export function useSchemes() {
  return useQuery<Scheme[]>({
    queryKey: ["/api/schemes"],
    queryFn: fetchSchemes,
  });
}

