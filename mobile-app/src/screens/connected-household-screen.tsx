import { catalogLabel } from '@/i18n/catalog-labels';
import { useLanguage } from '@/providers/language-provider';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { resolveActiveHousehold, setActiveHousehold } from '@/services/active-household-service';
import { useState } from 'react';
import { Alert } from 'react-native';
import { AppText, Button, Card, SectionHeader } from '@/components/ui/core';
import { FormField } from '@/components/ui/form-field';
import { useAuth } from '@/providers/auth-provider';
import { getAuth } from '@/services/auth';
import { kitchenRequest, type Invitation, type Member } from '@/services/kitchen-api';
import { ConnectedScreen, DataNotice, Feedback, useAction, useCopy, useKitchenData, useKitchenIdentity } from './connected-ui';
import { useBackendKitchen } from '@/providers/backend-kitchen-provider';

export function ConnectedHouseholdScreen() { const identity = useKitchenIdentity(); return <HouseholdContent key={identity} />; }
function HouseholdContent() {
  const { language } = useLanguage();
  const copy = useCopy(); const { user } = useAuth(); const kitchen = useBackendKitchen(); const [email, setEmail] = useState(''); const [token, setToken] = useState(''); const [transfer, setTransfer] = useState(false);
  const state = useKitchenData(async () => {
    const active = await resolveActiveHousehold(getAuth(), AsyncStorage);
    const memberships = (await kitchenRequest<{ myHouseholds: { household: { id: string; name: string }; role: string }[] }>('{ myHouseholds { household { id name } role } }', {}, false)).myHouseholds;
    const data = await kitchenRequest<{ householdMembers: Member[] }>('{ householdMembers { userId name email role } }');
    const owner = data.householdMembers.some(member => member.userId === user?.id && member.role === 'OWNER');
    const invitations = owner ? (await kitchenRequest<{ householdInvitations: Invitation[] }>('{ householdInvitations { id email role } }')).householdInvitations : [];
    return { ...data, owner, invitations, memberships, activeId: active.id };
  }); const action = useAction(async () => { await state.reload(); await kitchen.retry(); });
  const confirm = (title: string, body: string, work: () => Promise<unknown>) => Alert.alert(title, body, [{ text: copy('Cancel', 'إلغاء'), style: 'cancel' }, { text: copy('Confirm', 'تأكيد'), style: 'destructive', onPress: () => { void action.run(work); } }]);
  return <ConnectedScreen title={copy('Your household', 'أسرتك')}><AppText>{copy('A shared kitchen for the people you cook with. Members share inventory, recipes, meal plans and shopping lists.', 'مطبخ مشترك لمن تطبخ معهم. يتشارك الأعضاء المخزون والوصفات والخطط وقوائم المشتريات.')}</AppText><DataNotice {...state} /><Feedback message={action.message} />
    {state.data && <Card><SectionHeader title={copy('Your kitchens', 'مطابخك')} />{state.data.memberships.map(membership => <Button key={membership.household.id} label={membership.household.id === state.data?.activeId ? membership.household.name + copy(' · Active', ' · الحالي') : membership.household.name} variant={membership.household.id === state.data?.activeId ? 'primary' : 'secondary'} disabled={action.busy} onPress={() => { void action.run(() => setActiveHousehold(getAuth(), AsyncStorage, membership.household.id), copy('Kitchen selected.', 'تم اختيار المطبخ.')); }} />)}</Card>}
    {state.data?.householdMembers.map(member => <Card key={member.userId}><AppText variant="heading">{member.name}</AppText><AppText muted dir="ltr">{member.email} · {language === 'ar' ? catalogLabel(member.role, language) : member.role.toLowerCase()}</AppText>{state.data?.owner && member.userId !== user?.id && <><Button label={copy('Remove member', 'إزالة العضو')} variant="dangerText" disabled={action.busy} onPress={() => confirm(copy('Remove this member?', 'إزالة هذا العضو؟'), copy('They will lose access to this household kitchen.', 'سيفقد الوصول إلى مطبخ الأسرة.'), () => kitchenRequest('mutation RemoveMember($input: RemoveMemberInput!) { removeMember(input: $input) }', { input: { userId: member.userId } }))} />{transfer && <Button label={copy('Make this person owner', 'تعيين هذا الشخص مالكًا')} variant="secondary" disabled={action.busy} onPress={() => confirm(copy('Transfer ownership?', 'نقل الملكية؟'), copy('You become a member and lose owner-only controls.', 'ستصبح عضوًا وتفقد أدوات المالك.'), () => kitchenRequest('mutation Transfer($input: TransferOwnershipInput!) { transferOwnership(input: $input) }', { input: { newOwnerUserId: member.userId } }))} />}</>}</Card>)}
    {state.data?.owner && <><SectionHeader title={copy('Invite someone', 'دعوة شخص')} /><FormField label={copy('Email address', 'البريد الإلكتروني')} value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" /><Button label={copy('Send invitation', 'إرسال الدعوة')} disabled={action.busy || !email.includes('@')} onPress={() => { void action.run(async () => { await kitchenRequest('mutation Invite($input: InviteMemberInput!) { inviteMember(input: $input) }', { input: { email: email.trim(), role: 'MEMBER' } }); setEmail(''); }, copy('Invitation queued for email delivery.', 'أُضيفت الدعوة إلى طابور البريد.')); }} />{state.data.invitations.map(invitation => <Card key={invitation.id}><AppText>{invitation.email}</AppText><Button label={copy('Revoke invitation', 'إلغاء الدعوة')} variant="dangerText" disabled={action.busy} onPress={() => { void action.run(() => kitchenRequest('mutation Revoke($input: RevokeInvitationInput!) { revokeInvitation(input: $input) }', { input: { invitationId: invitation.id } })); }} /></Card>)}<Button label={copy('Transfer ownership', 'نقل الملكية')} variant="text" onPress={() => setTransfer(!transfer)} /></>}
    <SectionHeader title={copy('Join an invited household', 'الانضمام إلى أسرة بدعوة')} /><FormField label={copy('Invitation token from your email', 'رمز الدعوة من بريدك')} value={token} onChangeText={setToken} autoCapitalize="none" autoCorrect={false} /><Button label={copy('Accept invitation', 'قبول الدعوة')} disabled={action.busy || !token.trim()} onPress={() => { void action.run(async () => { const accepted = await kitchenRequest<{ acceptInvitation: string }>('mutation Accept($input: TokenInput!) { acceptInvitation(input: $input) }', { input: { token: token.trim() } }, false); await setActiveHousehold(getAuth(), AsyncStorage, accepted.acceptInvitation); setToken(''); }, copy('Invitation accepted. Your membership is saved.', 'قُبلت الدعوة وحُفظت عضويتك.')); }} />
    {state.data && !state.data.owner && <Button label={copy('Leave this household', 'مغادرة هذه الأسرة')} variant="dangerText" disabled={action.busy} onPress={() => confirm(copy('Leave household?', 'مغادرة الأسرة؟'), copy('You will lose access to this household kitchen.', 'ستفقد الوصول إلى مطبخ الأسرة.'), () => kitchenRequest('mutation { leaveHousehold }'))} />}
    <AppText variant="caption" muted>{copy('This is private household collaboration, not a public social network.', 'هذا تعاون خاص بالأسرة وليس شبكة اجتماعية عامة.')}</AppText>
  </ConnectedScreen>;
}
