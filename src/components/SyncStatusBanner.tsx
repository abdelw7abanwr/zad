import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { GlassSurface } from '@/components/GlassSurface';
import { AppFonts } from '@/constants/fonts';
import { Radius, Spacing } from '@/constants/theme';
import { useAppTheme } from '@/hooks/use-app-theme';
import { playSound } from '@/services/soundService';
import { useAuthSyncStore } from '@/sync/syncEngine';

function formatSyncTimeAr(iso: string | null): string {
  if (!iso) return 'لم تتم المزامنة بعد';
  try {
    const dt = new Date(iso);
    const h = dt.getHours();
    const m = String(dt.getMinutes()).padStart(2, '0');
    const period = h >= 12 ? 'م' : 'ص';
    const h12 = h % 12 === 0 ? 12 : h % 12;
    return `آخر مزامنة ${h12}:${m} ${period}`;
  } catch {
    return 'تمت المزامنة';
  }
}

export function SyncStatusBanner({
  onReloginPress,
}: {
  onReloginPress?: () => void;
}) {
  const { theme } = useAppTheme();

  const isOnline = useAuthSyncStore((s) => s.isOnline);
  const syncStatus = useAuthSyncStore((s) => s.syncStatus);
  const lastSyncedAt = useAuthSyncStore((s) => s.lastSyncedAt);
  const lastSyncError = useAuthSyncStore((s) => s.lastSyncError);
  const accountBlocked = useAuthSyncStore((s) => s.accountBlocked);
  const blockedMessage = useAuthSyncStore((s) => s.blockedMessage);
  const requiresQrRelogin = useAuthSyncStore((s) => s.requiresQrRelogin);
  const outbox = useAuthSyncStore((s) => s.outbox);
  const syncNow = useAuthSyncStore((s) => s.syncNow);

  const pendingProfileOps = outbox.filter(
    (item) => item.type === 'profile.patch' || item.type === 'auth.logout'
  ).length;
  const pendingPointsOps = outbox.filter(
    (item) => item.type === 'future.points.event'
  ).length;

  const isSyncing = syncStatus === 'syncing';

  const statusMeta = accountBlocked
    ? {
        icon: 'ban-outline' as const,
        color: theme.danger,
        bg: theme.dangerSoft,
        title: 'الحساب موقوف مؤقتاً',
        sub:
          blockedMessage ||
          'تم إيقاف المزامنة والتعديلات لحين مراجعة حالة الحساب.',
      }
    : requiresQrRelogin
      ? {
          icon: 'qr-code-outline' as const,
          color: theme.danger,
          bg: theme.dangerSoft,
          title: 'انتهت صلاحية الجلسة',
          sub: 'يرجى مسح بطاقة QR لإعادة تسجيل الدخول واستكمال المزامنة.',
        }
      : !isOnline || syncStatus === 'offline'
        ? {
            icon: 'cloud-offline-outline' as const,
            color: theme.gold,
            bg: theme.goldSoft,
            title: 'وضع عدم الاتصال (Offline)',
            sub:
              pendingProfileOps > 0
                ? `لديك ${pendingProfileOps} تعديل محفوظ محلياً وسيُزامن تلقائياً عند عودة الإنترنت.`
                : 'بياناتك محفوظة محلياً وستُزامن تلقائياً عند عودة الاتصال.',
          }
        : isSyncing
          ? {
              icon: 'sync-outline' as const,
              color: theme.primary,
              bg: theme.primarySoft,
              title: 'جاري المزامنة...',
              sub: 'تحديث الملف الشخصي وإرسال التعديلات المحفوظة.',
            }
          : syncStatus === 'failed'
            ? {
                icon: 'alert-circle-outline' as const,
                color: theme.danger,
                bg: theme.dangerSoft,
                title: 'تعذرت المزامنة',
                sub:
                  lastSyncError ||
                  'ستتم إعادة المحاولة تلقائياً أو اضغط مزامنة الآن.',
              }
            : {
                icon: 'cloud-done-outline' as const,
                color: theme.primary,
                bg: theme.primarySoft,
                title: 'متصل ومُزامَن',
                sub: formatSyncTimeAr(lastSyncedAt),
              };

  return (
    <GlassSurface
      variant="surface"
      radius={Radius.xl}
      style={[
        styles.card,
        accountBlocked && { borderColor: theme.danger },
      ]}>
      <View style={styles.topRow}>
        {requiresQrRelogin && onReloginPress ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="إعادة تسجيل الدخول ببطاقة QR"
            onPress={() => {
              playSound('tap');
              onReloginPress();
            }}
            style={[
              styles.actionBtn,
              { backgroundColor: theme.danger },
            ]}>
            <Text style={styles.actionBtnText}>مسح QR</Text>
          </Pressable>
        ) : !accountBlocked ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="مزامنة الآن"
            disabled={isSyncing || !isOnline}
            onPress={() => {
              playSound('tap');
              void syncNow({ force: true });
            }}
            style={[
              styles.actionBtn,
              {
                backgroundColor:
                  isSyncing || !isOnline ? theme.surfaceMuted : theme.primary,
              },
            ]}>
            {isSyncing ? (
              <ActivityIndicator size="small" color={theme.primary} />
            ) : (
              <>
                <Ionicons
                  name="sync-outline"
                  size={14}
                  color={isOnline ? '#FFFFFF' : theme.textMuted}
                />
                <Text
                  style={[
                    styles.actionBtnText,
                    { color: isOnline ? '#FFFFFF' : theme.textMuted },
                  ]}>
                  مزامنة الآن
                </Text>
              </>
            )}
          </Pressable>
        ) : null}

        <View style={styles.infoRight}>
          <View style={styles.textCol}>
            <Text style={[styles.title, { color: theme.textPrimary }]}>
              {statusMeta.title}
            </Text>
            <Text style={[styles.sub, { color: theme.textSecondary }]}>
              {statusMeta.sub}
            </Text>
          </View>
          <View style={[styles.iconCircle, { backgroundColor: statusMeta.bg }]}>
            <Ionicons
              name={statusMeta.icon}
              size={20}
              color={statusMeta.color}
            />
          </View>
        </View>
      </View>

      {pendingProfileOps > 0 || pendingPointsOps > 0 ? (
        <View
          style={[
            styles.queueStrip,
            {
              backgroundColor: theme.surfaceMuted,
              borderColor: theme.border,
            },
          ]}>
          <Ionicons name="layers-outline" size={14} color={theme.gold} />
          <Text style={[styles.queueText, { color: theme.textSecondary }]}>
            {pendingProfileOps > 0
              ? `تعديلات ملف قيد المزامنة: ${pendingProfileOps}`
              : ''}
            {pendingProfileOps > 0 && pendingPointsOps > 0 ? ' | ' : ''}
            {pendingPointsOps > 0
              ? `أحداث نقاط محفوظة محلياً (قيد انتظار واجهة نقاط الخادم): ${pendingPointsOps}`
              : ''}
          </Text>
        </View>
      ) : null}
    </GlassSurface>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  infoRight: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: Spacing.sm,
  },
  textCol: {
    flex: 1,
    alignItems: 'flex-end',
    gap: 2,
  },
  title: {
    fontFamily: AppFonts.bold,
    fontSize: 14,
    textAlign: 'right',
  },
  sub: {
    fontFamily: AppFonts.regular,
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'right',
  },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionBtn: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingHorizontal: 12,
    minHeight: 34,
    minWidth: 88,
    borderRadius: Radius.pill,
  },
  actionBtnText: {
    fontFamily: AppFonts.bold,
    fontSize: 12,
    color: '#FFFFFF',
  },
  queueStrip: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radius.sm,
    borderWidth: 1,
  },
  queueText: {
    flex: 1,
    fontFamily: AppFonts.medium,
    fontSize: 11,
    textAlign: 'right',
  },
});
