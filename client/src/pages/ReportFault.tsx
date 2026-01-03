import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useCreateTicket } from "@/hooks/use-tickets";
import { useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { MapPin, Camera, Loader2 } from "lucide-react";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";

const faultFormSchema = z.object({
  name: z.string().min(2, "Name is required"),
  phoneNumber: z.string().min(10, "Valid phone number is required"),
  accountNumber: z.string().min(1, "Account number is required"),
  issueType: z.string().min(1, "Issue type is required"),
  description: z.string().min(10, "Please provide a detailed description"),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
});

export default function ReportFault() {
  const [, setLocation] = useLocation();
  const createTicket = useCreateTicket();
  const { toast } = useToast();
  const [gettingLocation, setGettingLocation] = useState(false);

  const form = useForm<z.infer<typeof faultFormSchema>>({
    resolver: zodResolver(faultFormSchema),
    defaultValues: {
      name: "",
      phoneNumber: "",
      accountNumber: "",
      issueType: "",
      description: "",
      lat: 0,
      lng: 0,
    },
  });

  const getLocation = () => {
    setGettingLocation(true);
    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          form.setValue("lat", position.coords.latitude);
          form.setValue("lng", position.coords.longitude);
          setGettingLocation(false);
          toast({
            title: "Location Acquired",
            description: `Coordinates: ${position.coords.latitude.toFixed(4)}, ${position.coords.longitude.toFixed(4)}`,
          });
        },
        (error) => {
          console.error("Error getting location", error);
          setGettingLocation(false);
          toast({
            title: "Location Error",
            description: "Could not retrieve your location. Please enter manually or try again.",
            variant: "destructive",
          });
        }
      );
    } else {
      setGettingLocation(false);
      toast({
        title: "Not Supported",
        description: "Geolocation is not supported by your browser.",
        variant: "destructive",
      });
    }
  };

  const onSubmit = (values: z.infer<typeof faultFormSchema>) => {
    // Generate a temporary ticket number (In production, backend does this, but for MVP display immediately)
    const ticketNumber = `WS-${new Date().getFullYear()}-${Math.floor(Math.random() * 10000)}`;
    
    createTicket.mutate({
      ...values,
      ticketNumber, // This might be ignored by backend if it generates one, but conforming to types
      status: "submitted",
      severity: 3, // Default to medium severity
      photos: [], // Placeholder for now
    }, {
      onSuccess: () => {
        setLocation("/tickets");
      }
    });
  };

  return (
    <div className="p-6 md:p-8 max-w-3xl mx-auto space-y-6">
      <div className="space-y-2">
        <h1 className="text-3xl font-display font-bold text-slate-900">Report a Fault</h1>
        <p className="text-slate-500">Submit details about infrastructure issues for immediate attention.</p>
      </div>

      <Card className="border-none shadow-md">
        <CardHeader>
          <CardTitle>Issue Details</CardTitle>
          <CardDescription>Provide as much information as possible to help our team respond.</CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              {/* Customer Information */}
              <div className="space-y-4 pb-4 border-b">
                <h3 className="text-lg font-semibold text-slate-900">Customer Information</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Name</FormLabel>
                        <FormControl>
                          <Input placeholder="Full name" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="phoneNumber"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Phone Number</FormLabel>
                        <FormControl>
                          <Input placeholder="254712345678" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="accountNumber"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Account Number</FormLabel>
                        <FormControl>
                          <Input placeholder="TUR-ACC-YYYY-XXXXXX" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <FormField
                  control={form.control}
                  name="issueType"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Issue Type</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select type of fault" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="leak">Water Leak</SelectItem>
                          <SelectItem value="burst">Pipe Burst</SelectItem>
                          <SelectItem value="blockage">Sewer Blockage</SelectItem>
                          <SelectItem value="no_water">No Water Supply</SelectItem>
                          <SelectItem value="quality">Water Quality</SelectItem>
                          <SelectItem value="meter">Meter Issue</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="space-y-2">
                  <FormLabel>Location</FormLabel>
                  <div className="flex gap-2">
                    <Button 
                      type="button" 
                      variant="outline" 
                      className="w-full border-dashed border-slate-300"
                      onClick={getLocation}
                      disabled={gettingLocation}
                    >
                      {gettingLocation ? (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      ) : (
                        <MapPin className="mr-2 h-4 w-4 text-primary" />
                      )}
                      {form.watch("lat") !== 0 ? "Update Location" : "Use Current Location"}
                    </Button>
                  </div>
                  {form.watch("lat") !== 0 && (
                    <p className="text-xs text-muted-foreground">
                      Lat: {form.watch("lat").toFixed(6)}, Lng: {form.watch("lng").toFixed(6)}
                    </p>
                  )}
                  <FormMessage>{form.formState.errors.lat?.message}</FormMessage>
                </div>
              </div>

              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder="Describe the issue, landmarks, or specific access instructions..." 
                        className="min-h-[120px]"
                        {...field} 
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="space-y-2">
                <FormLabel>Photos (Optional)</FormLabel>
                <div className="border-2 border-dashed border-slate-200 rounded-xl p-8 flex flex-col items-center justify-center text-slate-400 bg-slate-50/50 hover:bg-slate-50 transition-colors cursor-pointer">
                  <Camera className="h-8 w-8 mb-2" />
                  <span className="text-sm font-medium">Click to upload photos</span>
                  <span className="text-xs">JPG, PNG up to 5MB</span>
                </div>
              </div>

              <div className="pt-4 flex justify-end">
                <Button 
                  type="submit" 
                  size="lg" 
                  className="w-full md:w-auto px-8"
                  disabled={createTicket.isPending}
                >
                  {createTicket.isPending ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Submitting...
                    </>
                  ) : (
                    "Submit Report"
                  )}
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
