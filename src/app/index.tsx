import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AuroraBackdrop } from '@/components/AuroraBackdrop';
import { DateOfBirthPicker } from '@/components/DateOfBirthPicker';
import { GlassSurface } from '@/components/GlassSurface';
import { AppFonts } from '@/constants/fonts';
import { Radius, Spacing } from '@/constants/theme';
import { useAppTheme } from '@/hooks/use-app-theme';
import { playSound } from '@/services/soundService';
import { useZadStore } from '@/store/useZadStore';
import { Gender } from '@/types/zad';

function isValidTwoPartName(name: string): boolean {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter((part) => part.length >= 2);
  return parts.length >= 2;
}

export default function OnboardingScreen() {
  const { theme, isDark, toggleLightDark } = useAppTheme();

  const { edit } = useLocalSearchParams<{ edit?: string }>();
  const isEditing = edit === '1';

  const profile = useZadStore((state) => state.profile);
  const saveProfile = useZadStore((state) => state.saveProfile);

  const [fullName, setFullName] = useState(profile?.fullName ?? '');
  const [gender, setGender] = useState<Gender | null>(profile?.gender ?? null);
  const [birthDate, setBirthDate] = useState<string | null>(
    profile?.birthDate ?? null
  );
  const [errorText, setErrorText] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const btnScale = useSharedValue(1);

  useEffect(() => {
    if (profile && !isEditing) {
      router.replace('/(tabs)/map');
    }
  }, [profile, isEditing]);

  const btnAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: btnScale.value }],
  }));

  const nameInvalid = submitted && !isValidTwoPartName(fullName);
  const genderInvalid = submitted && !gender;
  const dobInvalid = submitted && !birthDate;

  const handleEnter = async () => {
    setSubmitted(true);

    if (!isValidTwoPartName(fullName)) {
      playSound('locked');
      setErrorText('يرجى كتابة الاسم الثنائي كاملاً (مثال: أحمد محمد).');
      return;
    }
    if (!gender) {
      playSound('locked');
      setErrorText('يرجى اختيار النوع (ذكر أو أنثى).');
      return;
    }
    if (!birthDate) {
      playSound('locked');
      setErrorText('يرجى اختيار تاريخ الميلاد.');
      return;
    }

    playSound('prayer');
    setErrorText(null);
    await saveProfile({
      fullName: fullName.trim().replace(/\s+/g, ' '),
      gender,
      birthDate,
    });
    router.replace('/(tabs)/map');
  };

  return (
    <View style={styles.root}>
      <AuroraBackdrop />

      <SafeAreaView style={styles.safeArea}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.flex}>
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}>
            {/* Top Utility Row */}
            <View style={styles.topRow}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={isDark ? 'التبديل إلى الوضع الفاتح' : 'التبديل إلى الوضع الداكن'}
                onPress={() => {
                  playSound('tap');
                  void toggleLightDark();
                }}
                style={({ pressed }) => [
                  styles.themeToggleBtn,
                  {
                    backgroundColor: theme.surface,
                    borderColor: theme.border,
                  },
                  pressed && { opacity: 0.78 },
                ]}>
                <Ionicons
                  name={isDark ? 'sunny-outline' : 'moon-outline'}
                  size={18}
                  color={theme.textPrimary}
                />
                <Text
                  style={[styles.themeToggleText, { color: theme.textPrimary }]}>
                  {isDark ? 'فاتح' : 'داكن'}
                </Text>
              </Pressable>

              {isEditing ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="العودة"
                  onPress={() => {
                    playSound('tap');
                    router.back();
                  }}
                  style={({ pressed }) => [
                    styles.backBtn,
                    {
                      backgroundColor: theme.surface,
                      borderColor: theme.border,
                    },
                    pressed && { opacity: 0.78 },
                  ]}>
                  <Text style={[styles.themeToggleText, { color: theme.textPrimary }]}>
                    رجوع
                  </Text>
                  <Ionicons
                    name="arrow-forward"
                    size={18}
                    color={theme.textPrimary}
                  />
                </Pressable>
              ) : null}
            </View>

            {/* Dignified Brand Header */}
            <View style={styles.header}>
              <Image
                source={require('@/assets/images/icon.png')}
                style={[styles.logoImage, { borderColor: theme.gold }]}
                contentFit="cover"
                accessibilityLabel="شعار تطبيق زاد"
              />

              <Text style={[styles.appTitle, { color: theme.textPrimary }]}>
                {isEditing ? 'تعديل البيانات الشخصية' : 'تطبيق زاد'}
              </Text>
              <Text style={[styles.appSubtitle, { color: theme.textSecondary }]}>
                متابعة الصلوات اليومية، المصحف الشريف، والأذكار
              </Text>
            </View>

            {/* Formal Form Surface */}
            <GlassSurface
              variant="surface"
              radius={Radius.xl}
              style={styles.card}>
              {/* Full Two-Part Name */}
              <View style={styles.fieldGroup}>
                <Text style={[styles.label, { color: theme.textPrimary }]}>
                  الاسم الثنائي
                </Text>
                <View
                  style={[
                    styles.inputBox,
                    {
                      backgroundColor: theme.surfaceMuted,
                      borderColor: nameInvalid ? theme.danger : theme.border,
                    },
                  ]}>
                  <TextInput
                    value={fullName}
                    onChangeText={(text) => {
                      setFullName(text);
                      if (errorText) setErrorText(null);
                    }}
                    placeholder="مثال: أحمد محمد"
                    placeholderTextColor={theme.textMuted}
                    style={[styles.input, { color: theme.textPrimary }]}
                    textAlign="right"
                    autoCapitalize="words"
                    returnKeyType="done"
                  />
                  <Ionicons
                    name="person-outline"
                    size={20}
                    color={theme.primary}
                  />
                </View>
              </View>

              {/* Gender Selector */}
              <View style={styles.fieldGroup}>
                <Text style={[styles.label, { color: theme.textPrimary }]}>
                  النوع
                </Text>
                <View style={styles.genderRow}>
                  <Pressable
                    accessibilityRole="radio"
                    accessibilityState={{ checked: gender === 'female' }}
                    onPress={() => {
                      playSound('tap');
                      setGender('female');
                      if (errorText) setErrorText(null);
                    }}
                    style={({ pressed }) => [
                      styles.genderOption,
                      {
                        backgroundColor:
                          gender === 'female'
                            ? theme.primarySoft
                            : theme.surfaceMuted,
                        borderColor:
                          gender === 'female'
                            ? theme.primary
                            : genderInvalid
                              ? theme.danger
                              : theme.border,
                      },
                      pressed && { opacity: 0.85 },
                    ]}>
                    <Ionicons
                      name="female-outline"
                      size={20}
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
                    onPress={() => {
                      playSound('tap');
                      setGender('male');
                      if (errorText) setErrorText(null);
                    }}
                    style={({ pressed }) => [
                      styles.genderOption,
                      {
                        backgroundColor:
                          gender === 'male'
                            ? theme.primarySoft
                            : theme.surfaceMuted,
                        borderColor:
                          gender === 'male'
                            ? theme.primary
                            : genderInvalid
                              ? theme.danger
                              : theme.border,
                      },
                      pressed && { opacity: 0.85 },
                    ]}>
                    <Ionicons
                      name="male-outline"
                      size={20}
                      color={
                        gender === 'male' ? theme.primary : theme.textSecondary
                      }
                    />
                    <Text
                      style={[
                        styles.genderText,
                        {
                          color:
                            gender === 'male'
                              ? theme.primary
                              : theme.textPrimary,
                        },
                      ]}>
                      ذكر
                    </Text>
                  </Pressable>
                </View>
              </View>

              {/* Date of Birth */}
              <View style={styles.fieldGroup}>
                <Text style={[styles.label, { color: theme.textPrimary }]}>
                  تاريخ الميلاد
                </Text>
                <DateOfBirthPicker
                  value={birthDate}
                  onChange={(iso) => {
                    setBirthDate(iso);
                    if (errorText) setErrorText(null);
                  }}
                  hasError={dobInvalid}
                />
              </View>

              {errorText ? (
                <View
                  style={[
                    styles.errorBanner,
                    {
                      backgroundColor: theme.dangerSoft,
                      borderColor: theme.danger,
                    },
                  ]}>
                  <Text style={[styles.errorText, { color: theme.danger }]}>
                    {errorText}
                  </Text>
                  <Ionicons
                    name="alert-circle-outline"
                    size={18}
                    color={theme.danger}
                  />
                </View>
              ) : null}

              {/* Enter CTA */}
              <Animated.View style={[styles.ctaWrap, btnAnimatedStyle]}>
                <Pressable
                  onPress={handleEnter}
                  onPressIn={() => {
                    btnScale.set(withSpring(0.98, { damping: 16 }));
                  }}
                  onPressOut={() => {
                    btnScale.set(withSpring(1, { damping: 14 }));
                  }}
                  style={[
                    styles.ctaButton,
                    { backgroundColor: theme.primary },
                  ]}>
                  <Text
                    style={[styles.ctaText, { color: theme.textOnPrimary }]}>
                    {isEditing ? 'حفظ التعديلات' : 'دخول'}
                  </Text>
                </Pressable>
              </Animated.View>
            </GlassSurface>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.xl,
    maxWidth: 460,
    width: '100%',
    alignSelf: 'center',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.xl,
  },
  themeToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 40,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.pill,
    borderWidth: 1,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 40,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.pill,
    borderWidth: 1,
  },
  themeToggleText: {
    fontFamily: AppFonts.semiBold,
    fontSize: 13,
  },
  header: {
    alignItems: 'center',
    marginBottom: Spacing.xxl,
  },
  logoImage: {
    width: 78,
    height: 78,
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    marginBottom: Spacing.md,
  },
  appTitle: {
    fontFamily: AppFonts.bold,
    fontSize: 26,
    lineHeight: 36,
    textAlign: 'center',
    marginBottom: Spacing.xs,
  },
  appSubtitle: {
    fontFamily: AppFonts.regular,
    fontSize: 15,
    lineHeight: 24,
    textAlign: 'center',
  },
  card: {
    padding: Spacing.xl,
    gap: Spacing.lg,
  },
  fieldGroup: {
    gap: Spacing.sm,
  },
  label: {
    fontFamily: AppFonts.semiBold,
    fontSize: 14,
    textAlign: 'right',
  },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 50,
    paddingHorizontal: Spacing.lg,
    borderRadius: Radius.md,
    borderWidth: 1,
    gap: Spacing.sm,
  },
  input: {
    flex: 1,
    fontFamily: AppFonts.medium,
    fontSize: 16,
    paddingVertical: 6,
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
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.sm,
    borderWidth: 1,
  },
  errorText: {
    fontFamily: AppFonts.medium,
    fontSize: 13,
    textAlign: 'right',
    flex: 1,
  },
  ctaWrap: {
    marginTop: Spacing.xs,
  },
  ctaButton: {
    minHeight: 52,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaText: {
    fontFamily: AppFonts.bold,
    fontSize: 16,
  },
});
