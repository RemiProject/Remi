import { errorMessage } from '@/services/kitchen-api';
import { useEffect, useState } from 'react';
import { AccountScreen } from '@/components/account/account-ui';
import { AppText, Button, Card } from '@/components/ui/core';
import { FormField } from '@/components/ui/form-field';
import { useLanguage } from '@/providers/language-provider';
import { getAccountProfile, updateAccountProfile } from '@/services/account-service';

export default function EditProfileScreen() {
  const ar = useLanguage().language === 'ar';
  const [firstName, setFirst] = useState(''),
    [lastName, setLast] = useState(''),
    [phone, setPhone] = useState('');
  const [busy, setBusy] = useState(true),
    [message, setMessage] = useState('');
  useEffect(() => {
    void getAccountProfile()
      .then((p) => {
        const parts = p.name.trim().split(/\s+/);
        setFirst(parts.shift() ?? '');
        setLast(parts.join(' '));
        setPhone(p.phoneNumber ?? '');
      })
      .catch((e) => setMessage(errorMessage(e, ar ? 'ar' : 'en')))
      .finally(() => setBusy(false));
  }, [ar]);
  const save = async () => {
    setBusy(true);
    setMessage('');
    try {
      await updateAccountProfile({ firstName, lastName, phoneNumber: phone.trim() || null });
      setMessage(ar ? 'تم حفظ التغييرات.' : 'Changes saved.');
    } catch (e) {
      setMessage(errorMessage(e, ar ? 'ar' : 'en'));
    } finally {
      setBusy(false);
    }
  };
  return (
    <AccountScreen title={ar ? 'تعديل الملف الشخصي' : 'Edit profile'}>
      <Card>
        <FormField
          label={ar ? 'الاسم الأول' : 'First name'}
          value={firstName}
          onChangeText={setFirst}
          autoComplete="given-name"
        />
        <FormField
          label={ar ? 'اسم العائلة' : 'Last name'}
          value={lastName}
          onChangeText={setLast}
          autoComplete="family-name"
        />
        <FormField
          label={ar ? 'رقم الهاتف (اختياري)' : 'Phone number (optional)'}
          value={phone}
          onChangeText={setPhone}
          inputDirection="ltr"
          keyboardType="phone-pad"
          placeholder="+201001234567"
        />
        <Button
          label={busy ? (ar ? 'جارٍ الحفظ…' : 'Saving…') : ar ? 'حفظ التغييرات' : 'Save changes'}
          disabled={busy || !firstName.trim() || !lastName.trim()}
          onPress={() => void save()}
        />
        {message ? <AppText accessibilityRole="alert">{message}</AppText> : null}
      </Card>
    </AccountScreen>
  );
}
