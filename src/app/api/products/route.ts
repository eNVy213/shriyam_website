import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const q = searchParams.get('q')?.trim()
  const parsedPage = parseInt(searchParams.get('page') || '1', 10)
  const page = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1
  const parsedLimit = parseInt(searchParams.get('limit') || '12', 10)
  const limit = Number.isFinite(parsedLimit) && parsedLimit > 0 ? Math.min(parsedLimit, 50) : 12
  const category = searchParams.get('category')
  const sort = searchParams.get('sort') || 'newest'
  const rawMin = searchParams.get('minPrice') ? parseFloat(searchParams.get('minPrice')!) : undefined
  const rawMax = searchParams.get('maxPrice') ? parseFloat(searchParams.get('maxPrice')!) : undefined
  const minPrice = rawMin !== undefined && Number.isFinite(rawMin) && rawMin >= 0 ? rawMin : undefined
  const maxPrice = rawMax !== undefined && Number.isFinite(rawMax) && rawMax >= 0 ? rawMax : undefined

  try {
    const where: Record<string, unknown> = {
      status: 'ACTIVE',
    }

    if (q) {
      where.OR = [
        { name: { contains: q, mode: 'insensitive' } },
        { shortDescription: { contains: q, mode: 'insensitive' } },
        { description: { contains: q, mode: 'insensitive' } },
        { sku: { contains: q, mode: 'insensitive' } },
      ]
    }

    if (category) {
      where.category = { slug: category }
    }

    if (minPrice !== undefined || maxPrice !== undefined) {
      where.price = {}
      if (minPrice !== undefined) (where.price as Record<string, number>).gte = minPrice
      if (maxPrice !== undefined) (where.price as Record<string, number>).lte = maxPrice
    }

    const orderBy: Record<string, string> = {}
    switch (sort) {
      case 'price_asc': orderBy.price = 'asc'; break
      case 'price_desc': orderBy.price = 'desc'; break
      case 'popular': orderBy.salesCount = 'desc'; break
      case 'rating': orderBy.avgRating = 'desc'; break
      default: orderBy.createdAt = 'desc'
    }

    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where: where as never,
        include: {
          images: { where: { isPrimary: true }, take: 1 },
          category: { select: { name: true, slug: true } },
        },
        orderBy: orderBy as never,
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.product.count({ where: where as never }),
    ])

    return NextResponse.json({
      success: true,
      data: {
        products: products.map(p => ({
          id: p.id,
          name: p.name,
          slug: p.slug,
          price: Number(p.price),
          compareAtPrice: p.compareAtPrice ? Number(p.compareAtPrice) : null,
          image: p.images[0]?.url || null,
          category: p.category?.name || null,
          categorySlug: p.category?.slug || null,
          avgRating: Number(p.avgRating),
          reviewCount: p.reviewCount,
          isFeatured: p.isFeatured,
          isBestseller: p.isBestseller,
          shortDescription: p.shortDescription,
        })),
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      },
    })
  } catch (error) {
    console.error('Products API error:', error)
    return NextResponse.json({ success: false, error: 'Failed to fetch products' }, { status: 500 })
  }
}
