import { Navbar } from "@/components/landing/navbar"
import { HeroScrollSection } from "@/components/landing/hero-scroll"
import { Features } from "@/components/landing/features"
import { CTASection, Footer } from "@/components/landing/cta-footer"

export default function Page() {
  return (
    <div className="min-h-screen bg-transparent">
      <Navbar />
      <main>
        <HeroScrollSection />
        <Features />
        <CTASection />
      </main>
      <Footer />
    </div>
  )
}
