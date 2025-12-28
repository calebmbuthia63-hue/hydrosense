import { useZones } from "@/hooks/use-zones";
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Layers, Plus } from "lucide-react";

export default function Zones() {
  const { data: zones, isLoading } = useZones();

  return (
    <div className="space-y-6 p-6 md:p-8">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-display font-bold text-slate-900">Service Zones</h1>
          <p className="text-slate-500">Manage operational areas and SLA configurations.</p>
        </div>
        <Button>
          <Plus className="mr-2 h-4 w-4" /> Create Zone
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {isLoading ? (
          <div className="col-span-full p-12 text-center text-slate-400">Loading zones...</div>
        ) : zones?.map((zone) => (
          <Card key={zone.id} className="border-none shadow-md hover:shadow-lg transition-all duration-300">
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
              <div className="text-xs text-slate-500">
                <p>Lat: {zone.lat?.toFixed(4) || 'N/A'}</p>
                <p>Lng: {zone.lng?.toFixed(4) || 'N/A'}</p>
              </div>
              <div className="mt-4 pt-4 border-t border-slate-100 flex gap-2">
                <Button variant="outline" size="sm" className="w-full">Edit</Button>
                <Button variant="outline" size="sm" className="w-full">View Assets</Button>
              </div>
            </CardContent>
          </Card>
        ))}
        
        {/* Empty State / Add New Card */}
        <Card className="border-2 border-dashed border-slate-200 shadow-none bg-transparent hover:bg-slate-50 hover:border-slate-300 transition-all cursor-pointer flex flex-col items-center justify-center p-8 min-h-[200px]">
          <div className="h-12 w-12 rounded-full bg-slate-100 flex items-center justify-center mb-4">
            <Plus className="h-6 w-6 text-slate-400" />
          </div>
          <p className="font-semibold text-slate-600">Add New Zone</p>
          <p className="text-xs text-slate-400 text-center mt-1">Define a new operational area</p>
        </Card>
      </div>
    </div>
  );
}
