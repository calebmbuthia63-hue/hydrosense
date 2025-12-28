import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { FileText, ShieldAlert, User } from "lucide-react";

export default function AuditLog() {
  // Mock data for MVP
  const logs = [
    { id: 1, action: "TICKET_CREATED", user: "Citizen App", details: "Ticket WS-2024-8842 created via mobile", time: "10 mins ago" },
    { id: 2, action: "STATUS_UPDATE", user: "John Officer", details: "Ticket WS-2024-5512 changed to In Progress", time: "1 hour ago" },
    { id: 3, action: "ASSET_ADDED", user: "System Admin", details: "New Water Meter added to Zone A", time: "3 hours ago" },
    { id: 4, action: "LOGIN_SUCCESS", user: "Sarah Supervisor", details: "Authorized login from IP 192.168.1.1", time: "5 hours ago" },
  ];

  return (
    <div className="space-y-6 p-6 md:p-8">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-display font-bold text-slate-900">System Audit Logs</h1>
          <p className="text-slate-500">Immutable record of all system activities.</p>
        </div>
      </div>

      <Card className="border-none shadow-md">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ShieldAlert className="h-5 w-5 text-primary" />
            Recent Activity
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="relative border-l border-slate-200 ml-3 space-y-8 py-2">
            {logs.map((log) => (
              <div key={log.id} className="relative pl-8">
                <span className="absolute -left-[5px] top-1 h-2.5 w-2.5 rounded-full bg-slate-300 ring-4 ring-white" />
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                  <p className="text-sm font-bold text-slate-900">{log.action}</p>
                  <p className="text-xs text-slate-400 font-mono">{log.time}</p>
                </div>
                <p className="text-sm text-slate-600 mt-1">{log.details}</p>
                <div className="flex items-center gap-1 mt-2 text-xs text-slate-500">
                  <User className="h-3 w-3" />
                  {log.user}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
