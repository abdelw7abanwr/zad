import { Ionicons } from '@expo/vector-icons';
import {
  BarcodeScanningResult,
  CameraView,
  useCameraPermissions,
} from 'expo-camera';
import * as Clipboard from 'expo-clipboard';
import { router } from 'expo-router';
import React, { useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  CustomerApiError,
  isValidRecoveryToken,
  isValidUid,
  parseQrPayload,
} from '@/api/customerApi';
import { AuroraBackdrop } from '@/components/AuroraBackdrop';
import { GlassSurface } from '@/components/GlassSurface';
import { AppFonts } from '@/constants/fonts';
import { Radius, Spacing } from '@/constants/theme';
import { useAppTheme } from '@/hooks/use-app-theme';
import { playSound } from '@/services/soundService';
import { useAuthSyncStore } from '@/sync/syncEngine';

export default function QrLoginScreen() {
  const { theme } = useAppTheme();
  const insets = useSafeAreaInsets();

  const isOnline = useAuthSyncStore((s) => s.isOnline);
  const loginWithQrCredentials = useAuthSyncStore(
    (s) => s.loginWithQrCredentials
  );

  const [permission, requestPermission] = useCameraPermissions();
  const [mode, setMode] = useState<'scan' | 'manual'>(
    Platform.OS === 'web' ? 'manual' : 'scan'
  );
  const [uid, setUid] = useState('');
  const [recoveryToken, setRecoveryToken] = useState('');
  const [saveLocalBackup, setSaveLocalBackup] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [scanLocked, setScanLocked] = useState(false);

  const scanLockRef = useRef(false);

  const performLogin = async (targetUid: string, targetToken: string) => {
    setErrorMsg(null);

    if (!isValidUid(targetUid)) {
      playSound('locked');
      setErrorMsg('صيغة المعرّف غير صحيحة (مثال: ZAD-XXXXXXX).');
      return;
    }
    if (!isValidRecoveryToken(targetToken)) {
      playSound('locked');
      setErrorMsg('رمز الاسترداد يجب أن يتكون من 64 حرفاً ست عشرياً بالضبط.');
      return;
    }
    if (!isOnline) {
      playSound('locked');
      setErrorMsg('تسجيل الدخول ببطاقة QR يتطلب اتصالاً بالإنترنت.');
      return;
    }

    setSubmitting(true);
    try {
      await loginWithQrCredentials({
        uid: targetUid.trim().toUpperCase(),
        recovery_token: targetToken.trim().toLowerCase(),
        saveLocalRecoveryBackup: saveLocalBackup,
      });
      playSound('prayer');
      router.replace('/(tabs)/map');
    } catch (err) {
      playSound('locked');
      if (err instanceof CustomerApiError) {
        if (err.status === 403) {
          setErrorMsg(
            'تم إيقاف هذا الحساب ولا يمكن تسجيل الدخول حالياً. يرجى مراجعة الدعم.'
          );
        } else {
          setErrorMsg(err.message);
        }
      } else {
        setErrorMsg('تعذر تسجيل الدخول حالياً، تحقق من البطاقة واتصال الإنترنت.');
      }
      scanLockRef.current = false;
      setScanLocked(false);
    } finally {
      setSubmitting(false);
    }
  };

  const handleBarcodeScanned = (result: BarcodeScanningResult) => {
    if (scanLockRef.current || submitting) return;
    const decoded = parseQrPayload(result.data);
    if (!decoded) {
      playSound('locked');
      setErrorMsg(
        'الرمز الممسوح ليس بطاقة زاد صالحة. تأكد من مسح رمز QR الخاص ببطاقة زاد.'
      );
      return;
    }

    scanLockRef.current = true;
    setScanLocked(true);
    setUid(decoded.uid);
    setRecoveryToken(decoded.recovery_token);
    void performLogin(decoded.uid, decoded.recovery_token);
  };

  const handlePasteQrJson = async () => {
    playSound('tap');
    setErrorMsg(null);
    const clip = await Clipboard.getStringAsync();
    const decoded = parseQrPayload(clip);
    if (decoded) {
      setUid(decoded.uid);
      setRecoveryToken(decoded.recovery_token);
      return;
    }
    setErrorMsg('الحافظة لا تحتوي على بيانات JSON صالحة لبطاقة زاد.');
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
          <Text style={styles.topBarTitle}>تسجيل الدخول ببطاقة QR</Text>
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
          {/* Mode Switcher */}
          <GlassSurface variant="surface" radius={Radius.xl} style={styles.card}>
            <View
              style={[
                styles.segmentBar,
                { backgroundColor: theme.surfaceMuted },
              ]}>
              <Pressable
                onPress={() => {
                  playSound('tap');
                  setMode('manual');
                  setErrorMsg(null);
                }}
                style={[
                  styles.segmentBtn,
                  mode === 'manual' && { backgroundColor: theme.primary },
                ]}>
                <Ionicons
                  name="keypad-outline"
                  size={16}
                  color={mode === 'manual' ? '#FFFFFF' : theme.textSecondary}
                />
                <Text
                  style={[
                    styles.segmentText,
                    {
                      color:
                        mode === 'manual' ? '#FFFFFF' : theme.textPrimary,
                    },
                  ]}>
                  إدخال / لصق يدوي
                </Text>
              </Pressable>

              <Pressable
                onPress={() => {
                  playSound('tap');
                  setMode('scan');
                  setErrorMsg(null);
                  scanLockRef.current = false;
                  setScanLocked(false);
                }}
                style={[
                  styles.segmentBtn,
                  mode === 'scan' && { backgroundColor: theme.primary },
                ]}>
                <Ionicons
                  name="qr-code-outline"
                  size={16}
                  color={mode === 'scan' ? '#FFFFFF' : theme.textSecondary}
                />
                <Text
                  style={[
                    styles.segmentText,
                    {
                      color: mode === 'scan' ? '#FFFFFF' : theme.textPrimary,
                    },
                  ]}>
                  مسح الكاميرا
                </Text>
              </Pressable>
            </View>

            <Text style={[styles.privacyHint, { color: theme.textSecondary }]}>
              يتم فك رمز QR محلياً على جهازك فقط دون رفع أي صور للبطاقة إلى
              الخادم.
            </Text>

            {mode === 'scan' ? (
              <View style={styles.scannerSection}>
                {Platform.OS === 'web' ? (
                  <View
                    style={[
                      styles.permissionBox,
                      {
                        backgroundColor: theme.surfaceMuted,
                        borderColor: theme.border,
                      },
                    ]}>
                    <Ionicons
                      name="qr-code-outline"
                      size={32}
                      color={theme.primary}
                    />
                    <Text
                      style={[
                        styles.permissionText,
                        { color: theme.textSecondary },
                      ]}>
                      على المتصفح، استخدم تبويب «إدخال / لصق يدوي» للصق بيانات
                      بطاقة QR مباشرة.
                    </Text>
                  </View>
                ) : !permission?.granted ? (
                  <View
                    style={[
                      styles.permissionBox,
                      {
                        backgroundColor: theme.surfaceMuted,
                        borderColor: theme.border,
                      },
                    ]}>
                    <Ionicons
                      name="camera-outline"
                      size={34}
                      color={theme.primary}
                    />
                    <Text
                      style={[
                        styles.permissionText,
                        { color: theme.textSecondary },
                      ]}>
                      اسمح للتطبيق بالوصول إلى الكاميرا لمسح رمز QR الخاص ببطاقة
                      زاد.
                    </Text>
                    <Pressable
                      onPress={() => {
                        playSound('tap');
                        void requestPermission();
                      }}
                      style={[
                        styles.permBtn,
                        { backgroundColor: theme.primary },
                      ]}>
                      <Text style={styles.permBtnText}>تفعيل الكاميرا</Text>
                    </Pressable>
                  </View>
                ) : (
                  <View
                    style={[
                      styles.cameraFrame,
                      { borderColor: theme.gold },
                    ]}>
                    <CameraView
                      style={StyleSheet.absoluteFill}
                      facing="back"
                      barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
                      onBarcodeScanned={
                        scanLocked ? undefined : handleBarcodeScanned
                      }
                    />
                    <View pointerEvents="none" style={styles.scanReticle} />
                    {submitting ? (
                      <View
                        style={[
                          StyleSheet.absoluteFill,
                          styles.scanLoadingMask,
                        ]}>
                        <ActivityIndicator size="large" color="#F2D583" />
                        <Text style={styles.scanLoadingText}>
                          جاري التحقق من البطاقة...
                        </Text>
                      </View>
                    ) : null}
                  </View>
                )}
              </View>
            ) : (
              <View style={styles.manualSection}>
                <Pressable
                  onPress={() => void handlePasteQrJson()}
                  style={[
                    styles.pasteBtn,
                    {
                      backgroundColor: theme.goldSoft,
                      borderColor: theme.gold,
                    },
                  ]}>
                  <Ionicons
                    name="clipboard-outline"
                    size={17}
                    color={theme.gold}
                  />
                  <Text style={[styles.pasteBtnText, { color: theme.gold }]}>
                    لصق بيانات بطاقة QR (JSON) من الحافظة
                  </Text>
                </Pressable>

                <View style={styles.fieldGroup}>
                  <Text style={[styles.label, { color: theme.textPrimary }]}>
                    معرّف الحساب (UID)
                  </Text>
                  <View
                    style={[
                      styles.inputBox,
                      {
                        backgroundColor: theme.surfaceMuted,
                        borderColor: theme.border,
                      },
                    ]}>
                    <TextInput
                      value={uid}
                      onChangeText={(t) => {
                        setUid(t.toUpperCase());
                        setErrorMsg(null);
                      }}
                      placeholder="ZAD-XXXXXXX"
                      placeholderTextColor={theme.textMuted}
                      autoCapitalize="characters"
                      autoCorrect={false}
                      style={[styles.input, { color: theme.textPrimary }]}
                      textAlign="left"
                    />
                    <Ionicons
                      name="card-outline"
                      size={18}
                      color={theme.primary}
                    />
                  </View>
                </View>

                <View style={styles.fieldGroup}>
                  <Text style={[styles.label, { color: theme.textPrimary }]}>
                    رمز الاسترداد (64 حرفاً)
                  </Text>
                  <View
                    style={[
                      styles.tokenInputBox,
                      {
                        backgroundColor: theme.surfaceMuted,
                        borderColor: theme.border,
                      },
                    ]}>
                    <TextInput
                      value={recoveryToken}
                      onChangeText={(t) => {
                        setRecoveryToken(t.trim());
                        setErrorMsg(null);
                      }}
                      placeholder="أدخل رمز الاسترداد المكوّن من 64 حرفاً..."
                      placeholderTextColor={theme.textMuted}
                      autoCapitalize="none"
                      autoCorrect={false}
                      multiline
                      style={[styles.tokenInput, { color: theme.textPrimary }]}
                      textAlign="left"
                    />
                  </View>
                </View>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="تسجيل الدخول"
                  disabled={submitting}
                  onPress={() => void performLogin(uid, recoveryToken)}
                  style={({ pressed }) => [
                    styles.submitBtn,
                    {
                      backgroundColor: theme.primary,
                      borderColor: '#F2D583',
                      borderBottomColor: '#05221B',
                      opacity: submitting ? 0.7 : pressed ? 0.9 : 1,
                    },
                  ]}>
                  {submitting ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <Text style={styles.submitBtnText}>تسجيل الدخول</Text>
                  )}
                </Pressable>
              </View>
            )}

            {/* Local Encrypted Backup Opt-in */}
            <View
              style={[styles.divider, { backgroundColor: theme.border }]}
            />
            <View style={styles.optInRow}>
              <Switch
                value={saveLocalBackup}
                onValueChange={(v) => {
                  playSound('tap');
                  setSaveLocalBackup(v);
                }}
                trackColor={{ false: theme.borderStrong, true: theme.primary }}
                thumbColor="#FFFFFF"
              />
              <View style={styles.optInTextCol}>
                <Text style={[styles.optInTitle, { color: theme.textPrimary }]}>
                  حفظ نسخة مشفّرة على هذا الجهاز
                </Text>
                <Text style={[styles.optInSub, { color: theme.textSecondary }]}>
                  يُتيح تجديد الجلسة تلقائياً عند العودة للإنترنت دون إعادة مسح
                  البطاقة.
                </Text>
              </View>
            </View>

            {errorMsg ? (
              <View
                style={[
                  styles.errorBanner,
                  {
                    backgroundColor: theme.dangerSoft,
                    borderColor: theme.danger,
                  },
                ]}>
                <Text style={[styles.errorText, { color: theme.danger }]}>
                  {errorMsg}
                </Text>
                <Ionicons
                  name="alert-circle-outline"
                  size={18}
                  color={theme.danger}
                />
              </View>
            ) : null}

            <Pressable
              onPress={() => {
                playSound('tap');
                router.replace('/register');
              }}
              style={styles.switchLink}>
              <Text style={[styles.switchLinkText, { color: theme.primary }]}>
                ليس لديك حساب بعد؟ افتح حساباً جديداً الآن
              </Text>
            </Pressable>
          </GlassSurface>
        </ScrollView>
      </KeyboardAvoidingView>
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
  segmentBar: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: Radius.md,
    gap: 4,
  },
  segmentBtn: {
    flex: 1,
    minHeight: 42,
    borderRadius: Radius.sm,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  segmentText: {
    fontFamily: AppFonts.bold,
    fontSize: 13,
  },
  privacyHint: {
    fontFamily: AppFonts.regular,
    fontSize: 12,
    lineHeight: 19,
    textAlign: 'center',
  },
  scannerSection: {
    alignItems: 'center',
  },
  permissionBox: {
    width: '100%',
    padding: Spacing.xl,
    borderRadius: Radius.lg,
    borderWidth: 1,
    alignItems: 'center',
    gap: Spacing.md,
  },
  permissionText: {
    fontFamily: AppFonts.medium,
    fontSize: 13,
    lineHeight: 21,
    textAlign: 'center',
  },
  permBtn: {
    paddingHorizontal: Spacing.xl,
    minHeight: 44,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  permBtnText: {
    fontFamily: AppFonts.bold,
    fontSize: 14,
    color: '#FFFFFF',
  },
  cameraFrame: {
    width: '100%',
    height: 280,
    borderRadius: Radius.xl,
    borderWidth: 2.5,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#061511',
  },
  scanReticle: {
    width: 184,
    height: 184,
    borderRadius: 22,
    borderWidth: 2.5,
    borderColor: '#F2D583',
  },
  scanLoadingMask: {
    backgroundColor: 'rgba(6, 22, 18, 0.72)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
  },
  scanLoadingText: {
    fontFamily: AppFonts.bold,
    fontSize: 14,
    color: '#FFFFFF',
  },
  manualSection: {
    gap: Spacing.md,
  },
  pasteBtn: {
    minHeight: 44,
    borderRadius: Radius.md,
    borderWidth: 1.2,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: Spacing.md,
  },
  pasteBtnText: {
    fontFamily: AppFonts.bold,
    fontSize: 13,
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
    minHeight: 48,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.md,
    borderWidth: 1.2,
    gap: Spacing.sm,
  },
  input: {
    flex: 1,
    fontFamily: AppFonts.bold,
    fontSize: 15,
    paddingVertical: 6,
  },
  tokenInputBox: {
    minHeight: 74,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.md,
    borderWidth: 1.2,
  },
  tokenInput: {
    fontFamily: AppFonts.medium,
    fontSize: 12,
    lineHeight: 19,
  },
  submitBtn: {
    minHeight: 54,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    borderBottomWidth: 4.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitBtnText: {
    fontFamily: AppFonts.bold,
    fontSize: 15,
    color: '#FFFFFF',
  },
  divider: {
    height: 1,
    width: '100%',
  },
  optInRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  optInTextCol: {
    flex: 1,
    alignItems: 'flex-end',
    gap: 2,
  },
  optInTitle: {
    fontFamily: AppFonts.bold,
    fontSize: 13,
    textAlign: 'right',
  },
  optInSub: {
    fontFamily: AppFonts.regular,
    fontSize: 11,
    lineHeight: 18,
    textAlign: 'right',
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
  switchLink: {
    alignItems: 'center',
    paddingVertical: 4,
  },
  switchLinkText: {
    fontFamily: AppFonts.bold,
    fontSize: 13,
  },
});
