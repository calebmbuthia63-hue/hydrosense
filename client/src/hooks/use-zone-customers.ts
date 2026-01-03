import { useQuery } from "@tanstack/react-query";

interface ZoneCustomer {
  nationalId: string;
  firstName: string;
  lastName: string;
  phoneNumber: string;
  meterSerialNumber: string;
  coordinates: string;
  accountNumber: string;
  currentMeterReading: number;
  previousMeterReading: number;
  type: 'metered' | 'non-metered';
}

async function fetchZoneCustomers(zoneId: number): Promise<ZoneCustomer[]> {
  const response = await fetch(`/api/zones/${zoneId}/customers`);
  if (!response.ok) {
    throw new Error("Failed to fetch zone customers");
  }
  return response.json();
}

export function useZoneCustomers(zoneId: number) {
  return useQuery<ZoneCustomer[]>({
    queryKey: ["/api/zones", zoneId, "customers"],
    queryFn: () => fetchZoneCustomers(zoneId),
    enabled: !!zoneId,
  });
}

