import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { 
  MessageSquare, 
  Send, 
  Users, 
  CheckCircle, 
  XCircle, 
  Clock,
  Loader2,
  FileText,
  Filter,
  Search
} from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Checkbox } from "@/components/ui/checkbox";

interface BulkSMSHistory {
  id: number;
  message: string;
  recipientCount: number;
  sentCount: number;
  failedCount: number;
  status: 'pending' | 'sending' | 'completed' | 'failed';
  createdAt: string;
  sentTo: string[];
}

export default function BulkSMS() {
  const { toast } = useToast();
  const [message, setMessage] = useState("");
  const [selectedZone, setSelectedZone] = useState<string>("all");
  const [selectedCustomers, setSelectedCustomers] = useState<number[]>([]);
  const [isSending, setIsSending] = useState(false);
  const [history, setHistory] = useState<BulkSMSHistory[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [isLoadingCustomers, setIsLoadingCustomers] = useState(false);
  const [messageTemplate, setMessageTemplate] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [showCustomerSelection, setShowCustomerSelection] = useState(false);

  // Message templates
  const templates = [
    {
      name: "Bill Reminder",
      message: "Dear customer, your water bill is due. Please pay to avoid disconnection. Account: {accountNumber}"
    },
    {
      name: "Payment Confirmation",
      message: "Thank you for your payment of KES {amount}. Your account balance is KES {balance}."
    },
    {
      name: "Service Notice",
      message: "Notice: Water supply interruption scheduled for {date} from {time}. We apologize for any inconvenience."
    },
    {
      name: "Welcome Message",
      message: "Welcome to Turkana Water & Sewerage! Your account number is {accountNumber}. For inquiries, call 0700123456."
    }
  ];

  // Load customers based on selected zone
  const loadCustomers = async () => {
    if (selectedZone === "all") {
      setIsLoadingCustomers(true);
      try {
        const response = await fetch("/api/customers");
        if (response.ok) {
          const data = await response.json();
          setCustomers(data);
        }
      } catch (error) {
        toast({
          title: "Error",
          description: "Failed to load customers",
          variant: "destructive",
        });
      } finally {
        setIsLoadingCustomers(false);
      }
    } else {
      setIsLoadingCustomers(true);
      try {
        const response = await fetch(`/api/zones/${selectedZone}/customers`);
        if (response.ok) {
          const data = await response.json();
          setCustomers(data);
        }
      } catch (error) {
        toast({
          title: "Error",
          description: "Failed to load zone customers",
          variant: "destructive",
        });
      } finally {
        setIsLoadingCustomers(false);
      }
    }
  };

  // Load zones for filter
  const [zones, setZones] = useState<any[]>([]);
  
  useEffect(() => {
    fetch("/api/zones")
      .then(res => res.json())
      .then(data => setZones(data))
      .catch(() => {});
  }, []);

  // Handle zone change
  const handleZoneChange = (zoneId: string) => {
    setSelectedZone(zoneId);
    setSelectedCustomers([]);
    setSearchQuery("");
    if (zoneId !== "all") {
      loadCustomers();
    } else {
      // Load all customers when "all zones" is selected
      loadCustomers();
    }
  };

  // Load all customers on mount
  useEffect(() => {
    if (selectedZone === "all") {
      loadCustomers();
    }
  }, []);

  // Toggle customer selection
  const toggleCustomer = (customerId: number) => {
    setSelectedCustomers(prev =>
      prev.includes(customerId)
        ? prev.filter(id => id !== customerId)
        : [...prev, customerId]
    );
  };

  // Select all customers
  const selectAll = () => {
    if (selectedCustomers.length === customers.length) {
      setSelectedCustomers([]);
    } else {
      setSelectedCustomers(customers.map((c: any) => c.id || c.customerId));
    }
  };

  // Apply template
  const applyTemplate = (template: string) => {
    setMessage(template);
    setMessageTemplate(template);
  };

  // Send bulk SMS
  const sendBulkSMS = async () => {
    if (!message.trim()) {
      toast({
        title: "Error",
        description: "Please enter a message",
        variant: "destructive",
      });
      return;
    }

    if (selectedCustomers.length === 0) {
      toast({
        title: "Error",
        description: "Please select at least one customer",
        variant: "destructive",
      });
      return;
    }

    setIsSending(true);
    try {
      const response = await fetch("/api/bulk-sms/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message,
          customerIds: selectedCustomers,
          zoneId: selectedZone !== "all" ? selectedZone : undefined,
        }),
      });

      const result = await response.json();

      if (response.ok) {
        toast({
          title: "Success",
          description: `SMS sent to ${result.sentCount} customers`,
        });
        
        // Add to history
        setHistory(prev => [{
          id: Date.now(),
          message,
          recipientCount: selectedCustomers.length,
          sentCount: result.sentCount || 0,
          failedCount: result.failedCount || 0,
          status: 'completed',
          createdAt: new Date().toISOString(),
          sentTo: result.sentTo || [],
        }, ...prev]);

        // Clear form
        setMessage("");
        setSelectedCustomers([]);
      } else {
        throw new Error(result.message || "Failed to send SMS");
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to send bulk SMS",
        variant: "destructive",
      });
    } finally {
      setIsSending(false);
    }
  };

  // Load history
  useEffect(() => {
    fetch("/api/bulk-sms/history")
      .then(res => res.json())
      .then(data => setHistory(data))
      .catch(() => {});
  }, []);

  const characterCount = message.length;
  const smsCount = Math.ceil(characterCount / 160);

  return (
    <div className="space-y-6 p-6 md:p-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-display font-bold text-slate-900">Bulk SMS</h1>
          <p className="text-slate-500">Send messages to multiple customers at once</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Send SMS Form */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MessageSquare className="h-5 w-5" />
              Compose Message
            </CardTitle>
            <CardDescription>
              Select customers and compose your message
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Zone Filter */}
            <div className="space-y-2">
              <Label htmlFor="zone">Filter by Zone</Label>
              <Select value={selectedZone} onValueChange={handleZoneChange}>
                <SelectTrigger>
                  <SelectValue placeholder="Select zone" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Zones</SelectItem>
                  {zones.map((zone) => (
                    <SelectItem key={zone.id} value={zone.id.toString()}>
                      {zone.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Customer Selection Section */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label className="text-base font-semibold">Select Customers</Label>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setShowCustomerSelection(!showCustomerSelection)}
                  >
                    {showCustomerSelection ? "Hide" : "Show"} Customers
                  </Button>
                  {customers.length > 0 && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={selectAll}
                      disabled={customers.length === 0}
                    >
                      {selectedCustomers.length === customers.length ? "Deselect All" : "Select All"}
                    </Button>
                  )}
                </div>
              </div>

              {showCustomerSelection && (
                <Card className="border-2">
                  <CardContent className="p-4 space-y-4">
                    {/* Search Bar */}
                    <div className="space-y-2">
                      <Label htmlFor="search">Search Customers</Label>
                      <Input
                        id="search"
                        placeholder="Search by name, phone, or account number..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full"
                      />
                    </div>

                    {/* Customer List */}
                    <div className="border rounded-lg p-4 max-h-96 overflow-y-auto bg-slate-50">
                      {isLoadingCustomers ? (
                        <div className="flex items-center justify-center py-12">
                          <Loader2 className="h-6 w-6 animate-spin text-primary" />
                          <span className="ml-2 text-sm text-slate-500">Loading customers...</span>
                        </div>
                      ) : customers.length === 0 ? (
                        <div className="text-center py-12">
                          <Users className="h-12 w-12 mx-auto text-slate-300 mb-2" />
                          <p className="text-sm text-slate-500">
                            No customers found. {selectedZone === "all" ? "Try selecting a specific zone." : "No customers in this zone."}
                          </p>
                        </div>
                      ) : (
                        <div className="space-y-2">
                          {customers
                            .filter((customer: any) => {
                              if (!searchQuery) return true;
                              const query = searchQuery.toLowerCase();
                              const fullName = `${customer.firstName || ""} ${customer.lastName || ""}`.toLowerCase();
                              const phone = (customer.phoneNumber || customer.primaryPhone || "").toLowerCase();
                              const account = (customer.accountNumber || "").toLowerCase();
                              return fullName.includes(query) || phone.includes(query) || account.includes(query);
                            })
                            .map((customer: any) => {
                              const customerId = customer.id || customer.customerId;
                              const isSelected = selectedCustomers.includes(customerId);
                              return (
                                <div
                                  key={customerId}
                                  className={`flex items-center space-x-3 p-3 rounded-lg border transition-colors ${
                                    isSelected
                                      ? "bg-primary/10 border-primary"
                                      : "bg-white hover:bg-slate-50 border-slate-200"
                                  }`}
                                >
                                  <Checkbox
                                    checked={isSelected}
                                    onCheckedChange={() => toggleCustomer(customerId)}
                                  />
                                  <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2">
                                      <Label className="text-sm font-medium cursor-pointer flex-1">
                                        {customer.firstName} {customer.lastName}
                                      </Label>
                                      {customer.accountNumber && (
                                        <Badge variant="outline" className="text-xs">
                                          {customer.accountNumber}
                                        </Badge>
                                      )}
                                    </div>
                                    <div className="text-xs text-slate-500 mt-1">
                                      <span className="flex items-center gap-1">
                                        📞 {customer.phoneNumber || customer.primaryPhone}
                                      </span>
                                      {customer.zoneId && (
                                        <span className="ml-3">
                                          📍 Zone {customer.zoneId}
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                        </div>
                      )}
                    </div>

                    {/* Selection Summary */}
                    <div className="flex items-center justify-between pt-2 border-t">
                      <div className="text-sm">
                        <span className="font-medium text-slate-700">
                          {selectedCustomers.length}
                        </span>
                        <span className="text-slate-500"> of </span>
                        <span className="font-medium text-slate-700">
                          {customers.filter((c: any) => {
                            if (!searchQuery) return true;
                            const query = searchQuery.toLowerCase();
                            const fullName = `${c.firstName || ""} ${c.lastName || ""}`.toLowerCase();
                            const phone = (c.phoneNumber || c.primaryPhone || "").toLowerCase();
                            const account = (c.accountNumber || "").toLowerCase();
                            return fullName.includes(query) || phone.includes(query) || account.includes(query);
                          }).length}
                        </span>
                        <span className="text-slate-500"> customer(s) selected</span>
                      </div>
                      {searchQuery && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setSearchQuery("")}
                        >
                          Clear Search
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              )}

              {!showCustomerSelection && (
                <div className="border rounded-lg p-4 bg-slate-50">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-slate-700">
                        {selectedCustomers.length} customer(s) selected
                      </p>
                      <p className="text-xs text-slate-500 mt-1">
                        Click "Show Customers" to view and select more
                      </p>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setShowCustomerSelection(true)}
                    >
                      <Users className="h-4 w-4 mr-2" />
                      Show Customers
                    </Button>
                  </div>
                </div>
              )}
            </div>

            {/* Message Templates */}
            <div className="space-y-2">
              <Label>Message Templates</Label>
              <div className="grid grid-cols-2 gap-2">
                {templates.map((template, idx) => (
                  <Button
                    key={idx}
                    variant="outline"
                    size="sm"
                    onClick={() => applyTemplate(template.message)}
                    className="justify-start text-left h-auto py-2"
                  >
                    <FileText className="h-4 w-4 mr-2" />
                    {template.name}
                  </Button>
                ))}
              </div>
            </div>

            {/* Message Input */}
            <div className="space-y-2">
              <Label htmlFor="message">Message</Label>
              <Textarea
                id="message"
                placeholder="Type your message here..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                rows={6}
                maxLength={1600}
              />
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>{characterCount} / 1600 characters</span>
                <span>{smsCount} SMS message(s)</span>
              </div>
            </div>

            {/* Send Button */}
            <Button
              onClick={sendBulkSMS}
              disabled={isSending || !message.trim() || selectedCustomers.length === 0}
              className="w-full"
              size="lg"
            >
              {isSending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Sending...
                </>
              ) : (
                <>
                  <Send className="mr-2 h-4 w-4" />
                  Send to {selectedCustomers.length} Customer(s)
                </>
              )}
            </Button>
          </CardContent>
        </Card>

        {/* Stats & Quick Actions */}
        <Card>
          <CardHeader>
            <CardTitle>Quick Stats</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm text-slate-600">Selected Customers</span>
                <Badge variant="secondary">{selectedCustomers.length}</Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-slate-600">Message Length</span>
                <Badge variant="secondary">{characterCount} chars</Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-slate-600">SMS Count</span>
                <Badge variant="secondary">{smsCount}</Badge>
              </div>
            </div>
            <div className="pt-4 border-t">
              <h3 className="text-sm font-semibold mb-2">Tips</h3>
              <ul className="text-xs text-slate-600 space-y-1">
                <li>• Keep messages under 160 chars for single SMS</li>
                <li>• Use templates for common messages</li>
                <li>• Test with a small group first</li>
                <li>• Check delivery status in history</li>
              </ul>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Send History */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5" />
            Send History
          </CardTitle>
          <CardDescription>
            Recent bulk SMS campaigns
          </CardDescription>
        </CardHeader>
        <CardContent>
          {history.length === 0 ? (
            <div className="text-center py-8 text-slate-500">
              No send history yet. Send your first bulk SMS to see it here.
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Message</TableHead>
                  <TableHead>Recipients</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Results</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {history.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell>
                      {new Date(item.createdAt).toLocaleString()}
                    </TableCell>
                    <TableCell className="max-w-md truncate">
                      {item.message}
                    </TableCell>
                    <TableCell>{item.recipientCount}</TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          item.status === "completed"
                            ? "default"
                            : item.status === "failed"
                            ? "destructive"
                            : "secondary"
                        }
                      >
                        {item.status}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <span className="text-green-600 flex items-center gap-1">
                          <CheckCircle className="h-3 w-3" />
                          {item.sentCount}
                        </span>
                        {item.failedCount > 0 && (
                          <span className="text-red-600 flex items-center gap-1">
                            <XCircle className="h-3 w-3" />
                            {item.failedCount}
                          </span>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

