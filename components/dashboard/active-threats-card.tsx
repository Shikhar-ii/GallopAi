import { AlertTriangle } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { cn } from "@/lib/utils"

export function ActiveThreatsCard({ count }: { count: number }) {
  const hasThreats = count > 0

  return (
    <Card
      className={cn(
        "border-zinc-200/70 bg-white/70 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-zinc-900/40 dark:shadow-none",
      )}
    >
      <CardContent className="flex items-center gap-2 p-3">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-sm bg-destructive/10">
          <AlertTriangle className="h-6 w-6 text-destructive" />
        </div>

        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <p className="text-sm text-muted-foreground">Active Threats</p>
            <span className="relative flex h-2.5 w-2.5">
              <span className="absolute inline-flex h-full w-full rounded-full bg-red-500 opacity-70 animate-ping [animation-duration:1.5s]" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-red-500" />
            </span>
            <span className="text-xs font-medium text-red-500">Live</span>
          </div>

          <p className={cn("text-2xl font-bold", hasThreats ? "text-destructive" : "text-foreground")}>
            {count}
          </p>
          <p className="text-xs text-muted-foreground">Requires attention</p>
        </div>
      </CardContent>
    </Card>
  )
}
