import { ArrowDownRight, ArrowUpRight, ShieldCheck } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { cn } from "@/lib/utils"

function scoreStyle(score: number) {
  if (score >= 90) {
    return {
      stroke: "hsl(var(--success))",
      text: "text-success",
    }
  }

  if (score >= 70) {
    return {
      stroke: "hsl(var(--warning))",
      text: "text-warning",
    }
  }

  return {
    stroke: "hsl(var(--destructive))",
    text: "text-destructive",
  }
}

export function HealthScoreGaugeCard({
  score,
  trend = 2,
}: {
  score: number
  trend?: number
}) {
  const bounded = Math.max(0, Math.min(100, score))
  const radius = 32
  const circumference = 2 * Math.PI * radius
  const dashOffset = circumference - (bounded / 100) * circumference
  const style = scoreStyle(bounded)
  const trendUp = trend >= 0

  return (
    <Card className="border-zinc-200/70 bg-white/70 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-zinc-900/40 dark:shadow-none">
      <CardContent className="flex items-center gap-2 p-3">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-sm bg-success/10">
          <ShieldCheck className="h-6 w-6 text-success" />
        </div>

        <div className="flex items-center gap-2">
          <div className="relative h-20 w-20 shrink-0">
            <svg className="h-20 w-20 -rotate-90" viewBox="0 0 80 80" aria-label="Health score gauge">
              <circle
                cx="40"
                cy="40"
                r={radius}
                fill="none"
                stroke="hsl(var(--muted))"
                strokeWidth="7"
              />
              <circle
                cx="40"
                cy="40"
                r={radius}
                fill="none"
                stroke={style.stroke}
                strokeWidth="7"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                className="transition-all duration-500"
              />
            </svg>
            <span className={cn("absolute inset-0 grid place-items-center text-sm font-semibold", style.text)}>
              {bounded}%
            </span>
          </div>

          <div>
            <p className="text-sm text-muted-foreground">Health Score</p>
            <div className={cn("mt-1 flex items-center gap-1 text-xs font-medium", trendUp ? "text-success" : "text-destructive")}>
              {trendUp ? <ArrowUpRight className="h-3.5 w-3.5" /> : <ArrowDownRight className="h-3.5 w-3.5" />}
              <span>{`${trendUp ? "+" : ""}${trend}% from last hour`}</span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
