import { Button } from "@/components/ui/button";
import { Droplets, ArrowRight } from "lucide-react";

export default function Landing() {
  const handleLogin = () => {
    window.location.href = "/api/login";
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex flex-col items-center justify-center p-4 relative overflow-hidden">
      {/* Abstract Background Shapes */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
        <div className="absolute -top-1/4 -left-1/4 w-1/2 h-1/2 bg-primary/20 rounded-full blur-3xl opacity-30 animate-pulse"></div>
        <div className="absolute top-1/2 -right-1/4 w-1/2 h-1/2 bg-secondary/20 rounded-full blur-3xl opacity-30"></div>
      </div>

      <div className="relative z-10 w-full max-w-lg text-center space-y-8">
        <div className="flex justify-center mb-8">
          <div className="h-24 w-24 bg-gradient-to-br from-primary to-secondary rounded-2xl flex items-center justify-center shadow-2xl shadow-primary/20">
            <Droplets className="h-12 w-12 text-white" />
          </div>
        </div>
        
        <div className="space-y-4">
          <h1 className="text-4xl md:text-5xl font-display font-bold text-white tracking-tight">
            County Water & Sewerage
          </h1>
          <p className="text-lg text-slate-300 max-w-md mx-auto">
            Advanced Operations Portal for critical infrastructure management, fault reporting, and rapid response.
          </p>
        </div>

        <div className="pt-8">
          <Button 
            onClick={handleLogin}
            size="lg" 
            className="w-full sm:w-auto px-12 py-6 text-lg rounded-xl font-semibold bg-white text-slate-900 hover:bg-slate-100 hover:scale-105 transition-all duration-200 shadow-xl"
          >
            Authorized Login <ArrowRight className="ml-2 h-5 w-5" />
          </Button>
          <p className="mt-4 text-xs text-slate-500 uppercase tracking-widest font-medium">
            Authorized Personnel Only
          </p>
        </div>
      </div>

      <footer className="absolute bottom-6 text-center text-slate-600 text-sm">
        &copy; {new Date().getFullYear()} County Water Services. All rights reserved.
      </footer>
    </div>
  );
}
