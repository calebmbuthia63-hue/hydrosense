import { useTickets, useUpdateTicket } from "@/hooks/use-tickets";
import { StatusBadge } from "@/components/StatusBadge";
import { SeverityBadge } from "@/components/SeverityBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger,
  DialogFooter,
  DialogDescription
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { format } from "date-fns";
import { useState } from "react";
import { Search, Filter, Edit2, Eye } from "lucide-react";
import { Ticket } from "@shared/schema";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";

// Schema for status update
const updateStatusSchema = z.object({
  status: z.string(),
  description: z.string().optional(),
});

function UpdateTicketDialog({ ticket, open, onOpenChange }: { ticket: Ticket, open: boolean, onOpenChange: (open: boolean) => void }) {
  const updateMutation = useUpdateTicket();
  
  const form = useForm<z.infer<typeof updateStatusSchema>>({
    resolver: zodResolver(updateStatusSchema),
    defaultValues: {
      status: ticket.status,
      description: ticket.description || "",
    },
  });

  const onSubmit = (values: z.infer<typeof updateStatusSchema>) => {
    updateMutation.mutate({
      id: ticket.id,
      status: values.status,
      description: values.description,
    }, {
      onSuccess: () => onOpenChange(false)
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Update Ticket {ticket.ticketNumber}</DialogTitle>
          <DialogDescription>Change status or update details for this issue.</DialogDescription>
        </DialogHeader>
        
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="status"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Status</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select status" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="submitted">Submitted</SelectItem>
                      <SelectItem value="in_progress">In Progress</SelectItem>
                      <SelectItem value="resolved">Resolved</SelectItem>
                      <SelectItem value="closed">Closed</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Update Notes</FormLabel>
                  <FormControl>
                    <Textarea 
                      placeholder="Add technical notes or resolution details..." 
                      className="resize-none h-32"
                      {...field} 
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <DialogFooter>
              <Button type="button" variant="secondary" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={updateMutation.isPending}>
                {updateMutation.isPending ? "Updating..." : "Save Changes"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

export default function Tickets() {
  const [filter, setFilter] = useState("");
  const { data: tickets, isLoading } = useTickets();
  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null);

  const filteredTickets = tickets?.filter(t => 
    t.ticketNumber.toLowerCase().includes(filter.toLowerCase()) ||
    t.issueType.toLowerCase().includes(filter.toLowerCase())
  );

  return (
    <div className="space-y-6 p-6 md:p-8 h-full flex flex-col">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold text-slate-900">Tickets</h1>
          <p className="text-slate-500">Manage and track reported faults.</p>
        </div>
        <div className="flex items-center gap-2">
           <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input 
              placeholder="Search tickets..." 
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="pl-9 w-full sm:w-64 bg-white"
            />
           </div>
           <Button variant="outline" size="icon">
             <Filter className="h-4 w-4" />
           </Button>
        </div>
      </div>

      <div className="rounded-xl border bg-white shadow-sm flex-1 overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="bg-slate-50">
              <TableRow>
                <TableHead className="w-[140px]">Ticket ID</TableHead>
                <TableHead>Issue Type</TableHead>
                <TableHead>Severity</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Reported</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-24 text-center">Loading tickets...</TableCell>
                </TableRow>
              ) : filteredTickets?.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">No tickets found</TableCell>
                </TableRow>
              ) : (
                filteredTickets?.map((ticket) => (
                  <TableRow key={ticket.id} className="hover:bg-slate-50/50">
                    <TableCell className="font-mono font-medium text-slate-700">
                      {ticket.ticketNumber}
                    </TableCell>
                    <TableCell className="capitalize">{ticket.issueType.replace('_', ' ')}</TableCell>
                    <TableCell>
                      <SeverityBadge level={ticket.severity || 1} />
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={ticket.status} />
                    </TableCell>
                    <TableCell className="text-slate-500">
                      {format(new Date(ticket.createdAt || new Date()), "MMM dd, yyyy HH:mm")}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button 
                        variant="ghost" 
                        size="icon"
                        onClick={() => setSelectedTicket(ticket)}
                        className="h-8 w-8 text-slate-500 hover:text-primary"
                      >
                        <Edit2 className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>
      
      {selectedTicket && (
        <UpdateTicketDialog 
          ticket={selectedTicket} 
          open={!!selectedTicket} 
          onOpenChange={(open) => !open && setSelectedTicket(null)} 
        />
      )}
    </div>
  );
}
