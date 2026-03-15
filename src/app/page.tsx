import { EmployeeRateTimeline } from "@/components/employee-rate-timeline"

export default function Page() {
  return (
    <main className="min-h-screen bg-background p-4 md:p-8">
      <div className="mx-auto max-w-4xl">
        <div className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight text-balance">Employee Rate Management</h1>
          <p className="mt-2 text-muted-foreground">Manage employee compensation rates with effective dates</p>
        </div>
        <EmployeeRateTimeline />
      </div>
    </main>
  )
}
