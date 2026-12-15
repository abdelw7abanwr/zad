import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CustomerApiError } from '@/api/customerApi';
import { AuroraBackdrop } from '@/components/AuroraBackdrop';
import { AvatarPickerModal } from '@/components/AvatarPickerModal';
import { DateOfBirthPicker } from '@/components/DateOfBirthPicker';
import { GlassSurface } from '@/components/GlassSurface';
import {
  DEFAULT_FEMALE_AVATAR_ID,
  DEFAULT_MALE_AVATAR_ID,
  getAvatarById,
} from '@/constants/avatars';
import { AppFonts } from '@/constants/fonts';
import { Radius, Spacing } from '@/constants/theme';
import { useAppTheme } from '@/hooks/use-app-theme';
import { playSound } from '@/services/soundService';
import { useAuthSyncStore } from '@/sync/syncEngine';
import { Gender } from '@/types/zad';

export default function RegisterScreen() {
  const { theme, isDark } = useAppTheme();
  const insets = useSafeAreaInsets();

  const isOnline = useAuthSyncStore((s) => s.isOnline);
  const registerAccount = useAuthSyncStore((s) => s.registerAccount);

  const [name, setName] = useState('');
  const [alias, setAlias] = useState('');
  const [gender, setGender] = useState<Gender | null>(null);
  const [birthDate, setBirthDate] = useState<string | null>(null);
  const [avatarId, setAvatarId] = useState<number>(DEFAULT_MALE_AVATAR_ID);
  const [customAvatarPicked, setCustomAvatarPicked] = useState(false);
  const [avatarPickerVisible, setAvatarPickerVisible] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [generalError, setGeneralError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  const selectedAvatar = getAvatarById(avatarId);

  const handleSelectGender = (next: Gender) => {
    playSound('tap');
    setGender(next);
    if (!customAvatarPicked) {
      setAvatarId(
        next === 'female' ? DEFAULT_FEMALE_AVATAR_ID : DEFAULT_MALE_AVATAR_ID
      );
    }
    setGeneralError(null);
    setFieldErrors((prev) => ({ ...prev, gender: [] }));
  };

  const handleSubmit = async () => {
    setGeneralError(null);
    setFieldErrors({});

    const trimmedName = name.trim().replace(/\s+/g, ' ');
    if (trimmedName.length < 2) {
      playSound('locked');
      setFieldErrors({ name: ['يرجى كتابة الاسم الكامل بشكل صحيح.'] });
      return;
    }
    if (!gender) {
      playSound('locked');
      setFieldErrors({ gender: ['يرجى اختيار النوع (ذكر أو أنثى).'] });
      return;
    }
    if (!birthDate) {
      playSound('locked');
      setFieldErrors({ date_of_birth: ['يرجى اختيار تاريخ الميلاد.'] });
      return;
    }
    if (!isOnline) {
      playSound('locked');
      setGeneralError(
        'إنشاء الحساب لأول مرة يتطلب اتصالاً بالإنترنت. اتصل بالإنترنت ثم أعد المحاولة.'
      );
      return;
    }

    setSubmitting(true);
    try {
      await registerAccount({
        name: trimmedName,
        alias: alias.trim() || undefined,
        gender,
        date_of_birth: birthDate,
        avatar_id: avatarId,
      });
      playSound('fanfare');
      router.replace('/recovery-card');
    } catch (err) {
      playSound('locked');
      if (err instanceof CustomerApiError) {
        setGeneralError(err.message);
        if (Object.keys(err.fieldErrors).length > 0) {
          setFieldErrors(err.fieldErrors);
        }
      } else {
        setGeneralError('تعذر إنشاء الحساب حالياً، يرجى المحاولة مرة أخرى.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={styles.root}>
      <AuroraBackdrop />

      {/* Top Bar */}
      <View
        style={[
          styles.solidTopBar,
          {
            backgroundColor: theme.headerBg,
            paddingTop: insets.top + 8,
          },
        ]}>
        <View style={styles.topBarInner}>
          <View style={styles.topSideSpacer} />
          <Text style={styles.topBarTitle}>فتح حساب جديد</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="العودة"
            onPress={() => {
              playSound('tap');
              router.back();
            }}
            style={styles.backBtn}>
            <Ionicons name="chevron-forward" size={24} color="#FFFFFF" />
          </Pressable>
        </View>
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}>
        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: insets.bottom + 36 },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <GlassSurface variant="surface" radius={Radius.xl} style={styles.card}>
            {/* 3D Avatar Selector Preview */}
            <View style={styles.avatarSection}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="تغيير الشخصية ثلاثية الأبعاد"
                onPress={() => {
                  playSound('tap');
                  setAvatarPickerVisible(true);
                }}
                style={styles.avatarTrigger}>
                <View
                  style={[
                    styles.avatarPedestal,
                    { backgroundColor: isDark ? '#05221B' : '#B9923F' },
                  ]}>
                  <View style={styles.avatarFrame}>
                    <Image
                      source={selectedAvatar.source}
                      style={styles.avatarImg}
                      contentFit="cover"
                      alt={selectedAvatar.labelAr}
                      accessibilityLabel={selectedAvatar.labelAr}
                    />
                  </View>
                </View>
                <View
                  style={[
                    styles.avatarEditPill,
                    { backgroundColor: theme.primary, borderColor: '#F2D583' },
                  ]}>
                  <Ionicons name="images-outline" size={14} color="#F2D583" />
                  <Text style={styles.avatarEditText}>اختر من 20 أفاتار 3D</Text>
                </View>
              </Pressable>
            </View>

            {!isOnline ? (
              <View
                style={[
                  styles.offlineBanner,
                  {
                    backgroundColor: theme.goldSoft,
                    borderColor: theme.gold,
                  },
                ]}>
                <Text style={[styles.offlineText, { color: theme.textPrimary }]}>
                  يلزم اتصال بالإنترنت لإتمام إنشاء الحساب وإصدار بطاقة QR
                  الخاصة بك.
                </Text>
                <Ionicons
                  name="cloud-offline-outline"
                  size={18}
                  color={theme.gold}
                />
              </View>
            ) : null}

            {/* Name */}
            <View style={styles.fieldGroup}>
              <Text style={[styles.label, { color: theme.textPrimary }]}>
                الاسم الكامل *
              </Text>
              <View
                style={[
                  styles.inputBox,
                  {
                    backgroundColor: theme.surfaceMuted,
                    borderColor: fieldErrors.name?.length
                      ? theme.danger
                      : theme.border,
                  },
                ]}>
                <TextInput
                  value={name}
                  onChangeText={(t) => {
                    setName(t);
                    setGeneralError(null);
                    setFieldErrors((p) => ({ ...p, name: [] }));
                  }}
                  placeholder="مثال: أحمد محمد"
                  placeholderTextColor={theme.textMuted}
                  style={[styles.input, { color: theme.textPrimary }]}
                  textAlign="right"
                />
                <Ionicons
                  name="person-outline"
                  size={19}
                  color={theme.primary}
                />
              </View>
              {fieldErrors.name?.[0] ? (
                <Text style={[styles.fieldErr, { color: theme.danger }]}>
                  {fieldErrors.name[0]}
                </Text>
              ) : null}
            </View>

            {/* Optional Alias */}
            <View style={styles.fieldGroup}>
              <Text style={[styles.label, { color: theme.textPrimary }]}>
                الكنية / الاسم المختصر (اختياري)
              </Text>
              <View
                style={[
                  styles.inputBox,
                  {
                    backgroundColor: theme.surfaceMuted,
                    borderColor: fieldErrors.alias?.length
                      ? theme.danger
                      : theme.border,
                  },
                ]}>
                <TextInput
                  value={alias}
                  onChangeText={(t) => {
                    setAlias(t);
                    setFieldErrors((p) => ({ ...p, alias: [] }));
                  }}
                  placeholder="مثال: أبو عبد الله"
                  placeholderTextColor={theme.textMuted}
                  style={[styles.input, { color: theme.textPrimary }]}
                  textAlign="right"
                />
                <Ionicons
                  name="at-outline"
                  size={19}
                  color={theme.textSecondary}
                />
              </View>
              {fieldErrors.alias?.[0] ? (
                <Text style={[styles.fieldErr, { color: theme.danger }]}>
                  {fieldErrors.alias[0]}
                </Text>
              ) : null}
            </View>

            {/* Gender (Immutable after registration) */}
            <View style={styles.fieldGroup}>
              <Text style={[styles.label, { color: theme.textPrimary }]}>
                النوع * (لا يمكن تغييره بعد التسجيل)
              </Text>
              <View style={styles.genderRow}>
                <Pressable
                  accessibilityRole="radio"
                  accessibilityState={{ checked: gender === 'female' }}
                  onPress={() => handleSelectGender('female')}
                  style={[
                    styles.genderOption,
                    {
                      backgroundColor:
                        gender === 'female'
                          ? theme.primarySoft
                          : theme.surfaceMuted,
                      borderColor:
                        gender === 'female'
                          ? theme.primary
                          : fieldErrors.gender?.length
                            ? theme.danger
                            : theme.border,
                    },
                  ]}>
                  <Ionicons
                    name="female-outline"
                    size={19}
                    color={
                      gender === 'female' ? theme.primary : theme.textSecondary
                    }
                  />
                  <Text
                    style={[
                      styles.genderText,
                      {
                        color:
                          gender === 'female'
                            ? theme.primary
                            : theme.textPrimary,
                      },
                    ]}>
                    أنثى
                  </Text>
                </Pressable>

                <Pressable
                  accessibilityRole="radio"
                  accessibilityState={{ checked: gender === 'male' }}
                  onPress={() => handleSelectGender('male')}
                  style={[
                    styles.genderOption,
                    {
                      backgroundColor:
                        gender === 'male'
                          ? theme.primarySoft
                          : theme.surfaceMuted,
                      borderColor:
                        gender === 'male'
                          ? theme.primary
                          : fieldErrors.gender?.length
                            ? theme.danger
                            : theme.border,
                    },
                  ]}>
                  <Ionicons
                    name="male-outline"
                    size={19}
                    color={
                      gender === 'male' ? theme.primary : theme.textSecondary
                    }
                  />
                  <Text
                    style={[
                      styles.genderText,
                      {
                        color:
                          gender === 'male' ? theme.primary : theme.textPrimary,
                      },
                    ]}>
                    ذكر
                  </Text>
                </Pressable>
              </View>
              {fieldErrors.gender?.[0] ? (
                <Text style={[styles.fieldErr, { color: theme.danger }]}>
                  {fieldErrors.gender[0]}
                </Text>
              ) : null}
            </View>

            {/* Date of Birth (Immutable after registration) */}
            <View style={styles.fieldGroup}>
              <Text style={[styles.label, { color: theme.textPrimary }]}>
                تاريخ الميلاد * (لا يمكن تغييره بعد التسجيل)
              </Text>
              <DateOfBirthPicker
                value={birthDate}
                onChange={(iso) => {
                  setBirthDate(iso);
                  setGeneralError(null);
                  setFieldErrors((p) => ({ ...p, date_of_birth: [] }));
                }}
                hasError={Boolean(fieldErrors.date_of_birth?.length)}
              />
              {fieldErrors.date_of_birth?.[0] ? (
                <Text style={[styles.fieldErr, { color: theme.danger }]}>
                  {fieldErrors.date_of_birth[0]}
                </Text>
              ) : null}
            </View>

            {generalError ? (
              <View
                style={[
                  styles.errorBanner,
                  {
                    backgroundColor: theme.dangerSoft,
                    borderColor: theme.danger,
                  },
                ]}>
                <Text style={[styles.errorText, { color: theme.danger }]}>
                  {generalError}
                </Text>
                <Ionicons
                  name="alert-circle-outline"
                  size={18}
                  color={theme.danger}
                />
              </View>
            ) : null}

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="إنشاء الحساب وإصدار بطاقة QR"
              disabled={submitting}
              onPress={() => void handleSubmit()}
              style={({ pressed }) => [
                styles.submitBtn,
                {
                  backgroundColor: theme.primary,
                  borderColor: '#F2D583',
                  borderBottomColor: '#05221B',
                  opacity: submitting ? 0.72 : pressed ? 0.9 : 1,
                },
              ]}>
              {submitting ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.submitBtnText}>
                  إنشاء الحساب وإصدار بطاقة QR
                </Text>
              )}
            </Pressable>

            <Pressable
              onPress={() => {
                playSound('tap');
                router.replace('/qr-login');
              }}
              style={styles.switchLink}>
              <Text style={[styles.switchLinkText, { color: theme.primary }]}>
                لديك بطاقة QR بالفعل؟ سجّل الدخول الآن
              </Text>
            </Pressable>
          </GlassSurface>
        </ScrollView>
      </KeyboardAvoidingView>

      <AvatarPickerModal
        visible={avatarPickerVisible}
        selectedId={avatarId}
        onSelect={(id) => {
          setAvatarId(id);
          setCustomAvatarPicked(true);
        }}
        onClose={() => setAvatarPickerVisible(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  solidTopBar: {
    paddingHorizontal: Spacing.md,
    paddingBottom: 12,
  },
  topBarInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    maxWidth: 500,
    width: '100%',
    alignSelf: 'center',
    minHeight: 36,
  },
  topSideSpacer: {
    width: 40,
  },
  topBarTitle: {
    flex: 1,
    fontFamily: AppFonts.bold,
    fontSize: 18,
    color: '#FFFFFF',
    textAlign: 'center',
  },
  backBtn: {
    width: 40,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
    maxWidth: 480,
    width: '100%',
    alignSelf: 'center',
  },
  card: {
    padding: Spacing.xl,
    gap: Spacing.md,
  },
  avatarSection: {
    alignItems: 'center',
    marginBottom: Spacing.xs,
  },
  avatarTrigger: {
    alignItems: 'center',
    gap: 10,
  },
  avatarPedestal: {
    width: 96,
    height: 102,
    borderRadius: 48,
    paddingBottom: 6,
    alignItems: 'center',
  },
  avatarFrame: {
    width: 96,
    height: 96,
    borderRadius: 48,
    borderWidth: 3,
    borderColor: '#F2D583',
    overflow: 'hidden',
  },
  avatarImg: {
    width: '100%',
    height: '100%',
  },
  avatarEditPill: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: Radius.pill,
    borderWidth: 1.2,
  },
  avatarEditText: {
    fontFamily: AppFonts.bold,
    fontSize: 12,
    color: '#FFFFFF',
  },
  offlineBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    padding: Spacing.md,
    borderRadius: Radius.md,
    borderWidth: 1,
  },
  offlineText: {
    flex: 1,
    fontFamily: AppFonts.medium,
    fontSize: 12,
    lineHeight: 19,
    textAlign: 'right',
  },
  fieldGroup: {
    gap: 6,
  },
  label: {
    fontFamily: AppFonts.semiBold,
    fontSize: 13,
    textAlign: 'right',
  },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 50,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.md,
    borderWidth: 1.2,
    gap: Spacing.sm,
  },
  input: {
    flex: 1,
    fontFamily: AppFonts.medium,
    fontSize: 15,
    paddingVertical: 6,
  },
  fieldErr: {
    fontFamily: AppFonts.medium,
    fontSize: 12,
    textAlign: 'right',
  },
  genderRow: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  genderOption: {
    flex: 1,
    minHeight: 50,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    borderRadius: Radius.md,
    borderWidth: 1.5,
  },
  genderText: {
    fontFamily: AppFonts.bold,
    fontSize: 15,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: Spacing.sm,
    padding: Spacing.md,
    borderRadius: Radius.md,
    borderWidth: 1,
  },
  errorText: {
    flex: 1,
    fontFamily: AppFonts.medium,
    fontSize: 13,
    textAlign: 'right',
  },
  submitBtn: {
    minHeight: 54,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    borderBottomWidth: 4.5,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: Spacing.xs,
  },
  submitBtnText: {
    fontFamily: AppFonts.bold,
    fontSize: 15,
    color: '#FFFFFF',
  },
  switchLink: {
    alignItems: 'center',
    paddingVertical: 6,
  },
  switchLinkText: {
    fontFamily: AppFonts.bold,
    fontSize: 13,
  },
});
