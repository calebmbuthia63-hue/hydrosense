import React, { useState, useEffect } from 'react'
import { Clock, Calendar } from 'lucide-react'
import { cn } from '@/lib/utils'

interface DateTimeDisplayProps {
  variant?: 'compact' | 'full' | 'admin'
  showTimezone?: boolean
  className?: string
}

export function DateTimeDisplay({ 
  variant = 'compact', 
  showTimezone = true,
  className 
}: DateTimeDisplayProps) {
  const [currentDateTime, setCurrentDateTime] = useState(new Date())

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentDateTime(new Date())
    }, 1000)

    return () => clearInterval(timer)
  }, [])

  // Format for Turkana (Kenya)
  const formatDate = (date: Date) => {
    return date.toLocaleDateString('en-KE', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    })
  }

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString('en-KE', {
      hour12: true,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    })
  }

  const timezone = 'EAT (GMT+3)'

  if (variant === 'compact') {
    return (
      <div className={cn("flex items-center gap-2", className)}>
        <Clock className="w-4 h-4 text-slate-300" />
        <span className="text-sm font-medium text-slate-200">
          {formatTime(currentDateTime)}
        </span>
        <Calendar className="w-4 h-4 ml-2 text-slate-300" />
        <span className="text-sm text-slate-300">
          {currentDateTime.toLocaleDateString('en-KE')}
        </span>
      </div>
    )
  }

  return (
    <div className={cn("p-4 bg-card rounded-lg border", className)}>
      <div className="flex items-center justify-between mb-2">
        <h3 className="font-semibold">System Time</h3>
        {showTimezone && (
          <span className="text-sm text-muted-foreground bg-secondary px-2 py-1 rounded">
            {timezone}
          </span>
        )}
      </div>
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <Clock className="w-5 h-5 text-primary" />
          <div>
            <div className="text-2xl font-bold tracking-tight">
              {formatTime(currentDateTime)}
            </div>
            <div className="text-sm text-muted-foreground">Current Time</div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Calendar className="w-5 h-5 text-primary" />
          <div>
            <div className="text-lg font-medium">
              {formatDate(currentDateTime)}
            </div>
            <div className="text-sm text-muted-foreground">Current Date</div>
          </div>
        </div>
      </div>
    </div>
  )
}

// Use in Layout Header
export function HeaderDateTime() {
  return (
    <div className="flex items-center gap-4">
      <DateTimeDisplay variant="compact" />
      <div className="h-6 w-px bg-border" />
      <div className="text-sm">
        <div className="font-medium">Turkana Water & Sewerage Co.</div>
        <div className="text-muted-foreground">Utility Management System</div>
      </div>
    </div>
  )
}

