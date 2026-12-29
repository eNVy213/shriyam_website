import HeroSection from '@/components/home/hero-section'
import FeaturedProducts from '@/components/home/featured-products'
import CategoriesSection from '@/components/home/categories-section'
import BestsellersSection from '@/components/home/bestsellers-section'
import BrandStory from '@/components/home/brand-story'
import WhyChooseUs from '@/components/home/why-choose-us'
import TestimonialsSection from '@/components/home/testimonials-section'
import FAQSection from '@/components/home/faq-section'
import NewsletterSection from '@/components/home/newsletter-section'

export default function HomePage() {
  return (
    <>
      <HeroSection />
      <FeaturedProducts />
      <CategoriesSection />
      <BestsellersSection />
      <BrandStory />
      <WhyChooseUs />
      <TestimonialsSection />
      <FAQSection />
      <NewsletterSection />
    </>
  )
}
