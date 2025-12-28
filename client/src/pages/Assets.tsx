import { useAssets, useCreateAsset } from "@/hooks/use-assets";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Plus, Map } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function Assets() {
  const { data: assets, isLoading } = useAssets();
  const { toast } = useToast();

  const handleSimulateAdd = () => {
    toast({
      title: "Simulation Mode",
      description: "Asset creation wizard would open here in full version.",
    });
  };

  return (
    <div className="space-y-6 p-6 md:p-8 h-full flex flex-col">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-display font-bold text-slate-900">Infrastructure Assets</h1>
          <p className="text-slate-500">Map view and registry of all utility assets.</p>
        </div>
        <Button onClick={handleSimulateAdd}>
          <Plus className="mr-2 h-4 w-4" /> Add Asset
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 flex-1">
        {/* Asset List Side */}
        <Card className="border-none shadow-md flex flex-col overflow-hidden h-[600px] lg:h-auto">
          <CardHeader>
            <CardTitle>Registry</CardTitle>
          </CardHeader>
          <CardContent className="flex-1 overflow-y-auto p-0">
            <div className="divide-y divide-slate-100">
              {isLoading ? (
                <div className="p-6 text-center text-muted-foreground">Loading assets...</div>
              ) : assets?.length === 0 ? (
                <div className="p-6 text-center text-muted-foreground">No assets found in registry.</div>
              ) : (
                assets?.map((asset) => (
                  <div key={asset.id} className="p-4 hover:bg-slate-50 transition-colors flex justify-between items-center">
                    <div>
                      <p className="font-semibold text-slate-800 capitalize">{asset.type.replace('_', ' ')}</p>
                      <p className="text-xs text-slate-500">ID: {asset.id} • Zone: {asset.zoneId || 'Unassigned'}</p>
                    </div>
                    <div className="flex items-center gap-2">
                       <span className={`h-2 w-2 rounded-full ${asset.status === 'active' ? 'bg-green-500' : 'bg-amber-500'}`} />
                       <span className="text-xs font-medium text-slate-600 capitalize">{asset.status}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>

        {/* Map Placeholder Side */}
        <Card className="lg:col-span-2 border-none shadow-md overflow-hidden bg-slate-100 relative group">
          <div className="absolute inset-0 flex items-center justify-center">
             {/* Use Unsplash image for map placeholder */}
             {/* satellite map view of city grid */}
             <img 
               src="https://images.unsplash.com/photo-1524661135-423995f22d0b?w=1600&h=900&fit=crop" 
               alt="Map View" 
               className="w-full h-full object-cover opacity-60 grayscale group-hover:grayscale-0 transition-all duration-500"
             />
             <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/10 backdrop-blur-[1px]">
               <div className="bg-white p-4 rounded-full shadow-xl mb-4">
                 <Map className="h-8 w-8 text-primary" />
               </div>
               <p className="bg-white/90 px-4 py-2 rounded-lg font-semibold text-slate-800 shadow-lg backdrop-blur-md">
                 Interactive Map Module
               </p>
             </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
