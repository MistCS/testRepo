"use client"

import type React from "react"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Calendar, DollarSign, MoreVertical, Plus, Trash2, Edit } from "lucide-react"
import { cn } from "@/lib/utils"

type RateEntry = {
  id: string
  rate: number
  effectiveDate: string
  endDate?: string
  type: "hourly" | "salary"
  note?: string
}

export function EmployeeRateTimeline() {
  const [rates, setRates] = useState<RateEntry[]>([
    {
      id: "1",
      rate: 75000,
      effectiveDate: "2024-01-01",
      type: "salary",
      note: "Annual review increase",
    },
    {
      id: "2",
      rate: 70000,
      effectiveDate: "2023-01-01",
      endDate: "2023-12-31",
      type: "salary",
      note: "Starting rate",
    },
    {
      id: "3",
      rate: 65000,
      effectiveDate: "2022-06-01",
      endDate: "2022-12-31",
      type: "salary",
      note: "Initial hire",
    },
  ])

  const [isOpen, setIsOpen] = useState(false)
  const [editingRate, setEditingRate] = useState<RateEntry | null>(null)
  const [formError, setFormError] = useState("")
  const [formData, setFormData] = useState({
    rate: "",
    effectiveDate: "",
    endDate: "",
    type: "hourly" as "hourly" | "salary",
    note: "",
  })

  const sortedRates = [...rates].sort(
    (a, b) => new Date(a.effectiveDate).getTime() - new Date(b.effectiveDate).getTime(),
  )

  // Calculate timeline range
  const getTimelineRange = () => {
    if (sortedRates.length === 0) return { start: new Date(), end: new Date(), totalDays: 0 }

    const start = new Date(sortedRates[0].effectiveDate)
    const lastRate = sortedRates[sortedRates.length - 1]
    const end = lastRate.endDate ? new Date(lastRate.endDate) : new Date()

    const totalDays = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24))

    return { start, end, totalDays }
  }

  const { start: timelineStart, totalDays } = getTimelineRange()

  // Calculate block position and width
  const getBlockStyle = (rate: RateEntry) => {
    const startDate = new Date(rate.effectiveDate)
    const endDate = rate.endDate ? new Date(rate.endDate) : new Date()

    const daysFromStart = Math.ceil((startDate.getTime() - timelineStart.getTime()) / (1000 * 60 * 60 * 24))
    const duration = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24))

    const left = (daysFromStart / totalDays) * 100
    const width = (duration / totalDays) * 100

    return { left: `${left}%`, width: `${Math.max(width, 5)}%` }
  }

  const validateDates = (effectiveDate: string, endDate: string | undefined, excludeId?: string): string | null => {
    // Validate start date is before end date
    if (endDate && new Date(effectiveDate) >= new Date(endDate)) {
      return "Start date must be before end date"
    }

    // Check for overlaps with existing rates
    const startDate = new Date(effectiveDate)
    const finishDate = endDate ? new Date(endDate) : null

    for (const rate of rates) {
      // Skip the rate being edited
      if (excludeId && rate.id === excludeId) continue

      const rateStart = new Date(rate.effectiveDate)
      const rateEnd = rate.endDate ? new Date(rate.endDate) : null

      // Check if periods overlap
      // Case 1: New period starts during existing period
      if (startDate >= rateStart && (rateEnd === null || startDate <= rateEnd)) {
        return `Overlaps with existing rate from ${formatDate(rate.effectiveDate)}${rate.endDate ? ` to ${formatDate(rate.endDate)}` : ""}`
      }

      // Case 2: New period ends during existing period
      if (finishDate && finishDate >= rateStart && (rateEnd === null || finishDate <= rateEnd)) {
        return `Overlaps with existing rate from ${formatDate(rate.effectiveDate)}${rate.endDate ? ` to ${formatDate(rate.endDate)}` : ""}`
      }

      // Case 3: New period completely encompasses existing period
      if (startDate <= rateStart && (finishDate === null || (rateEnd && finishDate >= rateEnd))) {
        return `Overlaps with existing rate from ${formatDate(rate.effectiveDate)}${rate.endDate ? ` to ${formatDate(rate.endDate)}` : ""}`
      }
    }

    return null
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    const validationError = validateDates(formData.effectiveDate, formData.endDate || undefined, editingRate?.id)

    if (validationError) {
      setFormError(validationError)
      return
    }

    if (editingRate) {
      setRates(
        rates.map((r) =>
          r.id === editingRate.id
            ? {
                ...r,
                ...formData,
                rate: Number.parseFloat(formData.rate),
                endDate: formData.endDate || undefined,
              }
            : r,
        ),
      )
    } else {
      const newRate: RateEntry = {
        id: Date.now().toString(),
        rate: Number.parseFloat(formData.rate),
        effectiveDate: formData.effectiveDate,
        endDate: formData.endDate || undefined,
        type: formData.type,
        note: formData.note,
      }
      setRates([...rates, newRate])
    }

    resetForm()
  }

  const handleEdit = (rate: RateEntry) => {
    setEditingRate(rate)
    setFormData({
      rate: rate.rate.toString(),
      effectiveDate: rate.effectiveDate,
      endDate: rate.endDate || "",
      type: rate.type,
      note: rate.note || "",
    })
    setIsOpen(true)
  }

  const handleDelete = (id: string) => {
    setRates(rates.filter((r) => r.id !== id))
  }

  const resetForm = () => {
    setFormData({
      rate: "",
      effectiveDate: "",
      endDate: "",
      type: "hourly",
      note: "",
    })
    setEditingRate(null)
    setFormError("")
    setIsOpen(false)
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount)
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      month: "short",
      year: "numeric",
    })
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Rate History</CardTitle>
            <CardDescription>Track compensation changes over time</CardDescription>
          </div>
          <Dialog
            open={isOpen}
            onOpenChange={(open) => {
              if (!open) resetForm()
              setIsOpen(open)
            }}
          >
            <DialogTrigger asChild>
              <Button size="sm" className="gap-2">
                <Plus className="h-4 w-4" />
                Add Rate
              </Button>
            </DialogTrigger>
            <DialogContent>
              <form onSubmit={handleSubmit}>
                <DialogHeader>
                  <DialogTitle>{editingRate ? "Edit Rate" : "Add New Rate"}</DialogTitle>
                  <DialogDescription>
                    {editingRate ? "Update the rate information below" : "Enter the new rate information below"}
                  </DialogDescription>
                </DialogHeader>

                <div className="space-y-4 py-4">
                  {formError && (
                    <div className="rounded-lg bg-destructive/10 border border-destructive/20 p-3 text-sm text-destructive">
                      {formError}
                    </div>
                  )}

                  <div className="space-y-2">
                    <Label htmlFor="rate">Rate Amount</Label>
                    <div className="relative">
                      <DollarSign className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="rate"
                        type="number"
                        step="0.01"
                        placeholder="50000"
                        value={formData.rate}
                        onChange={(e) => setFormData({ ...formData, rate: e.target.value })}
                        className="pl-9"
                        required
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="effectiveDate">Start Date</Label>
                      <div className="relative">
                        <Calendar className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                        <Input
                          id="effectiveDate"
                          type="date"
                          value={formData.effectiveDate}
                          onChange={(e) => {
                            setFormData({ ...formData, effectiveDate: e.target.value })
                            setFormError("")
                          }}
                          className="pl-9"
                          required
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="endDate">End Date (Optional)</Label>
                      <div className="relative">
                        <Calendar className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                        <Input
                          id="endDate"
                          type="date"
                          value={formData.endDate}
                          onChange={(e) => {
                            setFormData({ ...formData, endDate: e.target.value })
                            setFormError("")
                          }}
                          className="pl-9"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label>Rate Type</Label>
                    <div className="flex gap-4">
                      <label className="flex items-center gap-2">
                        <input
                          type="radio"
                          value="hourly"
                          checked={formData.type === "hourly"}
                          onChange={(e) => setFormData({ ...formData, type: "hourly" })}
                          className="h-4 w-4"
                        />
                        <span className="text-sm">Hourly</span>
                      </label>
                      <label className="flex items-center gap-2">
                        <input
                          type="radio"
                          value="salary"
                          checked={formData.type === "salary"}
                          onChange={(e) => setFormData({ ...formData, type: "salary" })}
                          className="h-4 w-4"
                        />
                        <span className="text-sm">Salary</span>
                      </label>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="note">Note (Optional)</Label>
                    <Input
                      id="note"
                      placeholder="Annual review, promotion, etc."
                      value={formData.note}
                      onChange={(e) => setFormData({ ...formData, note: e.target.value })}
                    />
                  </div>
                </div>

                <DialogFooter>
                  <Button type="button" variant="outline" onClick={resetForm}>
                    Cancel
                  </Button>
                  <Button type="submit">{editingRate ? "Update Rate" : "Add Rate"}</Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </CardHeader>

      <CardContent>
        {sortedRates.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <DollarSign className="mb-4 h-12 w-12 text-muted-foreground/50" />
            <p className="text-sm text-muted-foreground">No rate history yet</p>
            <p className="text-xs text-muted-foreground">Add your first rate to get started</p>
          </div>
        ) : (
          <div className="space-y-8">
            <div className="relative pt-16 pb-8">
              <div className="absolute top-1/2 left-0 right-0 h-1 bg-border" />

              {sortedRates.map((rate, index) => {
                const style = getBlockStyle(rate)
                const isLatest = index === sortedRates.length - 1 && !rate.endDate

                return (
                  <div
                    key={rate.id}
                    className="absolute top-1/2 -translate-y-1/2"
                    style={{ left: style.left, width: style.width }}
                  >
                    <div
                      className={cn(
                        "relative h-16 rounded-lg border-2 transition-all hover:scale-105 cursor-pointer group",
                        isLatest ? "bg-emerald-500 border-emerald-600" : "bg-primary border-primary",
                      )}
                    >
                      <div className="absolute -top-16 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-10">
                        <div className="bg-popover border rounded-lg shadow-lg p-3 whitespace-nowrap">
                          <p className="font-bold text-sm">{formatCurrency(rate.rate)}</p>
                          <p className="text-xs text-muted-foreground">{rate.type}</p>
                          <p className="text-xs text-muted-foreground mt-1">
                            {formatDate(rate.effectiveDate)}
                            {rate.endDate && ` - ${formatDate(rate.endDate)}`}
                            {!rate.endDate && " - Present"}
                          </p>
                          {rate.note && <p className="text-xs text-muted-foreground mt-1 italic">{rate.note}</p>}
                        </div>
                      </div>

                      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="secondary" size="icon" className="h-8 w-8 rounded-full shadow-md">
                              <MoreVertical className="h-4 w-4" />
                              <span className="sr-only">Open menu</span>
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="center">
                            <DropdownMenuItem onClick={() => handleEdit(rate)}>
                              <Edit className="mr-2 h-4 w-4" />
                              Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => handleDelete(rate.id)}
                              className="text-destructive focus:text-destructive"
                            >
                              <Trash2 className="mr-2 h-4 w-4" />
                              Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>

                      {isLatest && (
                        <span className="absolute -top-8 left-1/2 -translate-x-1/2 rounded-full bg-emerald-500 px-3 py-1 text-xs font-semibold text-white whitespace-nowrap">
                          Current
                        </span>
                      )}
                    </div>

                    <div className="absolute -bottom-8 left-0 text-xs text-muted-foreground whitespace-nowrap">
                      {formatDate(rate.effectiveDate)}
                    </div>
                    {rate.endDate && (
                      <div className="absolute -bottom-8 right-0 text-xs text-muted-foreground whitespace-nowrap">
                        {formatDate(rate.endDate)}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>

            <div className="space-y-3 pt-8">
              {sortedRates.map((rate, index) => {
                const previousRate = index > 0 ? sortedRates[index - 1] : null
                const change = previousRate ? ((rate.rate - previousRate.rate) / previousRate.rate) * 100 : 0
                const isLatest = index === sortedRates.length - 1 && !rate.endDate

                return (
                  <div
                    key={rate.id}
                    className={cn(
                      "flex items-center justify-between p-4 rounded-lg border",
                      isLatest && "border-emerald-500 bg-emerald-50/50 dark:bg-emerald-950/20",
                    )}
                  >
                    <div className="flex items-center gap-4">
                      <div
                        className={cn(
                          "flex h-10 w-10 items-center justify-center rounded-full",
                          isLatest ? "bg-emerald-500/20" : "bg-muted",
                        )}
                      >
                        <DollarSign
                          className={cn("h-5 w-5", isLatest ? "text-emerald-600" : "text-muted-foreground")}
                        />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="font-bold text-lg">{formatCurrency(rate.rate)}</p>
                          <span className="text-xs text-muted-foreground uppercase">{rate.type}</span>
                          {change !== 0 && (
                            <span
                              className={cn(
                                "rounded-full px-2 py-0.5 text-xs font-semibold",
                                change > 0
                                  ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-400"
                                  : "bg-red-100 text-red-700 dark:bg-red-900/50 dark:text-red-400",
                              )}
                            >
                              {change > 0 ? "+" : ""}
                              {change.toFixed(1)}%
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-muted-foreground">
                          {formatDate(rate.effectiveDate)}
                          {rate.endDate && ` - ${formatDate(rate.endDate)}`}
                          {!rate.endDate && " - Present"}
                        </p>
                        {rate.note && <p className="text-xs text-muted-foreground italic mt-1">{rate.note}</p>}
                      </div>
                    </div>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8">
                          <MoreVertical className="h-4 w-4" />
                          <span className="sr-only">Open menu</span>
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => handleEdit(rate)}>
                          <Edit className="mr-2 h-4 w-4" />
                          Edit
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => handleDelete(rate.id)}
                          className="text-destructive focus:text-destructive"
                        >
                          <Trash2 className="mr-2 h-4 w-4" />
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
