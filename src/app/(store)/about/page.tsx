import { Metadata } from 'next'
import Breadcrumbs from '@/components/layout/breadcrumbs'
import { Leaf, ShieldCheck, Sparkles } from 'lucide-react'

export const metadata: Metadata = {
  title: 'About Us',
  description: 'Learn about Shriyam Ayurvedic, our philosophy, sourcing, and commitment to authentic Ayurvedic wellness.',
}

export default function AboutPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <Breadcrumbs items={[{ label: 'Home', href: '/' }, { label: 'About Us' }]} />

      <div className="mt-8 space-y-8">
        <div>
          <span className="inline-flex items-center gap-1.5 text-sm font-medium text-primary mb-2">
            <Leaf className="h-4 w-4" /> Our Heritage
          </span>
          <h1 className="text-3xl sm:text-4xl font-bold text-text-primary mb-4">About Shriyam Ayurvedic</h1>
          <p className="text-text-secondary leading-relaxed">
            [Brand Story Placeholder — Replace with Shriyam Ayurvedic&apos;s authentic founding story, mission, and heritage via the Admin Content Management panel.]
          </p>
        </div>

        <div className="grid sm:grid-cols-2 gap-6">
          <div className="p-6 rounded-xl bg-surface border border-border">
            <ShieldCheck className="h-6 w-6 text-primary mb-3" />
            <h2 className="font-semibold text-lg mb-2">Transparent Labelling</h2>
            <p className="text-sm text-text-secondary">
              Every product displays its regulatory classification, manufacturer details, botanical ingredients, and usage instructions as supplied by the business.
            </p>
          </div>
          <div className="p-6 rounded-xl bg-surface border border-border">
            <Sparkles className="h-6 w-6 text-primary mb-3" />
            <h2 className="font-semibold text-lg mb-2">Quality &amp; Batch Traceability</h2>
            <p className="text-sm text-text-secondary">
              We track batch numbers, manufacturing dates, and expiry dates across our inventory so customers receive fresh, properly stored supplements.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
