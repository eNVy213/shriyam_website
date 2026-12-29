import { getAddressesAction } from '@/app/actions/customer'
import AddressManager from '@/components/account/address-manager'

export default async function AddressesPage() {
  const addresses = await getAddressesAction()
  return <AddressManager addresses={addresses} />
}
