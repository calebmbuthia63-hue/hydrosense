import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/use-auth";
import { 
  LayoutDashboard, 
  MapPin, 
  Ticket, 
  AlertTriangle, 
  Layers, 
  FileText,
  LogOut,
  User,
  Droplets,
  Users,
  MessageSquare
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { DateTimeDisplay } from "@/components/common/DateTimeDisplay";

export function Navigation() {
  const [location] = useLocation();
  const { user, logout } = useAuth();

  const navItems = [
    { href: "/", icon: LayoutDashboard, label: "Overview" },
    { href: "/report", icon: AlertTriangle, label: "Report Fault" },
    { href: "/tickets", icon: Ticket, label: "Tickets" },
    { href: "/assets", icon: MapPin, label: "Map View" },
    { href: "/zones", icon: Layers, label: "Service Zones" },
    { href: "/bulk-sms", icon: MessageSquare, label: "Bulk SMS" },
    { href: "/audit", icon: FileText, label: "Audit Logs" },
    { href: "/staff", icon: Users, label: "Staff Management" },
  ];

  return (
    <div className="flex h-screen w-64 flex-col bg-slate-900 text-white shadow-xl fixed left-0 top-0 z-50">
      <div className="flex h-16 items-center justify-between border-b border-slate-800 px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary">
            <Droplets className="h-5 w-5 text-white" />
          </div>
          <div>
            <h1 className="font-display text-lg font-bold leading-none tracking-tight">County Water</h1>
            <p className="text-xs text-slate-400">Operations Portal</p>
          </div>
        </div>
        <div className="hidden md:flex items-center">
          <div className="flex flex-col items-end text-xs">
            <div className="text-white font-medium">
              {new Date().toLocaleTimeString('en-KE', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true })}
            </div>
            <div className="text-slate-400">
              {new Date().toLocaleDateString('en-KE', { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' })}
            </div>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto py-6">
        <nav className="space-y-1 px-3">
          {navItems.map((item) => {
            const isActive = location === item.href;
            return (
              <Link key={item.href} href={item.href} className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200",
                isActive 
                  ? "bg-primary text-white shadow-md shadow-primary/20" 
                  : "text-slate-400 hover:bg-slate-800 hover:text-white"
              )}>
                <item.icon className={cn("h-5 w-5", isActive ? "text-white" : "text-slate-400 group-hover:text-white")} />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-slate-800 p-4">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="w-full justify-start px-2 hover:bg-slate-800 text-white">
              <div className="flex items-center gap-3">
                <Avatar className="h-8 w-8 border border-slate-700">
                  <AvatarImage src={user?.profileImageUrl} />
                  <AvatarFallback className="bg-slate-700 text-xs">
                    {user?.firstName?.[0]}{user?.lastName?.[0]}
                  </AvatarFallback>
                </Avatar>
                <div className="flex flex-col items-start text-xs">
                  <span className="font-medium">{user?.firstName} {user?.lastName}</span>
                  <span className="text-slate-400">Officer</span>
                </div>
              </div>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="w-56" align="end" forceMount>
            <DropdownMenuLabel className="font-normal">
              <div className="flex flex-col space-y-1">
                <p className="text-sm font-medium leading-none">{user?.firstName} {user?.lastName}</p>
                <p className="text-xs leading-none text-muted-foreground">{user?.email}</p>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => logout()}>
              <LogOut className="mr-2 h-4 w-4" />
              <span>Log out</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}
