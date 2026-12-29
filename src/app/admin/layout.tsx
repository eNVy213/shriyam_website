import { redirect } from 'next/navigation'
import Link from 'next/link'
import { getSession } from '@/lib/auth'
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  Boxes,
  Ticket,
  Users,
  MessageSquare,
  FileText,
  Settings,
  Store,
} from 'lucide-react'

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getSession()
  if (!user || (user.role !== 'SUPER_ADMIN' && user.role !== 'STAFF')) {
    redirect('/login')
  }

  const navLinks = [
    { label: 'Overview', href: '/admin', icon: LayoutDashboard },
    { label: 'Products', href: '/admin/products', icon: Package },
    { label: 'Orders', href: '/admin/orders', icon: ShoppingCart },
    { label: 'Inventory', href: '/admin/inventory', icon: Boxes },
    { label: 'Coupons', href: '/admin/coupons', icon: Ticket },
    { label: 'Customers', href: '/admin/customers', icon: Users },
    { label: 'Reviews', href: '/admin/reviews', icon: MessageSquare },
    { label: 'Content', href: '/admin/content', icon: FileText },
    { label: 'Settings', href: '/admin/settings', icon: Settings },
  ]

  return (
    <div className="min-h-screen flex bg-background">
      {/* Sidebar */}
      <aside className="w-64 bg-surface border-r border-border hidden md:flex flex-col shrink-0">
        <div className="h-16 px-6 flex items-center justify-between border-b border-border">
          <Link href="/admin" className="flex items-center gap-2 font-semibold text-primary">
            <span>🌿</span>
            <span>Shriyam Admin</span>
          </Link>
        </div>
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navLinks.map(link => {
            const Icon = link.icon
            return (
              <Link
                key={link.href}
                href={link.href}
                className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-text-secondary hover:bg-secondary hover:text-primary transition-colors"
              >
                <Icon className="h-4 w-4" />
                {link.label}
              </Link>
            )
          })}
        </nav>
        <div className="p-4 border-t border-border space-y-2">
          <p className="text-xs text-text-secondary truncate">
            {user.firstName} ({user.role})
          </p>
          <Link href="/" className="flex items-center gap-2 text-xs text-primary hover:underline">
            <Store className="h-3.5 w-3.5" /> View Storefront
          </Link>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-surface border-b border-border px-6 flex items-center justify-between md:hidden">
          <Link href="/admin" className="font-semibold text-primary">🌿 Shriyam Admin</Link>
          <Link href="/" className="text-xs text-primary">Storefront</Link>
        </header>
        <main className="flex-1 p-6 lg:p-8 overflow-y-auto">{children}</main>
      </div>
    </div>
  )
}
