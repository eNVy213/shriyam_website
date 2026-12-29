import { Leaf, Heart, Brain, Sparkles, Shield, Sun } from 'lucide-react'
import Link from 'next/link'

const categories = [
  { name: 'Immunity', icon: Shield, color: 'bg-brown/12 text-brown' },
  { name: 'Digestion', icon: Leaf, color: 'bg-accent/15 text-accent' },
  { name: 'Energy & Vitality', icon: Sun, color: 'bg-primary/10 text-primary' },
  { name: 'Mind & Focus', icon: Brain, color: 'bg-brown/12 text-brown' },
  { name: 'Heart Health', icon: Heart, color: 'bg-primary/10 text-primary' },
  { name: 'Skin & Hair', icon: Sparkles, color: 'bg-accent/15 text-accent' },
]

export default function CategoriesSection() {
  return (
    <section className="py-16 sm:py-20 bg-secondary/50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-10">
          <h2 className="text-2xl sm:text-3xl font-bold text-text-primary mb-3">Shop by Category</h2>
          <p className="text-text-secondary max-w-md mx-auto">Find the right supplements for your wellness goals.</p>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {categories.map(cat => {
            const Icon = cat.icon
            return (
              <Link
                key={cat.name}
                href={`/shop?category=${cat.name.toLowerCase().replace(/ & /g, '-').replace(/ /g, '-')}`}
                className="group flex flex-col items-center gap-3 p-6 bg-surface rounded-xl border border-border hover:border-primary/30 hover:shadow-md transition-all duration-200"
              >
                <div className={`w-14 h-14 rounded-full flex items-center justify-center ${cat.color} group-hover:scale-110 transition-transform`}>
                  <Icon className="h-6 w-6" />
                </div>
                <span className="text-sm font-medium text-text-primary text-center">{cat.name}</span>
              </Link>
            )
          })}
        </div>
      </div>
    </section>
  )
}
