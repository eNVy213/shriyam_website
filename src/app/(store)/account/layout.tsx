import { redirect } from 'next/navigation'
import Link from 'next/link'
import { getSession } from '@/lib/auth'
import { User, Package, MapPin, Heart } from 'lucide-react'

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  const user = await getSession()
  if (!user) {
    redirect('/login')
  }

  const navItems = [
    { label: 'Profile', href: '/account', icon: User },
    { label: 'My Orders', href: '/account/orders', icon: Package },
    { label: 'Addresses', href: '/account/addresses', icon: MapPin },
    { label: 'Wishlist', href: '/account/wishlist', icon: Heart },
  ]

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-text-primary">My Account</h1>
        <p className="text-sm text-text-secondary">Welcome, {user.firstName} {user.lastName}</p>
      </div>
      <div className="grid lg:grid-cols-4 gap-8">
        <aside className="lg:col-span-1">
          <nav className="bg-surface border border-border rounded-xl p-2 space-y-1">
            {navItems.map(item => {
              const Icon = item.icon
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-text-secondary hover:bg-secondary hover:text-primary transition-colors"
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              )
            })}
          </nav>
        </aside>
        <div className="lg:col-span-3">{children}</div>
      </div>
    </div>
  )
}
