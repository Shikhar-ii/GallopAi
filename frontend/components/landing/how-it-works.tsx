import { UserPlus, Download, Shield } from "lucide-react"

const steps = [
  {
    icon: UserPlus,
    step: "01",
    title: "Create Your Account",
    description:
      "Sign up in seconds and get access to your personal security dashboard.",
  },
  {
    icon: Download,
    step: "02",
    title: "Install the Agent",
    description:
      "Download and install our lightweight agent on your Linux systems with a single command.",
  },
  {
    icon: Shield,
    step: "03",
    title: "Monitor & Protect",
    description:
      "Watch real-time threat detection in action. Get alerts, review scans, and stay protected.",
  },
]

export function HowItWorks() {
  return (
    <section className="border-y border-border/50 bg-secondary/30 px-4 py-24">
      <div className="mx-auto max-w-6xl">
        <div className="mb-16 text-center">
          <h2 className="text-balance text-3xl font-bold tracking-tight text-foreground md:text-4xl">
            Up and Running in Minutes
          </h2>
          <p className="mt-4 text-lg text-muted-foreground">
            Three simple steps to secure your infrastructure.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {steps.map((item, index) => (
            <div
              key={item.step}
              className="relative flex flex-col items-center rounded-xl border border-border/60 bg-background/75 p-6 text-center shadow-sm"
            >
              {/* Connector line */}
              {index < steps.length - 1 && (
                <div className="absolute left-[calc(50%+40px)] top-8 hidden h-[2px] w-[calc(100%-80px)] bg-gradient-to-r from-primary/40 to-primary/10 md:block" />
              )}
              <div className="relative mb-6 flex h-16 w-16 items-center justify-center rounded-full border border-primary/30 bg-primary/10">
                <item.icon className="h-7 w-7 text-primary" />
                <span className="absolute -right-1 -top-1 flex h-6 w-6 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                  {item.step}
                </span>
              </div>
              <h3 className="mb-3 text-xl font-semibold text-foreground">
                {item.title}
              </h3>
              <p className="max-w-xs leading-relaxed text-muted-foreground">
                {item.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
