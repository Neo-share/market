import { AdminAppShell } from '@/components/admin/admin-app-shell'
import AdminHomePage from './admin/page'

export default async function HomePage() {
  return (
    <AdminAppShell>
      <AdminHomePage />
    </AdminAppShell>
  )
}
