import { Metadata } from 'next'
import Breadcrumbs from '@/components/layout/breadcrumbs'
import { Card, CardContent } from '@/components/ui/card'
import { Mail, Phone, MapPin, MessageCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'

export const metadata: Metadata = {
  title: 'Contact Us',
  description: 'Get in touch with Shriyam Ayurvedic customer support.',
}

export default function ContactPage() {
  const whatsappNumber = process.env.WHATSAPP_NUMBER || ''

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <Breadcrumbs items={[{ label: 'Home', href: '/' }, { label: 'Contact' }]} />

      <div className="mt-8">
        <h1 className="text-3xl font-bold text-text-primary mb-3">Contact Us</h1>
        <p className="text-text-secondary mb-8">Have a question about an order or product? Reach out to our team.</p>

        <div className="grid sm:grid-cols-3 gap-6 mb-8">
          <Card>
            <CardContent className="p-6 space-y-2">
              <Mail className="h-5 w-5 text-primary" />
              <h2 className="font-semibold text-sm">Email</h2>
              <p className="text-sm text-text-secondary">[support email placeholder]</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6 space-y-2">
              <Phone className="h-5 w-5 text-primary" />
              <h2 className="font-semibold text-sm">Phone</h2>
              <p className="text-sm text-text-secondary">[support phone placeholder]</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6 space-y-2">
              <MapPin className="h-5 w-5 text-primary" />
              <h2 className="font-semibold text-sm">Address</h2>
              <p className="text-sm text-text-secondary">[business address placeholder]</p>
            </CardContent>
          </Card>
        </div>

        {whatsappNumber && (
          <Button asChild>
            <a href={`https://wa.me/${whatsappNumber}`} target="_blank" rel="noopener noreferrer">
              <MessageCircle className="h-4 w-4" /> Chat on WhatsApp
            </a>
          </Button>
        )}
      </div>
    </div>
  )
}
