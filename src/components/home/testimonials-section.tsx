import { Star } from 'lucide-react'

const placeholderTestimonials = [
  { name: '[Customer Name]', location: '[City, State]', rating: 5, comment: '[Customer review text placeholder — this testimonial will be replaced with real customer feedback.]' },
  { name: '[Customer Name]', location: '[City, State]', rating: 5, comment: '[Customer review text placeholder — genuine reviews from verified customers will appear here.]' },
  { name: '[Customer Name]', location: '[City, State]', rating: 4, comment: '[Customer review text placeholder — real experiences shared by our community of wellness enthusiasts.]' },
]

export default function TestimonialsSection() {
  return (
    <section className="py-16 sm:py-20 bg-secondary/50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h2 className="text-2xl sm:text-3xl font-bold text-text-primary mb-3">What Our Customers Say</h2>
          <p className="text-text-secondary max-w-md mx-auto">Real stories from our wellness community.</p>
          <p className="text-xs text-text-secondary/60 mt-2 italic">(Placeholder testimonials — real reviews will replace these)</p>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {placeholderTestimonials.map((t, i) => (
            <div key={i} className="bg-surface rounded-xl border border-border p-6">
              <div className="flex gap-0.5 mb-3">
                {[1, 2, 3, 4, 5].map(s => (
                  <Star key={s} className={`h-4 w-4 ${s <= t.rating ? 'text-accent fill-accent' : 'text-border'}`} />
                ))}
              </div>
              <p className="text-sm text-text-secondary leading-relaxed mb-4">&ldquo;{t.comment}&rdquo;</p>
              <div>
                <p className="text-sm font-medium text-text-primary">{t.name}</p>
                <p className="text-xs text-text-secondary">{t.location}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
