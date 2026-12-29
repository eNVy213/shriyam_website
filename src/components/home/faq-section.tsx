'use client'

import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from '@/components/ui/accordion'

const faqs = [
  { q: 'How long does shipping take?', a: 'Standard shipping typically takes 5-7 business days across India. Express shipping options are available at checkout for faster delivery.' },
  { q: 'Are your products safe to consume?', a: 'All our products are manufactured following strict quality standards. Each product page lists complete ingredient information, usage instructions, and any applicable warnings. Please consult your healthcare provider before starting any new supplement.' },
  { q: 'What is your return policy?', a: 'We accept returns within 7 days of delivery for unopened products in their original packaging. Please contact our customer support team to initiate a return.' },
  { q: 'Are your supplements vegetarian/vegan?', a: 'Most of our supplements are vegetarian. Each product page specifies the exact ingredients and any dietary information. Please check individual product details for specifics.' },
  { q: 'Do you offer Cash on Delivery?', a: 'Yes, Cash on Delivery (COD) is available for select PIN codes. This option will appear at checkout if available for your delivery address.' },
]

export default function FAQSection() {
  return (
    <section id="faq" className="py-16 sm:py-20">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-10">
          <h2 className="text-2xl sm:text-3xl font-bold text-text-primary mb-3">Frequently Asked Questions</h2>
          <p className="text-text-secondary">Find answers to common questions about our products and services.</p>
        </div>
        <Accordion type="single" collapsible className="space-y-2">
          {faqs.map((faq, i) => (
            <AccordionItem key={i} value={`faq-${i}`} className="bg-surface border border-border rounded-xl px-6 !border-b">
              <AccordionTrigger className="text-left text-sm sm:text-base">{faq.q}</AccordionTrigger>
              <AccordionContent>{faq.a}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  )
}
