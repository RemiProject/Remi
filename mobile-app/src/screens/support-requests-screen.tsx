/* eslint-disable react-hooks/set-state-in-effect */
import { useCallback, useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { AppText, Button, Card } from '@/components/ui/core';
import { FormField } from '@/components/ui/form-field';
import { HelpLayout } from '@/components/help/help-ui';
import { Icon } from '@/components/ui/icon';
import { useLanguage } from '@/providers/language-provider';
import { useRemyTheme } from '@/theme/provider';
import { radii, spacing } from '@/theme/tokens';
import { intakeRequest, newIntakeId } from '@/services/intake-api';
import { intakeError } from './intake-shell';
import { useLocalSearchParams } from 'expo-router';
import { useKitchenIdentity } from './connected-ui';
type Request = {
  id: string;
  reference: string;
  kind: string;
  subject: string;
  message: string;
  status: string;
  createdAt: string;
  attachmentImageId?: string;
  messages: { id: string; body: string; fromSupport: boolean; createdAt: string }[];
};
export default function SupportRequestsScreen() {
  return <SupportRequests key={useKitchenIdentity()} />;
}
function SupportRequests() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const [messageId, setMessageId] = useState(newIntakeId);
  const [hasMore, setHasMore] = useState(false);
  const { language } = useLanguage();
  const ar = language === 'ar';
  const { colors } = useRemyTheme();
  const t = (en: string, a: string) => (ar ? a : en);
  const [rows, setRows] = useState<Request[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState<'all' | 'open' | 'resolved'>('all');
  const [open, setOpen] = useState<string | undefined>(id);
  const [reply, setReply] = useState('');
  const load = useCallback(
    async (offset = 0) => {
      setLoading(true);
      setError('');
      try {
        const data = await intakeRequest<{ mySupportRequests: Request[] }>(
          'query SupportHistory($offset:Int!) { mySupportRequests(offset:$offset) { id reference kind subject message status createdAt attachmentImageId messages { id body createdAt fromSupport } } }',
          { offset },
        );
        setHasMore(data.mySupportRequests.length === 25);
        setRows((previous) =>
          offset
            ? [...new Map([...previous, ...data.mySupportRequests].map((row) => [row.id, row])).values()]
            : data.mySupportRequests,
        );
      } catch (cause) {
        setError(intakeError(cause, language));
      } finally {
        setLoading(false);
      }
    },
    [language],
  );
  useEffect(() => {
    void load();
  }, [load]);
  const visible = rows.filter((x) =>
    filter === 'all' || filter === 'resolved'
      ? filter === 'all' || ['RESOLVED', 'CLOSED'].includes(x.status)
      : !['RESOLVED', 'CLOSED'].includes(x.status),
  );
  const status = (value: string) =>
    ({
      SUBMITTED: t('Submitted', 'مُرسل'),
      IN_REVIEW: t('In review', 'قيد المراجعة'),
      AWAITING_USER: t('Awaiting your response', 'بانتظار ردك'),
      RESOLVED: t('Resolved', 'تم الحل'),
      CLOSED: t('Closed', 'مغلق'),
    })[value] ?? value;
  const send = async (id: string) => {
    if (!reply.trim() || loading) return;
    setLoading(true);
    try {
      const { replyToSupportRequest } = await intakeRequest<{ replyToSupportRequest: Request['messages'][number] }>(
        'mutation($id:ID!,$body:String!,$messageId:ID!){replyToSupportRequest(requestId:$id,body:$body,messageId:$messageId){id body createdAt fromSupport}}',
        { id, body: reply.trim(), messageId },
      );
      setReply('');
      setMessageId(newIntakeId());
      setRows(previous => previous.map(row => row.id !== id ? row : {
        ...row,
        status: row.status === 'AWAITING_USER' ? 'IN_REVIEW' : row.status,
        messages: row.messages.some(message => message.id === replyToSupportRequest.id)
          ? row.messages : [...row.messages, replyToSupportRequest],
      }));
      setError('');
      setLoading(false);
    } catch (cause) {
      setError(intakeError(cause, language));
      setLoading(false);
    }
  };
  return (
    <HelpLayout title={open ? t('Request details', 'تفاصيل الطلب') : t('My support requests', 'طلبات الدعم')}>
      <View style={{ direction: ar ? 'rtl' : 'ltr', flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
        {(['all', 'open', 'resolved'] as const).map((key) => (
          <Pressable
            key={key}
            accessibilityRole="tab"
            accessibilityState={{ selected: filter === key }}
            onPress={() => setFilter(key)}
            style={{
              minHeight: 48,
              paddingHorizontal: spacing.md,
              borderRadius: radii.pill,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: filter === key ? colors.selectedSurface : colors.surfaceMuted,
            }}
          >
            <AppText variant="label" style={{ color: filter === key ? colors.selectedText : colors.text }}>
              {key === 'all' ? t('All', 'الكل') : key === 'open' ? t('Open', 'المفتوحة') : t('Resolved', 'المحلولة')}
            </AppText>
          </Pressable>
        ))}
      </View>
      {loading && rows.length === 0 ? (
        <Card>
          <AppText muted>{t('Loading requests…', 'جارٍ تحميل الطلبات…')}</AppText>
        </Card>
      ) : error ? (
        <Card style={{ gap: spacing.md }}>
          <AppText accessibilityRole="alert" style={{ color: colors.errorText }}>
            {error}
          </AppText>
          <Button
            variant="secondary"
            label={t('Try again', 'إعادة المحاولة')}
            onPress={() => {
              void load();
            }}
          />
        </Card>
      ) : visible.length === 0 ? (
        <Card style={{ alignItems: 'center', gap: spacing.sm }}>
          <Icon name="list" color={colors.textSubtle} />
          <AppText style={{ fontWeight: '600' }}>{t('No support requests yet', 'لا توجد طلبات دعم بعد')}</AppText>
          <AppText muted style={{ textAlign: 'center' }}>
            {t('Your submitted requests will appear here.', 'ستظهر طلباتك المرسلة هنا.')}
          </AppText>
        </Card>
      ) : (
        visible.map((row) => (
          <Card key={row.id} style={{ gap: spacing.sm }}>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded: open === row.id }}
              onPress={() => {
                setOpen(open === row.id ? undefined : row.id);
                setReply('');
                setMessageId(newIntakeId());
              }}
            >
              <View style={{ direction: ar ? 'rtl' : 'ltr', flexDirection: 'row', gap: spacing.sm }}>
                <View style={{ flex: 1 }}>
                  <AppText variant="caption" muted>
                    {row.kind === 'PROBLEM'
                      ? t('Problem report', 'بلاغ مشكلة')
                      : row.kind === 'IDEA'
                        ? t('Idea', 'فكرة')
                        : t('Support request', 'طلب دعم')}
                  </AppText>
                  <AppText style={{ fontSize: 16, fontWeight: '600' }}>{row.subject}</AppText>
                </View>
                <AppText
                  variant="caption"
                  style={{
                    color: ['RESOLVED'].includes(row.status)
                      ? colors.successText
                      : row.status === 'AWAITING_USER'
                        ? colors.warningText
                        : colors.primary,
                  }}
                >
                  {status(row.status)}
                </AppText>
              </View>
              <AppText variant="caption" muted dir="ltr">
                {row.reference} · {new Date(row.createdAt).toLocaleDateString(language)}
              </AppText>
            </Pressable>
            {open === row.id && (
              <View style={{ gap: spacing.md, borderTopWidth: 1, borderColor: colors.divider, paddingTop: spacing.md }}>
                <View>
                  <AppText variant="caption" muted>
                    {t('You', 'أنت')}
                  </AppText>
                  <AppText>{row.message}</AppText>
                </View>
                {row.messages.map((x) => (
                  <View
                    key={x.id}
                    style={{ padding: spacing.md, borderRadius: radii.md, backgroundColor: colors.surfaceMuted }}
                  >
                    <AppText variant="caption" muted>
                      {x.fromSupport ? t('Remi support', 'دعم ريمي') : t('You', 'أنت')} ·{' '}
                      {new Date(x.createdAt).toLocaleDateString(language)}
                    </AppText>
                    <AppText>{x.body}</AppText>
                  </View>
                ))}
                {!['RESOLVED', 'CLOSED'].includes(row.status) && (
                  <>
                    <FormField
                      label={t('Reply', 'رد')}
                      placeholder={t('Write a reply…', 'اكتب رداً…')}
                      value={reply}
                      onChangeText={(value) => {
                        setReply(value);
                        setMessageId(newIntakeId());
                      }}
                      multiline
                      maxLength={5000}
                    />
                    <Button
                      variant="secondary"
                      label={t('Send reply', 'إرسال الرد')}
                      disabled={!reply.trim() || loading}
                      onPress={() => {
                        void send(row.id);
                      }}
                    />
                  </>
                )}
              </View>
            )}
          </Card>
        ))
      )}
      {hasMore && !error && (
        <Button
          variant="secondary"
          disabled={loading}
          label={t('Load more', 'عرض المزيد')}
          onPress={() => {
            void load(rows.length);
          }}
        />
      )}
    </HelpLayout>
  );
}
