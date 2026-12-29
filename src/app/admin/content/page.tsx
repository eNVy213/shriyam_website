import { prisma } from '@/lib/db'
import { requireAdminPage } from '@/lib/auth'
import ContentManager from '@/components/admin/content-manager'

export default async function AdminContentPage() {
  await requireAdminPage()
  const contents = await prisma.siteContent.findMany({ orderBy: { key: 'asc' } })

  return (
    <ContentManager
      contents={contents.map(c => ({
        id: c.id,
        type: c.type,
        key: c.key,
        title: c.title || '',
        content: c.content || '',
      }))}
    />
  )
}
