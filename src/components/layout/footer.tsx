import Link from 'next/link'
import { Mail, Phone, MapPin } from 'lucide-react'

export default function Footer() {
  return (
    <footer className="bg-[#2D261A] text-[#FFF9EC]/80">
      {/* Main Footer */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-12">
          {/* Brand */}
          <div className="sm:col-span-2 lg:col-span-1">
            <Link href="/" className="flex items-center gap-2 mb-4">
              <span className="text-2xl">🌿</span>
              <span className="text-xl font-semibold text-[#FFF9EC]">Shriyam</span>
            </Link>
            <p className="text-sm leading-relaxed text-[#FFF9EC]/65 mb-4">
              Authentic Ayurvedic supplements crafted from time-honoured natural ingredients for your holistic wellness journey.
            </p>
            <div className="flex gap-4">
              {['Facebook', 'Instagram', 'Twitter'].map(social => (
                <a key={social} href="#" aria-label={social} className="text-[#FFF9EC]/50 hover:text-accent transition-colors text-sm">
                  {social[0]}
                </a>
              ))}
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="text-sm font-semibold text-[#FFF9EC] uppercase tracking-wider mb-4">Quick Links</h3>
            <ul className="space-y-2.5">
              {[
                { label: 'Shop All', href: '/shop' },
                { label: 'About Us', href: '/about' },
                { label: 'Contact', href: '/contact' },
                { label: 'FAQ', href: '/#faq' },
              ].map(link => (
                <li key={link.href}>
                  <Link href={link.href} className="text-sm text-[#FFF9EC]/65 hover:text-accent transition-colors">{link.label}</Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Customer Service */}
          <div>
            <h3 className="text-sm font-semibold text-[#FFF9EC] uppercase tracking-wider mb-4">Customer Service</h3>
            <ul className="space-y-2.5">
              {[
                { label: 'Track Order', href: '/account/orders' },
                { label: 'Shipping Policy', href: '/policies/shipping' },
                { label: 'Return Policy', href: '/policies/returns' },
                { label: 'Privacy Policy', href: '/policies/privacy' },
                { label: 'Terms of Service', href: '/policies/terms' },
              ].map(link => (
                <li key={link.href}>
                  <Link href={link.href} className="text-sm text-[#FFF9EC]/65 hover:text-accent transition-colors">{link.label}</Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h3 className="text-sm font-semibold text-[#FFF9EC] uppercase tracking-wider mb-4">Contact Us</h3>
            <ul className="space-y-3">
              <li className="flex items-start gap-2 text-sm text-[#FFF9EC]/65">
                <Mail className="h-4 w-4 mt-0.5 shrink-0 text-accent" />
                <span>[email placeholder]</span>
              </li>
              <li className="flex items-start gap-2 text-sm text-[#FFF9EC]/65">
                <Phone className="h-4 w-4 mt-0.5 shrink-0 text-accent" />
                <span>[phone placeholder]</span>
              </li>
              <li className="flex items-start gap-2 text-sm text-[#FFF9EC]/65">
                <MapPin className="h-4 w-4 mt-0.5 shrink-0 text-accent" />
                <span>[address placeholder]</span>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="border-t border-[#FFF9EC]/15">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#FFF9EC]/50">
            <p>&copy; {new Date().getFullYear()} Shriyam Ayurvedic. All rights reserved.</p>
            <p className="flex items-center gap-1">Made with <span className="text-accent">♥</span> in India</p>
          </div>
        </div>
      </div>
    </footer>
  )
}
