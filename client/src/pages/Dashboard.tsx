import { useTickets } from "@/hooks/use-tickets";
import { StatCard } from "@/components/StatCard";
import { Activity, AlertTriangle, CheckCircle, Clock, Droplets, TrendingUp } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/StatusBadge";
import { SeverityBadge } from "@/components/SeverityBadge";
import { format } from "date-fns";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from "recharts";
import { DateTimeDisplay } from "@/components/common/DateTimeDisplay";
import { useState, useEffect } from "react";

interface ZoneWaterStats {
  zoneId: number;
  zoneName: string;
  waterProduced: number;
  waterConsumed: number;
  revenueGenerated?: number;
  revenue: number;
}

export default function Dashboard() {
  // ALL HOOKS MUST BE CALLED FIRST - before any conditional returns
  const { data: tickets, isLoading } = useTickets();
  const [zoneStats, setZoneStats] = useState<ZoneWaterStats[]>([]);
  const [isLoadingStats, setIsLoadingStats] = useState(true);

  // Load zone water statistics - MUST be called before early returns
  useEffect(() => {
    let isMounted = true;
    
    fetch("/api/zones/stats/water")
      .then((res) => {
        if (!res.ok) {
          throw new Error(`HTTP error! status: ${res.status}`);
        }
        return res.json();
      })
      .then((data) => {
        if (isMounted) {
          setZoneStats(Array.isArray(data) ? data : []);
          setIsLoadingStats(false);
        }
      })
      .catch((error) => {
        console.error("Error loading zone stats:", error);
        if (isMounted) {
          setZoneStats([]);
          setIsLoadingStats(false);
        }
      });
    
    return () => {
      isMounted = false;
    };
  }, []);

  // Now we can do early returns after all hooks
  if (isLoading) {
    return (
      <div className="p-8 space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-32 rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-96 rounded-xl" />
      </div>
    );
  }

  // Calculate Stats
  const totalTickets = tickets?.length || 0;
  const criticalTickets = tickets?.filter(t => t.severity >= 4 && t.status !== 'closed').length || 0;
  const activeTickets = tickets?.filter(t => t.status !== 'closed' && t.status !== 'resolved').length || 0;
  const resolvedToday = tickets?.filter(t => t.status === 'resolved' && new Date(t.updatedAt || '').toDateString() === new Date().toDateString()).length || 0;

  // Chart Data Mockup (Aggregation logic would be here)
  const chartData = [
    { name: 'Mon', tickets: 12 },
    { name: 'Tue', tickets: 19 },
    { name: 'Wed', tickets: 15 },
    { name: 'Thu', tickets: 22 },
    { name: 'Fri', tickets: 18 },
    { name: 'Sat', tickets: 8 },
    { name: 'Sun', tickets: 5 },
  ];

  // Prepare zone water data for charts with null safety
  const waterProducedData = (zoneStats || []).map((zone) => ({
    zone: zone.zoneName || 'Unknown Zone',
    value: zone.waterProduced || 0,
  }));

  const waterConsumedData = (zoneStats || []).map((zone) => ({
    zone: zone.zoneName || 'Unknown Zone',
    value: zone.waterConsumed || 0,
  }));

  const revenueData = (zoneStats || []).map((zone) => ({
    zone: zone.zoneName || 'Unknown Zone',
    value: zone.revenueGenerated || zone.revenue || 0,
  }));

  return (
    <div className="space-y-8 p-6 md:p-8 animate-in fade-in duration-500">
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-display font-bold text-slate-900">Operations Dashboard</h1>
            <p className="text-slate-500">Real-time overview of infrastructure status and response metrics.</p>
          </div>
          <div className="hidden lg:block">
            <DateTimeDisplay variant="full" />
          </div>
        </div>
      </div>

      {/* Zone Water Statistics Charts */}
      {isLoadingStats ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {[1, 2].map((i) => (
              <Skeleton key={i} className="h-80 rounded-xl" />
            ))}
          </div>
          <Skeleton className="h-80 rounded-xl" />
        </div>
      ) : (
        <div className="space-y-6">
          {/* Water Produced and Consumed - Side by Side */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Water Produced per Zone */}
            <Card className="shadow-md border-none">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Droplets className="h-5 w-5 text-blue-600" />
                  Water Produced per Zone (m³)
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-[300px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={waterProducedData && waterProducedData.length > 0 ? waterProducedData : [{zone: 'No Data', value: 0}]}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                      <XAxis 
                        dataKey="zone" 
                        axisLine={false} 
                        tickLine={false} 
                        tick={{fill: '#64748b', fontSize: 12}}
                        angle={-45}
                        textAnchor="end"
                        height={80}
                      />
                      <YAxis axisLine={false} tickLine={false} tick={{fill: '#64748b'}} />
                      <Tooltip 
                        contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                        cursor={{fill: '#f1f5f9'}}
                        formatter={(value: number) => [`${value.toLocaleString()} m³`, 'Produced']}
                      />
                      <Bar dataKey="value" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            {/* Water Consumed per Zone */}
            <Card className="shadow-md border-none">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Droplets className="h-5 w-5 text-green-600" />
                  Water Consumed per Zone (m³)
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-[300px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={waterConsumedData && waterConsumedData.length > 0 ? waterConsumedData : [{zone: 'No Data', value: 0}]}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                      <XAxis 
                        dataKey="zone" 
                        axisLine={false} 
                        tickLine={false} 
                        tick={{fill: '#64748b', fontSize: 12}}
                        angle={-45}
                        textAnchor="end"
                        height={80}
                      />
                      <YAxis axisLine={false} tickLine={false} tick={{fill: '#64748b'}} />
                      <Tooltip 
                        contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                        cursor={{fill: '#f1f5f9'}}
                        formatter={(value: number) => [`${value.toLocaleString()} m³`, 'Consumed']}
                      />
                      <Bar dataKey="value" fill="#10b981" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Revenue Generated per Zone - Below */}
          <Card className="shadow-md border-none">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5 text-purple-600" />
                Revenue Generated per Zone (KES)
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={revenueData && revenueData.length > 0 ? revenueData : [{zone: 'No Data', value: 0}]}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                    <XAxis 
                      dataKey="zone" 
                      axisLine={false} 
                      tickLine={false} 
                      tick={{fill: '#64748b', fontSize: 12}}
                      angle={-45}
                      textAnchor="end"
                      height={80}
                    />
                    <YAxis axisLine={false} tickLine={false} tick={{fill: '#64748b'}} />
                    <Tooltip 
                      contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                      cursor={{fill: '#f1f5f9'}}
                      formatter={(value: number) => [`KES ${value.toLocaleString()}`, 'Revenue']}
                    />
                    <Bar dataKey="value" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard 
          title="Total Active" 
          value={activeTickets} 
          description="Tickets currently in progress"
          icon={Activity}
          className="bg-white"
        />
        <StatCard 
          title="Critical Faults" 
          value={criticalTickets} 
          description="High severity issues needing attention"
          icon={AlertTriangle}
          className="bg-red-50 border-red-100"
        />
        <StatCard 
          title="Resolved Today" 
          value={resolvedToday} 
          description="Tickets closed in last 24h"
          icon={CheckCircle}
          className="bg-green-50 border-green-100"
        />
        <StatCard 
          title="Avg Response" 
          value="2.4h" 
          description="Time to initial assessment"
          icon={Clock}
          className="bg-blue-50 border-blue-100"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2 shadow-md border-none">
          <CardHeader>
            <CardTitle>Weekly Ticket Volume</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#64748b'}} />
                  <YAxis axisLine={false} tickLine={false} tick={{fill: '#64748b'}} />
                  <Tooltip 
                    contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                    cursor={{fill: '#f1f5f9'}}
                  />
                  <Bar dataKey="tickets" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-md border-none">
          <CardHeader>
            <CardTitle>Recent Critical Alerts</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {tickets?.filter(t => t.severity >= 4).slice(0, 5).map(ticket => (
                <div key={ticket.id} className="flex items-start justify-between p-3 rounded-lg bg-red-50/50 hover:bg-red-50 transition-colors cursor-pointer border border-transparent hover:border-red-100">
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-slate-900 line-clamp-1">{ticket.issueType.replace('_', ' ')}</p>
                    <p className="text-xs text-slate-500">{ticket.ticketNumber}</p>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <SeverityBadge level={ticket.severity || 1} />
                    <span className="text-[10px] text-slate-400">
                      {format(new Date(ticket.createdAt || new Date()), "HH:mm")}
                    </span>
                  </div>
                </div>
              ))}
              {(!tickets || tickets.filter(t => t.severity >= 4).length === 0) && (
                 <div className="text-center py-8 text-slate-400 text-sm">No critical alerts</div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
