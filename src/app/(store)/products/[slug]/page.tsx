import { notFound } from 'next/navigation'
import { Metadata } from 'next'
import Image from 'next/image'
import { prisma } from '@/lib/db'
import { getProductStock } from '@/lib/services'
import { formatPrice, getDiscountPercentage } from '@/lib/utils'
import Breadcrumbs from '@/components/layout/breadcrumbs'
import AddToCartButton from '@/components/product/add-to-cart-button'
import { Star, ShoppingBag, Shield, Leaf, AlertTriangle } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Separator } from '@/components/ui/separator'

interface ProductPageProps {
  params: Promise<{ slug: string }>
}

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  const { slug } = await params
  try {
    const product = await prisma.product.findUnique({ where: { slug } })
    if (!product || product.status !== 'ACTIVE') return { title: 'Product Not Found' }
    return {
      title: product.seoTitle || product.name,
      description: product.seoDescription || product.shortDescription || undefined,
      openGraph: {
        title: product.seoTitle || product.name,
        description: product.seoDescription || product.shortDescription || undefined,
      },
    }
  } catch {
    return { title: 'Product' }
  }
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { slug } = await params

  let product
  try {
    product = await prisma.product.findUnique({
      where: { slug },
      include: {
        images: { orderBy: { sortOrder: 'asc' } },
        category: true,
        variants: { where: { isActive: true }, orderBy: { sortOrder: 'asc' } },
        reviews: {
          where: { isApproved: true },
          include: { user: { select: { firstName: true, lastName: true } } },
          orderBy: { createdAt: 'desc' },
          take: 10,
        },
      },
    })
  } catch {
    notFound()
  }

  if (!product || product.status !== 'ACTIVE') notFound()

  const discount = product.compareAtPrice ? getDiscountPercentage(Number(product.price), Number(product.compareAtPrice)) : 0
  const primaryImage = product.images.find(i => i.isPrimary) || product.images[0]
  const stock = await getProductStock(product.id)

  // JSON-LD structured data
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: product.shortDescription || product.description,
    sku: product.sku,
    image: product.images.map(i => i.url),
    brand: { '@type': 'Brand', name: 'Shriyam Ayurvedic' },
    offers: {
      '@type': 'Offer',
      price: Number(product.price),
      priceCurrency: 'INR',
      availability: stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
      seller: { '@type': 'Organization', name: 'Shriyam Ayurvedic' },
    },
    ...(Number(product.avgRating) > 0 ? {
      aggregateRating: {
        '@type': 'AggregateRating',
        ratingValue: Number(product.avgRating),
        reviewCount: product.reviewCount,
      },
    } : {}),
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <Breadcrumbs items={[
        { label: 'Home', href: '/' },
        { label: 'Shop', href: '/shop' },
        ...(product.category ? [{ label: product.category.name, href: `/shop?category=${product.category.slug}` }] : []),
        { label: product.name },
      ]} />

      <div className="mt-8 grid lg:grid-cols-2 gap-8 lg:gap-12">
        {/* Images */}
        <div>
          <div className="relative aspect-square bg-secondary rounded-2xl overflow-hidden border border-border">
            {primaryImage ? (
              <Image src={primaryImage.url} alt={primaryImage.alt || product.name} fill className="object-cover" sizes="(max-width: 1024px) 100vw, 50vw" priority />
            ) : (
              <div className="absolute inset-0 flex items-center justify-center"><ShoppingBag className="h-20 w-20 text-text-secondary/20" /></div>
            )}
            {discount > 0 && <Badge variant="success" className="absolute top-4 left-4">{discount}% OFF</Badge>}
          </div>
          {product.images.length > 1 && (
            <div className="flex gap-2 mt-4 overflow-x-auto">
              {product.images.map(img => (
                <div key={img.id} className="relative w-20 h-20 rounded-lg overflow-hidden border border-border shrink-0 bg-secondary">
                  <Image src={img.url} alt={img.alt || ''} fill className="object-cover" sizes="80px" />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Product Info */}
        <div>
          {product.category && (
            <p className="text-sm text-primary font-medium mb-2">{product.category.name}</p>
          )}
          <h1 className="text-2xl sm:text-3xl font-bold text-text-primary mb-3">{product.name}</h1>

          {/* Rating */}
          {Number(product.avgRating) > 0 && (
            <div className="flex items-center gap-2 mb-4">
              <div className="flex">{[1,2,3,4,5].map(s => <Star key={s} className={`h-4 w-4 ${s <= Math.round(Number(product.avgRating)) ? 'text-accent fill-accent' : 'text-border'}`} />)}</div>
              <span className="text-sm text-text-secondary">{Number(product.avgRating).toFixed(1)} ({product.reviewCount} review{product.reviewCount !== 1 ? 's' : ''})</span>
            </div>
          )}

          {/* Price */}
          <div className="flex items-baseline gap-3 mb-4">
            <span className="text-2xl font-bold text-text-primary">{formatPrice(Number(product.price))}</span>
            {product.compareAtPrice && (
              <>
                <span className="text-lg text-text-secondary line-through">{formatPrice(Number(product.compareAtPrice))}</span>
                <Badge variant="success">Save {discount}%</Badge>
              </>
            )}
          </div>

          {product.shortDescription && (
            <p className="text-text-secondary leading-relaxed mb-6">{product.shortDescription}</p>
          )}

          <Separator className="my-6" />

          {/* Variants */}
          {product.variants.length > 0 && (
            <div className="mb-6">
              <p className="text-sm font-medium text-text-primary mb-2">Size / Variant</p>
              <div className="flex flex-wrap gap-2">
                {product.variants.map(v => (
                  <div key={v.id} className="px-4 py-2 rounded-lg border border-border text-sm hover:border-primary cursor-pointer transition-colors">
                    {v.name} — {formatPrice(Number(v.price))}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Add to Cart */}
          <AddToCartButton productId={product.id} productName={product.name} />

          {/* Trust badges */}
          <div className="flex flex-wrap gap-4 mt-6 text-xs text-text-secondary">
            <span className="flex items-center gap-1"><Shield className="h-3.5 w-3.5 text-primary" /> Secure Payments</span>
            <span className="flex items-center gap-1"><Leaf className="h-3.5 w-3.5 text-primary" /> 100% Natural</span>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="mt-12">
        <Tabs defaultValue="description">
          <TabsList className="w-full justify-start">
            <TabsTrigger value="description">Description</TabsTrigger>
            {product.ingredients && <TabsTrigger value="ingredients">Ingredients</TabsTrigger>}
            {product.usageInstructions && <TabsTrigger value="usage">Usage</TabsTrigger>}
            {product.warnings && <TabsTrigger value="safety">Safety Info</TabsTrigger>}
            <TabsTrigger value="reviews">Reviews ({product.reviewCount})</TabsTrigger>
          </TabsList>
          <TabsContent value="description" className="mt-6 prose prose-sm max-w-none text-text-secondary">
            <div className="whitespace-pre-wrap">{product.description || 'No description available.'}</div>
            {product.netQuantity && <p className="mt-4"><strong>Net Quantity:</strong> {product.netQuantity}</p>}
            {product.manufacturerName && <p><strong>Manufacturer:</strong> {product.manufacturerName}</p>}
            {product.countryOfOrigin && <p><strong>Country of Origin:</strong> {product.countryOfOrigin}</p>}
          </TabsContent>
          {product.ingredients && (
            <TabsContent value="ingredients" className="mt-6 text-text-secondary whitespace-pre-wrap">
              {product.ingredients}
              {product.botanicalNames && <p className="mt-3 text-sm"><strong>Botanical Names:</strong> {product.botanicalNames}</p>}
            </TabsContent>
          )}
          {product.usageInstructions && (
            <TabsContent value="usage" className="mt-6 text-text-secondary whitespace-pre-wrap">
              {product.usageInstructions}
              {product.servingSize && <p className="mt-3 text-sm"><strong>Serving Size:</strong> {product.servingSize}</p>}
              {product.storageInstructions && <p className="mt-3 text-sm"><strong>Storage:</strong> {product.storageInstructions}</p>}
            </TabsContent>
          )}
          {product.warnings && (
            <TabsContent value="safety" className="mt-6">
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 flex gap-3">
                <AlertTriangle className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
                <div className="text-sm text-amber-800 whitespace-pre-wrap">
                  {product.warnings}
                  {product.contraindications && <p className="mt-3"><strong>Contraindications:</strong> {product.contraindications}</p>}
                </div>
              </div>
            </TabsContent>
          )}
          <TabsContent value="reviews" className="mt-6">
            {product.reviews.length > 0 ? (
              <div className="space-y-4">
                {product.reviews.map(r => (
                  <div key={r.id} className="border border-border rounded-lg p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <div className="flex">{[1,2,3,4,5].map(s => <Star key={s} className={`h-3.5 w-3.5 ${s <= r.rating ? 'text-accent fill-accent' : 'text-border'}`} />)}</div>
                      {r.isVerified && <Badge variant="success" className="text-[10px]">Verified Purchase</Badge>}
                    </div>
                    {r.title && <p className="font-medium text-sm mb-1">{r.title}</p>}
                    {r.comment && <p className="text-sm text-text-secondary">{r.comment}</p>}
                    <p className="text-xs text-text-secondary mt-2">{r.user.firstName} {r.user.lastName}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-text-secondary text-sm">No reviews yet. Be the first to review this product!</p>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}
