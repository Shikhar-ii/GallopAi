import Link from "next/link"
import Image from "next/image"
import { ArrowRight } from "lucide-react"
import { Button } from "@/components/ui/button"

export function CTASection() {
  return (
    <section className="px-4 py-24">
      <div className="mx-auto max-w-4xl rounded-2xl border border-primary/20 bg-gradient-to-b from-primary/5 to-transparent p-12 text-center md:p-16">
        <h2 className="text-balance text-3xl font-bold tracking-tight text-foreground md:text-4xl">
          Start Securing Your Systems Today
        </h2>
        <p className="mx-auto mt-4 max-w-xl text-lg text-muted-foreground">
          Deploy Gallop agents across your Linux infrastructure and get
          real-time AI-powered threat detection within minutes.
        </p>
        <div className="mt-8">
          <Button asChild size="lg" className="gap-2 text-base">
            <Link href="/signup">
              Create Free Account
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>
      </div>
    </section>
  )
}

export function Footer() {
  return (
    <footer className="border-t border-border/50 px-4 py-12">
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-6 md:flex-row md:justify-between">
        <div className="flex items-center gap-2">
          <Image src="/images/Gallop.png" alt="Gallop logo" width={20} height={20} className="rounded" />
          <span className="text-lg font-semibold text-foreground">
            Gallop
          </span>
        </div>
        <nav className="flex gap-6 text-sm text-muted-foreground">
          <Link href="#features" className="transition-colors hover:text-foreground">
            Features
          </Link>
          <Link href="/login" className="transition-colors hover:text-foreground">
            Login
          </Link>
          <Link href="/signup" className="transition-colors hover:text-foreground">
            Sign Up
          </Link>
        </nav>
        <p className="text-sm text-muted-foreground">
          {"2026 Gallop. All rights reserved."}
        </p>
      </div>
    </footer>
  )
}
