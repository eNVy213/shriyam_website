import { getSession } from '@/lib/auth'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card'
import ProfileForm from '@/components/account/profile-form'

export default async function AccountPage() {
  const user = await getSession()
  if (!user) return null

  return (
    <Card>
      <CardHeader>
        <CardTitle>Profile Information</CardTitle>
        <CardDescription>Update your personal contact details.</CardDescription>
      </CardHeader>
      <CardContent>
        <ProfileForm
          initial={{
            firstName: user.firstName,
            lastName: user.lastName,
            email: user.email,
            phone: user.phone || '',
          }}
        />
      </CardContent>
    </Card>
  )
}
