import { prisma } from '@/lib/db'
import { requireAdminPage } from '@/lib/auth'
import SettingsForm from '@/components/admin/settings-form'

export default async function AdminSettingsPage() {
  await requireAdminPage()
  const rows = await prisma.setting.findMany()
  const map: Record<string, string> = {}
  for (const r of rows) {
    map[r.key] = r.value
  }

  return <SettingsForm initial={map} />
}
