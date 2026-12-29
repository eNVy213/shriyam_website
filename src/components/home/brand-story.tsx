import { Leaf } from 'lucide-react'

export default function BrandStory() {
  return (
    <section className="py-16 sm:py-20 bg-secondary/50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          <div>
            <div className="inline-flex items-center gap-2 text-primary text-sm font-medium mb-4">
              <Leaf className="h-4 w-4" />
              <span>Our Story</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-text-primary mb-6">Rooted in Tradition, Backed by Science</h2>
            <div className="space-y-4 text-text-secondary leading-relaxed">
              <p>[Brand story placeholder — Describe how Shriyam Ayurvedic was founded, the mission to bring authentic Ayurvedic wellness to modern consumers, and the commitment to quality and purity.]</p>
              <p>[Additional story content — Explain the sourcing process, the team&apos;s expertise in Ayurveda, and what makes the brand different from generic supplement companies.]</p>
            </div>
          </div>
          <div className="relative">
            <div className="aspect-[4/3] rounded-2xl bg-gradient-to-br from-primary/10 to-accent/10 flex items-center justify-center border border-border">
              <div className="text-center">
                <Leaf className="h-16 w-16 text-primary/30 mx-auto mb-3" />
                <p className="text-sm text-text-secondary">[Brand image placeholder]</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
