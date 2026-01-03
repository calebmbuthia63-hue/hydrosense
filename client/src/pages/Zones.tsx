import { useState } from "react";
import React from "react";
import { useSchemes } from "@/hooks/use-schemes";
import { useQuery } from "@tanstack/react-query";
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Layers, ChevronRight, Users, ArrowLeft } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";

interface Zone {
  id: number;
  schemeId: number;
  name: string;
  slaHours: number;
  lat: number | null;
  lng: number | null;
}

interface ZoneCustomer {
  nationalId: string;
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber: string;
  meterSerialNumber: string;
  coordinates: string;
  accountNumber: string;
  currentMeterReading: number;
  previousMeterReading: number;
  type: 'metered' | 'non-metered';
}

async function fetchZonesByScheme(schemeId: number): Promise<Zone[]> {
  const response = await fetch(`/api/zones/scheme/${schemeId}`);
  if (!response.ok) {
    throw new Error("Failed to fetch zones");
  }
  return response.json();
}

async function fetchZoneCustomers(zoneId: number): Promise<ZoneCustomer[]> {
  const response = await fetch(`/api/zones/${zoneId}/customers`);
  if (!response.ok) {
    throw new Error("Failed to fetch zone customers");
  }
  return response.json();
}

export default function Zones() {
  const { data: schemes, isLoading: schemesLoading, error: schemesError } = useSchemes();
  const [selectedSchemeId, setSelectedSchemeId] = useState<number | null>(null);
  const [selectedZoneId, setSelectedZoneId] = useState<number | null>(null);

  // Debug logging
  React.useEffect(() => {
    if (schemesError) {
      console.error("Error fetching schemes:", schemesError);
    }
    if (schemes) {
      console.log("Schemes loaded:", schemes);
    }
  }, [schemes, schemesError]);

  const { data: zones, isLoading: zonesLoading, error: zonesError } = useQuery<Zone[]>({
    queryKey: ["/api/zones/scheme", selectedSchemeId],
    queryFn: () => fetchZonesByScheme(selectedSchemeId!),
    enabled: !!selectedSchemeId,
  });

  // Debug logging
  React.useEffect(() => {
    if (selectedSchemeId) {
      console.log("Selected scheme ID:", selectedSchemeId);
      console.log("Zones loading:", zonesLoading);
      console.log("Zones data:", zones);
      if (zonesError) {
        console.error("Error fetching zones:", zonesError);
      }
    }
  }, [selectedSchemeId, zones, zonesLoading, zonesError]);

  const { data: customers, isLoading: customersLoading, error: customersError } = useQuery<ZoneCustomer[]>({
    queryKey: ["/api/zones", selectedZoneId, "customers"],
    queryFn: () => fetchZoneCustomers(selectedZoneId!),
    enabled: !!selectedZoneId,
  });

  // Debug logging for customers
  React.useEffect(() => {
    if (selectedZoneId) {
      console.log("Selected zone ID:", selectedZoneId);
      console.log("Customers loading:", customersLoading);
      console.log("Customers data:", customers);
      console.log("Customers error:", customersError);
    }
  }, [selectedZoneId, customers, customersLoading, customersError]);

  // If zone is selected, show customers (even if loading or empty)
  if (selectedZoneId) {
    return (
      <div className="space-y-6 p-6 md:p-8">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            onClick={() => {
              setSelectedZoneId(null);
              if (!selectedSchemeId) setSelectedSchemeId(null);
            }}
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back
          </Button>
          <div>
            <h1 className="text-3xl font-display font-bold text-slate-900">Zone Customers</h1>
            <p className="text-slate-500">Customer details for selected zone</p>
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Customer List</CardTitle>
            <CardDescription>
              {customersLoading ? (
                'Loading...'
              ) : customers && customers.length > 0 ? (
                `${customers.length} ${customers.length === 1 ? 'customer' : 'customers'} in this zone`
              ) : (
                'No customers in this zone'
              )}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {customersLoading ? (
              <div className="p-12 text-center text-slate-400">Loading customers...</div>
            ) : !customers || customers.length === 0 ? (
              <div className="p-12 text-center text-slate-400">No customers found in this zone</div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>National ID</TableHead>
                      <TableHead>First Name</TableHead>
                      <TableHead>Last Name</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Phone Number</TableHead>
                      <TableHead>Meter Serial</TableHead>
                      <TableHead>Coordinates</TableHead>
                      <TableHead>Account Number</TableHead>
                      <TableHead>Current Reading</TableHead>
                      <TableHead>Previous Reading</TableHead>
                      <TableHead>Type</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {customers.map((customer, index) => (
                      <TableRow key={index}>
                        <TableCell className="font-medium">{customer.nationalId}</TableCell>
                        <TableCell>{customer.firstName}</TableCell>
                        <TableCell>{customer.lastName}</TableCell>
                        <TableCell className="text-sm">{customer.email}</TableCell>
                        <TableCell>{customer.phoneNumber}</TableCell>
                        <TableCell>{customer.meterSerialNumber}</TableCell>
                        <TableCell className="text-xs">{customer.coordinates}</TableCell>
                        <TableCell className="font-mono">{customer.accountNumber}</TableCell>
                        <TableCell className="font-medium">{customer.currentMeterReading.toFixed(1)}</TableCell>
                        <TableCell>{customer.previousMeterReading.toFixed(1)}</TableCell>
                        <TableCell>
                          <Badge variant={customer.type === 'metered' ? 'default' : 'secondary'}>
                            {customer.type}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    );
  }

  // If scheme is selected, show zones
  if (selectedSchemeId) {
    return (
      <div className="space-y-6 p-6 md:p-8">
        <div className="flex items-center gap-4">
          <Button variant="ghost" onClick={() => setSelectedSchemeId(null)}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Schemes
          </Button>
          <div>
            <h1 className="text-3xl font-display font-bold text-slate-900">
              {schemes?.find(s => s.id === selectedSchemeId)?.name || 'Zones'}
            </h1>
            <p className="text-slate-500">Select a zone to view customers</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {zonesLoading ? (
            <div className="col-span-full p-12 text-center text-slate-400">Loading zones...</div>
          ) : zonesError ? (
            <div className="col-span-full p-12 text-center">
              <div className="text-red-500 mb-2">Error loading zones</div>
              <div className="text-sm text-slate-400">{zonesError.message}</div>
            </div>
          ) : !zones || zones.length === 0 ? (
            <div className="col-span-full p-12 text-center text-slate-400">
              No zones found for this scheme
              {selectedSchemeId && (
                <div className="text-xs mt-2">Scheme ID: {selectedSchemeId}</div>
              )}
            </div>
          ) : (
            zones.map((zone) => (
              <Card
                key={zone.id}
                className="border-none shadow-md hover:shadow-lg transition-all duration-300 cursor-pointer"
                onClick={() => {
                  console.log("Zone card clicked:", zone.id, zone.name);
                  setSelectedZoneId(zone.id);
                }}
              >
                <CardHeader className="pb-2">
                  <div className="flex justify-between items-start">
                    <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center mb-2">
                      <Layers className="h-5 w-5 text-primary" />
                    </div>
                    <span className="text-xs font-bold px-2 py-1 bg-slate-100 rounded text-slate-600">
                      ID: {zone.id}
                    </span>
                  </div>
                  <CardTitle className="text-lg">{zone.name}</CardTitle>
                  <CardDescription>SLA Target: {zone.slaHours} Hours</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="text-xs text-slate-500 mb-4">
                    {zone.lat && zone.lng ? (
                      <p>Location: {zone.lat.toFixed(4)}, {zone.lng.toFixed(4)}</p>
                    ) : (
                      <p>Location: N/A</p>
                    )}
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full"
                    onClick={(e) => {
                      e.stopPropagation();
                      console.log("Button clicked for zone:", zone.id);
                      setSelectedZoneId(zone.id);
                    }}
                  >
                    <Users className="mr-2 h-4 w-4" />
                    View Customers
                    <ChevronRight className="ml-2 h-4 w-4" />
                  </Button>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </div>
    );
  }

  // Default: show schemes
  return (
    <div className="space-y-6 p-6 md:p-8">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-display font-bold text-slate-900">Service Schemes & Zones</h1>
          <p className="text-slate-500">Manage operational schemes and their zones</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {schemesLoading ? (
          <div className="col-span-full p-12 text-center text-slate-400">Loading schemes...</div>
        ) : schemesError ? (
          <div className="col-span-full p-12 text-center">
            <div className="text-red-500 mb-2">Error loading schemes</div>
            <div className="text-sm text-slate-400">{schemesError.message}</div>
            <Button 
              variant="outline" 
              className="mt-4"
              onClick={() => window.location.reload()}
            >
              Retry
            </Button>
          </div>
        ) : schemes && schemes.length > 0 ? (
          schemes.map((scheme) => (
            <Card
              key={scheme.id}
              className="border-none shadow-md hover:shadow-lg transition-all duration-300 cursor-pointer"
              onClick={() => setSelectedSchemeId(scheme.id)}
            >
              <CardHeader className="pb-2">
                <div className="flex justify-between items-start">
                  <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center mb-2">
                    <Layers className="h-5 w-5 text-primary" />
                  </div>
                </div>
                <CardTitle className="text-lg">{scheme.name}</CardTitle>
                {scheme.description && (
                  <CardDescription>{scheme.description}</CardDescription>
                )}
              </CardHeader>
              <CardContent>
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedSchemeId(scheme.id);
                  }}
                >
                  View Zones
                  <ChevronRight className="ml-2 h-4 w-4" />
                </Button>
              </CardContent>
            </Card>
          ))
        ) : (
          <div className="col-span-full p-12 text-center text-slate-400">
            No schemes found. Schemes will be created automatically.
          </div>
        )}
      </div>
    </div>
  );
}
