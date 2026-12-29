'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Menu, Search, ShoppingBag, Heart, User, X, LogOut, Package, Settings } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet'
import { Badge } from '@/components/ui/badge'
import { useRouter } from 'next/navigation'
import { logoutAction } from '@/app/actions/auth'

interface HeaderProps {
  cartCount?: number
  wishlistCount?: number
  user?: { firstName: string; lastName: string; role: string } | null
}

export default function Header({ cartCount = 0, wishlistCount = 0, user }: HeaderProps) {
  const [scrolled, setScrolled] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const [announcementVisible, setAnnouncementVisible] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const router = useRouter()

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 10)
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  useEffect(() => {
    if (userMenuOpen) {
      const close = () => setUserMenuOpen(false)
      document.addEventListener('click', close)
      return () => document.removeEventListener('click', close)
    }
  }, [userMenuOpen])

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    if (searchQuery.trim()) {
      router.push(`/search?q=${encodeURIComponent(searchQuery.trim())}`)
      setSearchOpen(false)
      setSearchQuery('')
    }
  }

  const handleLogout = async () => {
    await logoutAction()
    router.refresh()
  }

  const navLinks = [
    { label: 'Home', href: '/' },
    { label: 'Shop', href: '/shop' },
    { label: 'About', href: '/about' },
    { label: 'Contact', href: '/contact' },
  ]

  return (
    <>
      {/* Announcement Bar */}
      {announcementVisible && (
        <div className="bg-primary text-background text-xs sm:text-sm text-center py-2 px-4 relative">
          <p>Free shipping on orders above ₹499 · Use code <strong>WELCOME10</strong> for 10% off your first order</p>
          <button onClick={() => setAnnouncementVisible(false)} className="absolute right-3 top-1/2 -translate-y-1/2 hover:opacity-80 cursor-pointer" aria-label="Dismiss">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Main Header */}
      <header className={`sticky top-0 z-40 bg-background/95 backdrop-blur-sm transition-shadow duration-200 ${scrolled ? 'shadow-md border-b border-border' : 'border-b border-border'}`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Left: Mobile Menu + Logo */}
            <div className="flex items-center gap-3">
              <button className="lg:hidden p-1 cursor-pointer" onClick={() => setMobileMenuOpen(true)} aria-label="Open menu">
                <Menu className="h-5 w-5" />
              </button>
              <Link href="/" className="flex items-center gap-1.5 group">
                <span className="text-2xl">🌿</span>
                <span className="text-xl sm:text-2xl font-semibold text-primary tracking-tight">Shriyam</span>
              </Link>
            </div>

            {/* Center: Desktop Nav */}
            <nav className="hidden lg:flex items-center gap-8">
              {navLinks.map(link => (
                <Link key={link.href} href={link.href} className="text-sm font-medium text-text-secondary hover:text-primary transition-colors">
                  {link.label}
                </Link>
              ))}
            </nav>

            {/* Right: Actions */}
            <div className="flex items-center gap-1 sm:gap-2">
              {/* Search */}
              <button className="p-2 hover:bg-secondary rounded-lg transition-colors cursor-pointer" onClick={() => setSearchOpen(!searchOpen)} aria-label="Search">
                <Search className="h-5 w-5 text-text-secondary" />
              </button>

              {/* User Menu */}
              <div className="relative">
                <button className="p-2 hover:bg-secondary rounded-lg transition-colors cursor-pointer" onClick={(e) => { e.stopPropagation(); setUserMenuOpen(!userMenuOpen) }} aria-label="Account">
                  <User className="h-5 w-5 text-text-secondary" />
                </button>
                {userMenuOpen && (
                  <div className="absolute right-0 top-full mt-2 w-56 bg-surface border border-border rounded-xl shadow-lg py-2 z-50">
                    {user ? (
                      <>
                        <div className="px-4 py-2 border-b border-border">
                          <p className="text-sm font-medium">{user.firstName} {user.lastName}</p>
                          <p className="text-xs text-text-secondary">Welcome back!</p>
                        </div>
                        <Link href="/account" className="flex items-center gap-2 px-4 py-2 text-sm hover:bg-secondary transition-colors">
                          <Settings className="h-4 w-4" /> My Account
                        </Link>
                        <Link href="/account/orders" className="flex items-center gap-2 px-4 py-2 text-sm hover:bg-secondary transition-colors">
                          <Package className="h-4 w-4" /> My Orders
                        </Link>
                        {(user.role === 'SUPER_ADMIN' || user.role === 'STAFF') && (
                          <Link href="/admin" className="flex items-center gap-2 px-4 py-2 text-sm hover:bg-secondary transition-colors text-primary font-medium">
                            <Settings className="h-4 w-4" /> Admin Dashboard
                          </Link>
                        )}
                        <button onClick={handleLogout} className="flex items-center gap-2 px-4 py-2 text-sm hover:bg-secondary transition-colors w-full text-left text-destructive cursor-pointer">
                          <LogOut className="h-4 w-4" /> Logout
                        </button>
                      </>
                    ) : (
                      <>
                        <Link href="/login" className="block px-4 py-2 text-sm hover:bg-secondary transition-colors">Sign In</Link>
                        <Link href="/register" className="block px-4 py-2 text-sm hover:bg-secondary transition-colors">Create Account</Link>
                      </>
                    )}
                  </div>
                )}
              </div>

              {/* Wishlist */}
              <Link href="/account/wishlist" className="p-2 hover:bg-secondary rounded-lg transition-colors relative hidden sm:flex">
                <Heart className="h-5 w-5 text-text-secondary" />
                {wishlistCount > 0 && (
                  <Badge className="absolute -top-0.5 -right-0.5 h-4 w-4 p-0 flex items-center justify-center text-[10px]">{wishlistCount}</Badge>
                )}
              </Link>

              {/* Cart */}
              <Link href="/cart" className="p-2 hover:bg-secondary rounded-lg transition-colors relative">
                <ShoppingBag className="h-5 w-5 text-text-secondary" />
                {cartCount > 0 && (
                  <Badge className="absolute -top-0.5 -right-0.5 h-4 w-4 p-0 flex items-center justify-center text-[10px]">{cartCount}</Badge>
                )}
              </Link>
            </div>
          </div>
        </div>

        {/* Search Bar Expandable */}
        {searchOpen && (
          <div className="border-t border-border bg-surface px-4 py-3">
            <form onSubmit={handleSearch} className="max-w-xl mx-auto flex gap-2">
              <Input placeholder="Search for products..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} autoFocus className="flex-1" />
              <Button type="submit" size="sm">Search</Button>
            </form>
          </div>
        )}
      </header>

      {/* Mobile Menu */}
      <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
        <SheetContent side="left" className="w-80">
          <SheetHeader>
            <SheetTitle className="flex items-center gap-2">
              <span className="text-xl">🌿</span>
              <span className="text-lg font-semibold text-primary">Shriyam</span>
            </SheetTitle>
            <SheetDescription className="sr-only">Navigation menu</SheetDescription>
          </SheetHeader>
          <nav className="mt-6 flex flex-col gap-1">
            {navLinks.map(link => (
              <Link key={link.href} href={link.href} onClick={() => setMobileMenuOpen(false)} className="px-3 py-3 text-base font-medium hover:bg-secondary rounded-lg transition-colors">
                {link.label}
              </Link>
            ))}
            <div className="border-t border-border my-3" />
            {user ? (
              <>
                <Link href="/account" onClick={() => setMobileMenuOpen(false)} className="px-3 py-3 text-sm hover:bg-secondary rounded-lg transition-colors">My Account</Link>
                <Link href="/account/orders" onClick={() => setMobileMenuOpen(false)} className="px-3 py-3 text-sm hover:bg-secondary rounded-lg transition-colors">My Orders</Link>
                <Link href="/account/wishlist" onClick={() => setMobileMenuOpen(false)} className="px-3 py-3 text-sm hover:bg-secondary rounded-lg transition-colors">Wishlist</Link>
              </>
            ) : (
              <>
                <Link href="/login" onClick={() => setMobileMenuOpen(false)} className="px-3 py-3 text-sm hover:bg-secondary rounded-lg transition-colors">Sign In</Link>
                <Link href="/register" onClick={() => setMobileMenuOpen(false)} className="px-3 py-3 text-sm hover:bg-secondary rounded-lg transition-colors">Create Account</Link>
              </>
            )}
          </nav>
        </SheetContent>
      </Sheet>
    </>
  )
}
