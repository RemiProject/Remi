import { useAuth } from '@/providers/auth-provider';
import KitchenScreen from '@/screens/kitchen-screen';
import { BackendKitchenScreen } from '@/screens/backend-kitchen-screen';
import { isBackendInventoryEnabled } from '@/services/inventory-feature';
export default function KitchenRoute() {
  const { user } = useAuth();
  return isBackendInventoryEnabled() ? <BackendKitchenScreen key={user?.id} /> : <KitchenScreen />;
}
