import { Leaf, Shield, Sparkles, Heart } from 'lucide-react'

const values = [
  {
    icon: Leaf,
    title: '100% Natural',
    description: 'Every ingredient is sourced from nature. No synthetic additives, fillers, or artificial preservatives.',
  },
  {
    icon: Shield,
    title: 'Quality Tested',
    description: 'Rigorous testing at every stage ensures purity, potency, and safety in every product we offer.',
  },
  {
    icon: Sparkles,
    title: 'Traditional Formulas',
    description: 'Our formulations are rooted in ancient Ayurvedic texts, refined with modern manufacturing standards.',
  },
  {
    icon: Heart,
    title: 'Ethically Sourced',
    description: 'We partner with responsible growers and suppliers to ensure sustainable and ethical sourcing.',
  },
]

export default function WhyChooseUs() {
  return (
    <section className="py-16 sm:py-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h2 className="text-2xl sm:text-3xl font-bold text-text-primary mb-3">Why Choose Shriyam</h2>
          <p className="text-text-secondary max-w-md mx-auto">We are committed to your wellness with the highest standards of quality and authenticity.</p>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {values.map((v, idx) => {
            const Icon = v.icon
            const iconBg = idx % 2 === 0 ? 'bg-brown/12 text-brown' : 'bg-accent/15 text-accent'
            return (
              <div key={v.title} className="text-center p-6 rounded-xl bg-surface border border-border hover:border-accent/50 hover:shadow-md transition-all">
                <div className={`w-14 h-14 rounded-full flex items-center justify-center mx-auto mb-4 ${iconBg}`}>
                  <Icon className="h-6 w-6" />
                </div>
                <h3 className="font-semibold text-text-primary mb-2">{v.title}</h3>
                <p className="text-sm text-text-secondary leading-relaxed">{v.description}</p>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
