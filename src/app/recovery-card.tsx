import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AuroraBackdrop } from '@/components/AuroraBackdrop';
import { GlassSurface } from '@/components/GlassSurface';
import { AppFonts } from '@/constants/fonts';
import { Radius, Spacing } from '@/constants/theme';
import { useAppTheme } from '@/hooks/use-app-theme';
import { playSound } from '@/services/soundService';
import { useAuthSyncStore } from '@/sync/syncEngine';

export default function RecoveryCardScreen() {
  const { theme } = useAppTheme();
  const insets = useSafeAreaInsets();

  const oneTimeRecovery = useAuthSyncStore((s) => s.oneTimeRecovery);
  const clearOneTimeRecovery = useAuthSyncStore((s) => s.clearOneTimeRecovery);
  const setLocalRecoveryBackupPreference = useAuthSyncStore(
    (s) => s.setLocalRecoveryBackupPreference
  );

  const [keepLocalBackup, setKeepLocalBackup] = useState(false);
  const [copiedNotice, setCopiedNotice] = useState(false);
  const [confirmedSaved, setConfirmedSaved] = useState(false);

  const qrJson = useMemo(() => {
    if (!oneTimeRecovery) return '';
    return JSON.stringify(oneTimeRecovery.qrPayload);
  }, [oneTimeRecovery]);

  if (!oneTimeRecovery) {
    return (
      <View style={styles.root}>
        <AuroraBackdrop />
        <View style={styles.emptyWrap}>
          <GlassSurface
            variant="surface"
            radius={Radius.xl}
            style={styles.emptyCard}>
            <Ionicons
              name="shield-checkmark-outline"
              size={34}
              color={theme.primary}
            />
            <Text style={[styles.emptyTitle, { color: theme.textPrimary }]}>
              تم حفظ بطاقة الاسترداد مسبقاً
            </Text>
            <Pressable
              onPress={() => {
                playSound('tap');
                router.replace('/(tabs)/map');
              }}
              style={[styles.primaryBtn, { backgroundColor: theme.primary }]}>
              <Text style={styles.primaryBtnText}>الانتقال إلى التطبيق</Text>
            </Pressable>
          </GlassSurface>
        </View>
      </View>
    );
  }

  const { qrPayload, reason } = oneTimeRecovery;

  const handleCopyJson = async () => {
    playSound('tap');
    await Clipboard.setStringAsync(qrJson);
    setCopiedNotice(true);
    setTimeout(() => setCopiedNotice(false), 2600);
  };

  const handleShareCard = async () => {
    playSound('tap');
    try {
      await Share.share({
        title: 'بطاقة استرداد حساب زاد',
        message: `بطاقة استرداد حساب زاد (احتفظ بها في مكان آمن):\nالمعرّف: ${qrPayload.uid}\nبيانات QR:\n${qrJson}`,
      });
    } catch {
      // User dismissed share sheet
    }
  };

  const handleContinue = async () => {
    if (!confirmedSaved) {
      playSound('locked');
      return;
    }
    playSound('prayer');
    await setLocalRecoveryBackupPreference(
      keepLocalBackup,
      keepLocalBackup ? qrPayload.recovery_token : undefined
    );
    clearOneTimeRecovery();
    if (reason === 'rotate') {
      router.replace('/(tabs)/profile');
    } else {
      router.replace('/(tabs)/map');
    }
  };

  return (
    <View style={styles.root}>
      <AuroraBackdrop />

      <View
        style={[
          styles.solidTopBar,
          {
            backgroundColor: theme.headerBg,
            paddingTop: insets.top + 8,
          },
        ]}>
        <View style={styles.topBarInner}>
          <Text style={styles.topBarTitle}>
            {reason === 'rotate'
              ? 'بطاقة الاسترداد الجديدة'
              : 'بطاقة استرداد حسابك'}
          </Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: insets.bottom + 36 },
        ]}
        showsVerticalScrollIndicator={false}>
        {/* Critical Shown-Once Warning */}
        <GlassSurface
          variant="surface"
          radius={Radius.xl}
          style={[
            styles.warningCard,
            { borderColor: theme.danger },
          ]}>
          <View style={styles.warningHeader}>
            <Text style={[styles.warningTitle, { color: theme.danger }]}>
              تُعرض هذه البطاقة مرة واحدة فقط
            </Text>
            <Ionicons name="warning-outline" size={22} color={theme.danger} />
          </View>
          <Text style={[styles.warningBody, { color: theme.textSecondary }]}>
            {reason === 'rotate'
              ? 'تم إبطال بطاقة الاسترداد القديمة فوراً. اطبع أو احفظ هذه البطاقة الجديدة الآن، لأن الخادم لا يحتفظ بنسخة قابلة للعرض مجدداً.'
              : 'احتفظ بصورة لبطاقة QR أو اطبعها في مكان آمن. هي مفتاح الدخول الوحيد لحسابك لاحقاً ولا يمكن عرضها مرة أخرى بعد إغلاق هذه الشاشة.'}
          </Text>
        </GlassSurface>

        {/* Physical-Style Scannable ZAD QR Card */}
        <GlassSurface
          variant="surface"
          radius={Radius.xl}
          style={[styles.qrCard, { borderColor: theme.gold }]}>
          <View style={styles.qrHeaderRow}>
            <View
              style={[
                styles.uidBadge,
                { backgroundColor: theme.primarySoft, borderColor: theme.primary },
              ]}>
              <Text style={[styles.uidText, { color: theme.primary }]}>
                {qrPayload.uid}
              </Text>
            </View>
            <Text style={[styles.qrCardTitle, { color: theme.textPrimary }]}>
              بطاقة زاد الرقمية
            </Text>
          </View>

          <View style={styles.qrWhiteFrame}>
            <QRCode
              value={qrJson}
              size={212}
              color="#0B332A"
              backgroundColor="#FFFFFF"
              ecl="M"
            />
          </View>

          <View
            style={[
              styles.tokenBox,
              {
                backgroundColor: theme.surfaceMuted,
                borderColor: theme.border,
              },
            ]}>
            <Text style={[styles.tokenLabel, { color: theme.textSecondary }]}>
              رمز الاسترداد (64 حرفاً):
            </Text>
            <Text
              selectable
              style={[styles.tokenValue, { color: theme.textPrimary }]}>
              {qrPayload.recovery_token}
            </Text>
          </View>

          <View style={styles.actionsRow}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="مشاركة بطاقة الاسترداد"
              onPress={() => void handleShareCard()}
              style={[
                styles.secondaryBtn,
                {
                  backgroundColor: theme.surfaceMuted,
                  borderColor: theme.border,
                },
              ]}>
              <Ionicons
                name="share-outline"
                size={18}
                color={theme.textPrimary}
              />
              <Text
                style={[styles.secondaryBtnText, { color: theme.textPrimary }]}>
                مشاركة / حفظ
              </Text>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="نسخ بيانات QR"
              onPress={() => void handleCopyJson()}
              style={[
                styles.secondaryBtn,
                {
                  backgroundColor: theme.goldSoft,
                  borderColor: theme.gold,
                },
              ]}>
              <Ionicons
                name={copiedNotice ? 'checkmark-circle' : 'copy-outline'}
                size={18}
                color={theme.gold}
              />
              <Text style={[styles.secondaryBtnText, { color: theme.gold }]}>
                {copiedNotice ? 'تم النسخ' : 'نسخ JSON'}
              </Text>
            </Pressable>
          </View>
        </GlassSurface>

        {/* Optional Local Encrypted Backup Opt-in */}
        <GlassSurface
          variant="surface"
          radius={Radius.xl}
          style={styles.optInCard}>
          <View style={styles.optInRow}>
            <Switch
              value={keepLocalBackup}
              onValueChange={(v) => {
                playSound('tap');
                setKeepLocalBackup(v);
              }}
              trackColor={{ false: theme.borderStrong, true: theme.primary }}
              thumbColor="#FFFFFF"
            />
            <View style={styles.optInTextCol}>
              <Text style={[styles.optInTitle, { color: theme.textPrimary }]}>
                نسخة مشفّرة على هذا الجهاز (اختياري)
              </Text>
              <Text style={[styles.optInSub, { color: theme.textSecondary }]}>
                عند التفعيل يُحفظ الرمز في التخزين الآمن بالجهاز لإعادة المصادقة
                تلقائياً عند انتهاء الجلسة. يُفضَّل إبقاء البطاقة الورقية مرجعك
                الأساسي.
              </Text>
            </View>
          </View>
        </GlassSurface>

        {/* Confirmation Check & Continue */}
        <Pressable
          accessibilityRole="checkbox"
          accessibilityState={{ checked: confirmedSaved }}
          onPress={() => {
            playSound('tap');
            setConfirmedSaved((prev) => !prev);
          }}
          style={[
            styles.confirmRow,
            {
              backgroundColor: confirmedSaved
                ? theme.primarySoft
                : theme.surface,
              borderColor: confirmedSaved ? theme.primary : theme.border,
            },
          ]}>
          <Text style={[styles.confirmText, { color: theme.textPrimary }]}>
            أؤكد أنني حفظت أو صوّرت بطاقة الاسترداد في مكان آمن
          </Text>
          <MaterialCommunityIcons
            name={
              confirmedSaved
                ? 'checkbox-marked'
                : 'checkbox-blank-outline'
            }
            size={24}
            color={confirmedSaved ? theme.primary : theme.textMuted}
          />
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="متابعة إلى التطبيق"
          onPress={() => void handleContinue()}
          style={({ pressed }) => [
            styles.primaryBtn,
            {
              backgroundColor: confirmedSaved
                ? theme.primary
                : theme.surfaceMuted,
              borderColor: confirmedSaved ? '#F2D583' : theme.border,
              borderBottomColor: confirmedSaved ? '#05221B' : theme.borderStrong,
              opacity: pressed ? 0.9 : 1,
            },
          ]}>
          <Text
            style={[
              styles.primaryBtnText,
              { color: confirmedSaved ? '#FFFFFF' : theme.textMuted },
            ]}>
            {reason === 'rotate'
              ? 'تم الحفظ، العودة للملف الشخصي'
              : 'حفظت البطاقة، ابدأ رحلتي في زاد'}
          </Text>
        </Pressable>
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
    maxWidth: 500,
    width: '100%',
    alignSelf: 'center',
    minHeight: 36,
    justifyContent: 'center',
  },
  topBarTitle: {
    fontFamily: AppFonts.bold,
    fontSize: 18,
    color: '#FFFFFF',
    textAlign: 'center',
  },
  scrollContent: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
    maxWidth: 480,
    width: '100%',
    alignSelf: 'center',
    gap: Spacing.md,
  },
  warningCard: {
    padding: Spacing.lg,
    gap: 6,
  },
  warningHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: Spacing.sm,
  },
  warningTitle: {
    fontFamily: AppFonts.bold,
    fontSize: 15,
    textAlign: 'right',
  },
  warningBody: {
    fontFamily: AppFonts.regular,
    fontSize: 13,
    lineHeight: 21,
    textAlign: 'right',
  },
  qrCard: {
    padding: Spacing.xl,
    alignItems: 'center',
    gap: Spacing.md,
  },
  qrHeaderRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  qrCardTitle: {
    fontFamily: AppFonts.bold,
    fontSize: 16,
  },
  uidBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: Radius.pill,
    borderWidth: 1,
  },
  uidText: {
    fontFamily: AppFonts.extraBold,
    fontSize: 13,
    letterSpacing: 0.6,
  },
  qrWhiteFrame: {
    padding: 16,
    borderRadius: Radius.lg,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#E5D3A1',
  },
  tokenBox: {
    width: '100%',
    padding: Spacing.md,
    borderRadius: Radius.md,
    borderWidth: 1,
    gap: 4,
  },
  tokenLabel: {
    fontFamily: AppFonts.semiBold,
    fontSize: 12,
    textAlign: 'right',
  },
  tokenValue: {
    fontFamily: AppFonts.medium,
    fontSize: 11,
    lineHeight: 18,
    textAlign: 'left',
  },
  actionsRow: {
    width: '100%',
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  secondaryBtn: {
    flex: 1,
    minHeight: 46,
    borderRadius: Radius.md,
    borderWidth: 1.2,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  secondaryBtnText: {
    fontFamily: AppFonts.bold,
    fontSize: 13,
  },
  optInCard: {
    padding: Spacing.lg,
  },
  optInRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  optInTextCol: {
    flex: 1,
    alignItems: 'flex-end',
    gap: 3,
  },
  optInTitle: {
    fontFamily: AppFonts.bold,
    fontSize: 14,
    textAlign: 'right',
  },
  optInSub: {
    fontFamily: AppFonts.regular,
    fontSize: 12,
    lineHeight: 19,
    textAlign: 'right',
  },
  confirmRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: Spacing.sm,
    padding: Spacing.md,
    borderRadius: Radius.md,
    borderWidth: 1.3,
  },
  confirmText: {
    flex: 1,
    fontFamily: AppFonts.bold,
    fontSize: 13,
    textAlign: 'right',
  },
  primaryBtn: {
    minHeight: 54,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    borderBottomWidth: 4.5,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.lg,
  },
  primaryBtnText: {
    fontFamily: AppFonts.bold,
    fontSize: 15,
    color: '#FFFFFF',
  },
  emptyWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xl,
  },
  emptyCard: {
    width: '100%',
    maxWidth: 360,
    padding: Spacing.xl,
    alignItems: 'center',
    gap: Spacing.md,
  },
  emptyTitle: {
    fontFamily: AppFonts.bold,
    fontSize: 17,
    textAlign: 'center',
  },
});
