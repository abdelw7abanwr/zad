import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import React, { useEffect } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AuroraBackdrop } from '@/components/AuroraBackdrop';
import { GlassSurface } from '@/components/GlassSurface';
import { AppFonts } from '@/constants/fonts';
import { Radius, Spacing } from '@/constants/theme';
import { useAppTheme } from '@/hooks/use-app-theme';
import { playSound } from '@/services/soundService';
import { useZadStore } from '@/store/useZadStore';
import { useAuthSyncStore } from '@/sync/syncEngine';

export default function OnboardingHubScreen() {
  const { theme, isDark, toggleLightDark } = useAppTheme();
  const insets = useSafeAreaInsets();

  const profile = useZadStore((state) => state.profile);
  const isOnline = useAuthSyncStore((state) => state.isOnline);
  const oneTimeRecovery = useAuthSyncStore((state) => state.oneTimeRecovery);

  useEffect(() => {
    if (oneTimeRecovery) {
      router.replace('/recovery-card');
      return;
    }
    if (profile) {
      router.replace('/(tabs)/map');
    }
  }, [profile, oneTimeRecovery]);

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
          <View style={styles.topSideLeft}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={
                isDark ? 'التبديل إلى الوضع الفاتح' : 'التبديل إلى الوضع الداكن'
              }
              onPress={() => {
                playSound('tap');
                void toggleLightDark();
              }}
              style={styles.topIconHit}>
              <Ionicons
                name={isDark ? 'sunny-outline' : 'moon-outline'}
                size={20}
                color="#FFFFFF"
              />
            </Pressable>
          </View>

          <Text style={styles.topBarTitle}>زاد</Text>

          <View style={styles.topSideRight}>
            <View
              style={[
                styles.netPill,
                {
                  backgroundColor: isOnline
                    ? 'rgba(47, 168, 137, 0.25)'
                    : 'rgba(222, 192, 116, 0.24)',
                },
              ]}>
              <Ionicons
                name={isOnline ? 'wifi-outline' : 'cloud-offline-outline'}
                size={14}
                color={isOnline ? '#A5F0D8' : '#F2D583'}
              />
            </View>
          </View>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: insets.bottom + 32 },
        ]}
        showsVerticalScrollIndicator={false}>
        {/* 3D Diorama Welcome Hero */}
        <View style={styles.heroHeader}>
          <View
            style={[
              styles.dioramaFrame,
              {
                borderColor: theme.gold,
                borderBottomColor: isDark ? '#04120F' : '#B9923F',
              },
            ]}>
            <Image
              source={require('@/assets/images/welcome-3d-hero.jpg')}
              style={styles.dioramaImage}
              contentFit="cover"
              alt="عالم تطبيق زاد ثلاثي الأبعاد"
              accessibilityLabel="عالم تطبيق زاد ثلاثي الأبعاد"
            />
          </View>

          <View style={styles.logoPedestal}>
            <Image
              source={require('@/assets/images/icon.png')}
              style={styles.logoImage}
              contentFit="cover"
              alt="شعار تطبيق زاد"
              accessibilityLabel="شعار تطبيق زاد"
            />
          </View>

          <Text style={[styles.appTitle, { color: theme.textPrimary }]}>
            أهلاً بك في زاد
          </Text>
          <Text style={[styles.appSubtitle, { color: theme.textSecondary }]}>
            رفيقك اليومي للصلوات الخمس، المصحف الشريف، والأذكار بتجربة تعمل حتى
            بدون إنترنت مع مزامنة آمنة
          </Text>
        </View>

        {/* Auth Entry Card: Register OR Scan QR Login */}
        <GlassSurface variant="surface" radius={Radius.xl} style={styles.card}>
          {!isOnline ? (
            <View
              style={[
                styles.offlineNotice,
                {
                  backgroundColor: theme.goldSoft,
                  borderColor: theme.gold,
                },
              ]}>
              <Text style={[styles.offlineText, { color: theme.textPrimary }]}>
                أنت حالياً بدون اتصال بالإنترنت. إنشاء حساب جديد أو تسجيل الدخول
                لأول مرة ببطاقة QR يتطلب اتصالاً بالإنترنت.
              </Text>
              <Ionicons
                name="cloud-offline-outline"
                size={20}
                color={theme.gold}
              />
            </View>
          ) : null}

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="فتح حساب جديد"
            onPress={() => {
              playSound('tap');
              router.push('/register');
            }}
            style={({ pressed }) => [
              styles.primaryCta,
              {
                backgroundColor: theme.primary,
                borderColor: '#F2D583',
                borderBottomColor: '#05221B',
                opacity: pressed ? 0.9 : 1,
              },
            ]}>
            <MaterialCommunityIcons
              name="account-plus-outline"
              size={22}
              color="#F2D583"
            />
            <Text style={styles.primaryCtaText}>فتح حساب جديد</Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="تسجيل الدخول ببطاقة QR"
            onPress={() => {
              playSound('tap');
              router.push('/qr-login');
            }}
            style={({ pressed }) => [
              styles.secondaryCta,
              {
                backgroundColor: theme.surfaceMuted,
                borderColor: theme.gold,
                borderBottomColor: isDark ? '#5C4212' : '#B9923F',
                opacity: pressed ? 0.88 : 1,
              },
            ]}>
            <Ionicons name="qr-code-outline" size={21} color={theme.primary} />
            <Text style={[styles.secondaryCtaText, { color: theme.textPrimary }]}>
              تسجيل الدخول ببطاقة QR
            </Text>
          </Pressable>

          <View style={styles.highlightsRow}>
            <View style={styles.highlightItem}>
              <Ionicons
                name="shield-checkmark-outline"
                size={18}
                color={theme.primary}
              />
              <Text style={[styles.highlightLabel, { color: theme.textSecondary }]}>
                تشفير محلي آمن
              </Text>
            </View>
            <View style={styles.highlightItem}>
              <Ionicons
                name="cloud-offline-outline"
                size={18}
                color={theme.gold}
              />
              <Text style={[styles.highlightLabel, { color: theme.textSecondary }]}>
                يعمل بدون إنترنت
              </Text>
            </View>
            <View style={styles.highlightItem}>
              <Ionicons
                name="qr-code-outline"
                size={18}
                color={theme.primary}
              />
              <Text style={[styles.highlightLabel, { color: theme.textSecondary }]}>
                دخول فوري بـ QR
              </Text>
            </View>
          </View>
        </GlassSurface>

        <Text style={[styles.footerNote, { color: theme.textSecondary }]}>
          مشروع مفتوح المصدر، مجاني بالكامل وبدون إعلانات، صدقة جارية
        </Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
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
  topSideLeft: {
    width: 44,
    alignItems: 'flex-start',
  },
  topSideRight: {
    width: 44,
    alignItems: 'flex-end',
  },
  topBarTitle: {
    flex: 1,
    fontFamily: AppFonts.bold,
    fontSize: 18,
    color: '#FFFFFF',
    textAlign: 'center',
  },
  topIconHit: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  netPill: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.lg,
    maxWidth: 460,
    width: '100%',
    alignSelf: 'center',
    gap: Spacing.lg,
  },
  heroHeader: {
    alignItems: 'center',
  },
  dioramaFrame: {
    width: '100%',
    height: 176,
    borderRadius: Radius.xl,
    borderWidth: 2,
    borderBottomWidth: 4.5,
    overflow: 'hidden',
  },
  dioramaImage: {
    width: '100%',
    height: '100%',
  },
  logoPedestal: {
    width: 82,
    height: 86,
    borderRadius: 22,
    backgroundColor: '#7A581B',
    paddingBottom: 5,
    marginTop: -42,
    marginBottom: Spacing.sm,
    alignItems: 'center',
  },
  logoImage: {
    width: 82,
    height: 82,
    borderRadius: 21,
    borderWidth: 2.5,
    borderColor: '#F2D583',
    backgroundColor: '#0B4639',
  },
  appTitle: {
    fontFamily: AppFonts.extraBold,
    fontSize: 28,
    lineHeight: 38,
    textAlign: 'center',
    marginBottom: 4,
  },
  appSubtitle: {
    fontFamily: AppFonts.regular,
    fontSize: 14,
    lineHeight: 23,
    textAlign: 'center',
    paddingHorizontal: Spacing.sm,
  },
  card: {
    padding: Spacing.xl,
    gap: Spacing.md,
  },
  offlineNotice: {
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
  primaryCta: {
    minHeight: 54,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    borderBottomWidth: 4.5,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
  },
  primaryCtaText: {
    fontFamily: AppFonts.bold,
    fontSize: 16,
    color: '#FFFFFF',
  },
  secondaryCta: {
    minHeight: 54,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    borderBottomWidth: 4,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
  },
  secondaryCtaText: {
    fontFamily: AppFonts.bold,
    fontSize: 15,
  },
  highlightsRow: {
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    paddingTop: Spacing.xs,
    gap: Spacing.xs,
  },
  highlightItem: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  highlightLabel: {
    fontFamily: AppFonts.medium,
    fontSize: 11,
    textAlign: 'center',
  },
  footerNote: {
    fontFamily: AppFonts.medium,
    fontSize: 12,
    textAlign: 'center',
  },
});
