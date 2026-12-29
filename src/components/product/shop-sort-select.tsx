'use client'

import { useRouter, useSearchParams } from 'next/navigation'

export default function ShopSortSelect({ value }: { value: string }) {
  const router = useRouter()
  const searchParams = useSearchParams()

  const handleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const params = new URLSearchParams(searchParams.toString())
    params.set('sort', e.target.value)
    params.set('page', '1')
    router.push(`/shop?${params.toString()}`)
  }

  return (
    <select
      aria-label="Sort products"
      value={value}
      onChange={handleChange}
      className="text-sm border border-border rounded-lg px-3 py-1.5 bg-surface focus:outline-none focus:ring-2 focus:ring-primary/30 cursor-pointer"
    >
      <option value="newest">Newest</option>
      <option value="popular">Popular</option>
      <option value="price_asc">Price: Low to High</option>
      <option value="price_desc">Price: High to Low</option>
    </select>
  )
}
