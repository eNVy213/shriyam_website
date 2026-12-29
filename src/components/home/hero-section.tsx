import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Leaf, ArrowRight } from 'lucide-react'

export default function HeroSection() {
  return (
    <section className="relative bg-gradient-to-br from-background via-secondary/60 to-accent/10 overflow-hidden border-b border-border/60">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24 lg:py-32">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-2 bg-brown/10 text-brown border border-brown/20 rounded-full px-4 py-1.5 text-sm font-medium mb-6">
            <Leaf className="h-4 w-4" />
            <span>Pure Botanical Wellness</span>
          </div>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-text-primary tracking-tight leading-[1.1] mb-6">
            Ancient Wisdom,{' '}
            <span className="text-primary">Modern Wellness</span>
          </h1>
          <p className="text-lg sm:text-xl text-text-secondary leading-relaxed mb-8 max-w-lg">
            Discover authentic Ayurvedic supplements crafted from pure, ethically sourced botanicals for your holistic wellness journey.
          </p>
          <div className="flex flex-wrap gap-4">
            <Button size="lg" asChild>
              <Link href="/shop">Shop Now <ArrowRight className="h-4 w-4" /></Link>
            </Button>
            <Button size="lg" variant="outline" className="border-accent text-accent hover:bg-accent/10 hover:text-text-primary" asChild>
              <Link href="/about">Learn More</Link>
            </Button>
          </div>
        </div>
      </div>
      {/* Decorative circles */}
      <div className="hidden lg:block absolute top-20 right-20 w-72 h-72 bg-primary/10 rounded-full blur-3xl" />
      <div className="hidden lg:block absolute bottom-10 right-40 w-48 h-48 bg-brown/15 rounded-full blur-2xl" />
    </section>
  )
}
