import React, { useState, useEffect } from 'react'
import { 
  Card, 
  CardContent, 
  CardDescription, 
  CardHeader, 
  CardTitle 
} from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table'
import { 
  Dialog, 
  DialogContent, 
  DialogDescription, 
  DialogFooter, 
  DialogHeader, 
  DialogTitle,
  DialogTrigger 
} from '@/components/ui/dialog'
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from '@/components/ui/select'
import { Label } from '@/components/ui/label'
import { 
  Users, 
  UserPlus, 
  Shield, 
  Clock, 
  MapPin, 
  Activity,
  Smartphone,
  AlertCircle,
  CheckCircle2
} from 'lucide-react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'

interface StaffMember {
  id: number
  firstName: string
  lastName: string
  email: string
  phone: string
  role: string
  isActive: boolean
  enable2FA: boolean
  slotNumber: number | null
  lastLogin: string | null
  lastLoginIp: string | null
  createdAt: string
}

interface RoleCapacity {
  [key: string]: {
    current: number
    max: number
  }
}

export function StaffManagement() {
  const queryClient = useQueryClient()
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    role: '',
    enable2FA: false,
  })

  // Fetch staff members
  const { data: staffMembers = [], isLoading } = useQuery<StaffMember[]>({
    queryKey: ['staff'],
    queryFn: async () => {
      const res = await fetch('/api/staff')
      if (!res.ok) throw new Error('Failed to fetch staff')
      return res.json()
    },
  })

  // Fetch role capacity
  const { data: roleCapacity = {} } = useQuery<RoleCapacity>({
    queryKey: ['staff', 'role-capacity'],
    queryFn: async () => {
      const res = await fetch('/api/staff/role-capacity')
      if (!res.ok) throw new Error('Failed to fetch role capacity')
      return res.json()
    },
  })

  // Create staff mutation
  const createStaffMutation = useMutation({
    mutationFn: async (data: typeof formData) => {
      const res = await fetch('/api/staff', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      if (!res.ok) {
        const error = await res.json()
        throw new Error(error.message || 'Failed to create staff')
      }
      return res.json()
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['staff'] })
      setIsDialogOpen(false)
      setFormData({
        firstName: '',
        lastName: '',
        email: '',
        phone: '',
        role: '',
        enable2FA: false,
      })
    },
  })

  const getAvailableSlots = (role: string) => {
    const capacity = roleCapacity[role]
    return capacity ? capacity.max - capacity.current : 0
  }

  const formatDate = (dateString: string | null) => {
    if (!dateString) return 'Never'
    return new Date(dateString).toLocaleString('en-KE')
  }

  const roleLabels: Record<string, string> = {
    admin: 'Admin',
    supervisor: 'Supervisor',
    billing_officer: 'Billing Officer',
    field_manager: 'Field Manager',
    customer_service: 'Customer Service',
  }

  if (isLoading) {
    return <div className="p-6">Loading...</div>
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Staff Management</h1>
          <p className="text-muted-foreground">
            Manage system access for Turkana Water & Sewerage staff
          </p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <UserPlus className="w-4 h-4 mr-2" />
              Add Staff Member
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Add New Staff Member</DialogTitle>
              <DialogDescription>
                Limited to 2-3 staff members per role
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="firstName">First Name</Label>
                <Input
                  id="firstName"
                  value={formData.firstName}
                  onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="lastName">Last Name</Label>
                <Input
                  id="lastName"
                  value={formData.lastName}
                  onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="phone">Phone</Label>
                <Input
                  id="phone"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="role">Role</Label>
                <Select
                  value={formData.role}
                  onValueChange={(value) => setFormData({ ...formData, role: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select role" />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(roleLabels).map(([value, label]) => {
                      const slots = getAvailableSlots(value)
                      return (
                        <SelectItem key={value} value={value} disabled={slots === 0}>
                          {label} {slots > 0 && `(${slots} slot${slots > 1 ? 's' : ''} available)`}
                        </SelectItem>
                      )
                    })}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="enable2FA"
                  checked={formData.enable2FA}
                  onChange={(e) => setFormData({ ...formData, enable2FA: e.target.checked })}
                  className="rounded"
                />
                <Label htmlFor="enable2FA">Enable Two-Factor Authentication</Label>
              </div>
              {formData.role && (
                <div className="text-sm text-muted-foreground">
                  Available slots: {getAvailableSlots(formData.role)}
                </div>
              )}
            </div>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setIsDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button
                onClick={() => createStaffMutation.mutate(formData)}
                disabled={createStaffMutation.isPending}
              >
                {createStaffMutation.isPending ? 'Creating...' : 'Create Staff'}
              </Button>
            </DialogFooter>
            {createStaffMutation.isError && (
              <div className="text-sm text-red-600 mt-2">
                {createStaffMutation.error?.message}
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>

      {/* Role Capacity Overview */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        {Object.entries(roleLabels).map(([role, label]) => {
          const capacity = roleCapacity[role] || { current: 0, max: 0 }
          const isFull = capacity.current >= capacity.max
          return (
            <Card key={role}>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-sm font-medium">{label}</div>
                    <div className="text-2xl font-bold">{capacity.current}/{capacity.max}</div>
                  </div>
                  <div className={`p-2 rounded-full ${
                    isFull ? 'bg-red-100' : 'bg-green-100'
                  }`}>
                    <Users className={`w-4 h-4 ${
                      isFull ? 'text-red-600' : 'text-green-600'
                    }`} />
                  </div>
                </div>
                <div className="mt-2 text-xs text-muted-foreground">
                  {getAvailableSlots(role)} slots available
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>

      {/* Staff List */}
      <Card>
        <CardHeader>
          <CardTitle>Active Staff Members</CardTitle>
          <CardDescription>
            Current staff with system access
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Contact</TableHead>
                <TableHead>Last Login</TableHead>
                <TableHead>Access Details</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {staffMembers.map((staff) => (
                <TableRow key={staff.id}>
                  <TableCell className="font-medium">
                    <div className="flex items-center gap-2">
                      <Shield className="w-4 h-4" />
                      {staff.firstName} {staff.lastName}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="secondary" className="capitalize">
                      {roleLabels[staff.role] || staff.role}
                    </Badge>
                    {staff.slotNumber && (
                      <div className="text-xs text-muted-foreground">
                        Slot #{staff.slotNumber}
                      </div>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="space-y-1">
                      <div className="flex items-center gap-1">
                        <Smartphone className="w-3 h-3" />
                        <span className="text-sm">{staff.phone}</span>
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {staff.email}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      <span className="text-sm">{formatDate(staff.lastLogin)}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    {staff.lastLoginIp ? (
                      <div className="flex items-center gap-1">
                        <MapPin className="w-3 h-3" />
                        <span className="text-sm">{staff.lastLoginIp}</span>
                      </div>
                    ) : (
                      <span className="text-sm text-muted-foreground">-</span>
                    )}
                    {staff.enable2FA && (
                      <div className="flex items-center gap-1 mt-1">
                        <CheckCircle2 className="w-3 h-3 text-green-600" />
                        <span className="text-xs text-green-600">2FA Enabled</span>
                      </div>
                    )}
                  </TableCell>
                  <TableCell>
                    <Badge variant={staff.isActive ? 'default' : 'secondary'}>
                      {staff.isActive ? 'Active' : 'Inactive'}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Button variant="outline" size="sm">
                      <Activity className="w-3 h-3 mr-1" />
                      Activity
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Access Control Settings */}
      <Card>
        <CardHeader>
          <CardTitle>Access Control Settings</CardTitle>
          <CardDescription>
            Configure staff access restrictions
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Allowed IP Addresses</Label>
              <Input placeholder="192.168.1.100, 192.168.1.101" />
              <p className="text-xs text-muted-foreground">
                Only these IPs can access staff portal
              </p>
            </div>
            <div className="space-y-2">
              <Label>Working Hours</Label>
              <div className="flex gap-2">
                <Input type="time" defaultValue="08:00" />
                <span className="self-center">to</span>
                <Input type="time" defaultValue="17:00" />
              </div>
            </div>
          </div>
          
          <div className="flex items-center space-x-2">
            <input type="checkbox" id="require-2fa" defaultChecked className="rounded" />
            <Label htmlFor="require-2fa" className="font-normal">
              Require Two-Factor Authentication for all staff
            </Label>
          </div>
          
          <div className="flex items-center space-x-2">
            <input type="checkbox" id="session-timeout" defaultChecked className="rounded" />
            <Label htmlFor="session-timeout" className="font-normal">
              Auto-logout after 30 minutes of inactivity
            </Label>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

