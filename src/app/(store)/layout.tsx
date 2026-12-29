import Header from '@/components/layout/header'
import Footer from '@/components/layout/footer'
import { Toaster } from '@/components/ui/toaster'
import { getSession } from '@/lib/auth'
import { getCartCountAction } from '@/app/actions/cart'

export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  let user = null
  let cartCount = 0

  try {
    const session = await getSession()
    if (session) {
      user = { firstName: session.firstName, lastName: session.lastName, role: session.role }
    }
    cartCount = await getCartCountAction()
  } catch {
    // DB not connected yet - render without user data
  }

  return (
    <>
      <Header cartCount={cartCount} user={user} />
      <main className="flex-1">{children}</main>
      <Footer />
      <Toaster />
    </>
  )
}
