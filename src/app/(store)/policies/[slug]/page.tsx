import { notFound } from 'next/navigation'
import { Metadata } from 'next'
import { prisma } from '@/lib/db'
import Breadcrumbs from '@/components/layout/breadcrumbs'

const POLICY_DEFAULTS: Record<string, { title: string; body: string }> = {
  shipping: {
    title: 'Shipping Policy',
    body: '[Shipping Policy Placeholder — Configure delivery timelines, serviceable PIN codes, and shipping charges in Admin > Content Management.]',
  },
  returns: {
    title: 'Return & Refund Policy',
    body: '[Return & Refund Policy Placeholder — Configure return eligibility, timelines, and refund process in Admin > Content Management.]',
  },
  privacy: {
    title: 'Privacy Policy',
    body: '[Privacy Policy Placeholder — Configure data collection, cookies, and privacy practices in Admin > Content Management.]',
  },
  terms: {
    title: 'Terms of Service',
    body: '[Terms of Service Placeholder — Configure terms of use, disclaimers, and governing law in Admin > Content Management.]',
  },
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const def = POLICY_DEFAULTS[slug]
  return { title: def?.title || 'Policy' }
}

export default async function PolicyPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const def = POLICY_DEFAULTS[slug]
  if (!def) notFound()

  let customContent = null
  try {
    customContent = await prisma.siteContent.findUnique({ where: { key: `policy_${slug}` } })
  } catch {
    // DB not connected
  }

  const title = customContent?.title || def.title
  const body = customContent?.content || def.body

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <Breadcrumbs items={[{ label: 'Home', href: '/' }, { label: title }]} />
      <h1 className="text-3xl font-bold text-text-primary mt-6 mb-6">{title}</h1>
      <div className="prose prose-sm max-w-none text-text-secondary whitespace-pre-wrap leading-relaxed">
        {body}
      </div>
    </div>
  )
}
