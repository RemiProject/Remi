import { View } from 'react-native';
import { AccountCard, AccountRow, AccountScreen } from '@/components/account/account-ui';
import { useLanguage } from '@/providers/language-provider';
export default function ConnectedAccountsScreen() { const ar = useLanguage().language === 'ar'; return <AccountScreen title={ar ? 'الحسابات المرتبطة' : 'Connected accounts'}><AccountCard><View><AccountRow title="Google" value={ar ? 'غير متاح حاليًا' : 'Unavailable'} icon="profile" disabled /></View><View><AccountRow title="Apple" value={ar ? 'غير متاح حاليًا' : 'Unavailable'} icon="profile" disabled /></View></AccountCard></AccountScreen>; }
