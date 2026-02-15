import { Card, CardContent } from "@/components/ui/card"
import { cn } from "@/lib/utils"
import type { AgentSummary } from "@/lib/types/security"

function formatLastSeen(iso: string) {
  const d = new Date(iso)
  const now = new Date()
  const diff = now.getTime() - d.getTime()
  const minutes = Math.floor(diff / 60000)
  if (minutes < 1) return "Just now"
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  return `${Math.floor(hours / 24)}d ago`
}

export function AgentCard({ agent }: { agent: AgentSummary }) {
  return (
    <Card className="border-zinc-200/70 bg-white/70 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-zinc-900/40 dark:shadow-none">
      <CardContent className="flex flex-col gap-2 p-3">
        <div className="flex items-center justify-between">
          <div className="min-w-0">
            <p className="truncate font-mono text-sm font-semibold text-foreground">
              {agent.hostname}
            </p>
            <p className="font-mono text-xs text-muted-foreground">
              {agent.id}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span
              className={cn(
                "h-2.5 w-2.5 rounded-full",
                agent.status === "online" ? "bg-success" : "bg-muted-foreground"
              )}
            />
            <span
              className={cn(
                "text-xs font-medium",
                agent.status === "online" ? "text-success" : "text-muted-foreground"
              )}
            >
              {agent.status === "online" ? "Online" : "Offline"}
            </span>
          </div>
        </div>

        <div className="flex flex-col gap-1 text-xs text-muted-foreground">
          <span>Malicious events: {agent.threatCount}</span>
          <span>Last seen {formatLastSeen(agent.lastSeen)}</span>
        </div>
      </CardContent>
    </Card>
  )
}

