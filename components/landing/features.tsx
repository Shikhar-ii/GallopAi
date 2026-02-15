import { Activity, Brain, LayoutDashboard } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

const features = [
  {
    icon: Activity,
    title: "Real-Time Monitoring",
    description:
      "Lightweight agents continuously scan your Linux systems, streaming telemetry data to Elasticsearch for instant analysis and alerting.",
  },
  {
    icon: Brain,
    title: "AI Threat Detection",
    description:
      "Jina AI models analyze system behavior patterns to identify malware, intrusions, privilege escalation, and network anomalies before they cause damage.",
  },
  {
    icon: LayoutDashboard,
    title: "Centralized Dashboard",
    description:
      "Monitor all your agents, review threat alerts, track protection history, and dive into scan history details from a single unified interface.",
  },
]

export function Features() {
  return (
    <section id="features" className="px-4 py-24">
      <div className="mx-auto max-w-6xl">
        <div className="mb-16 text-center">
          <h2 className="text-balance text-3xl font-bold tracking-tight text-foreground md:text-4xl">
            Enterprise Security, Simplified
          </h2>
          <p className="mt-4 text-lg text-muted-foreground">
            Everything you need to secure your Linux infrastructure in one
            platform.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {features.map((feature) => (
            <Card
              key={feature.title}
              className="border-border/50 bg-card/50 backdrop-blur-sm transition-colors hover:border-primary/30"
            >
              <CardHeader>
                <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
                  <feature.icon className="h-6 w-6 text-primary" />
                </div>
                <CardTitle className="text-xl">{feature.title}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="leading-relaxed text-muted-foreground">
                  {feature.description}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  )
}
