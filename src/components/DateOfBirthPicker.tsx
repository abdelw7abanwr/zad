import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { GlassSurface } from '@/components/GlassSurface';
import { AppFonts } from '@/constants/fonts';
import { ARABIC_MONTHS } from '@/constants/prayers';
import { Radius, Spacing } from '@/constants/theme';
import { useAppTheme } from '@/hooks/use-app-theme';
import { playSound } from '@/services/soundService';

interface DateOfBirthPickerProps {
  value: string | null; // YYYY-MM-DD
  onChange: (isoDate: string) => void;
  hasError?: boolean;
}

const CURRENT_YEAR = new Date().getFullYear();
const YEARS = Array.from({ length: 80 }, (_, i) => CURRENT_YEAR - 5 - i);
const MONTHS = Array.from({ length: 12 }, (_, i) => i + 1);

function getDaysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}

export function formatArabicDate(isoDate: string | null): string {
  if (!isoDate) return '';
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return isoDate;
  const monthName = ARABIC_MONTHS[m - 1] ?? String(m);
  return `${d} ${monthName} ${y}`;
}

export function DateOfBirthPicker({
  value,
  onChange,
  hasError,
}: DateOfBirthPickerProps) {
  const { theme } = useAppTheme();

  const parsed = useMemo(() => {
    if (!value) return { year: 2002, month: 1, day: 1 };
    const [y, m, d] = value.split('-').map(Number);
    return {
      year: y || 2002,
      month: m || 1,
      day: d || 1,
    };
  }, [value]);

  const [visible, setVisible] = useState(false);
  const [selYear, setSelYear] = useState(parsed.year);
  const [selMonth, setSelMonth] = useState(parsed.month);
  const [selDay, setSelDay] = useState(parsed.day);

  const days = useMemo(() => {
    const count = getDaysInMonth(selYear, selMonth);
    return Array.from({ length: count }, (_, i) => i + 1);
  }, [selYear, selMonth]);

  const openModal = () => {
    playSound('tap');
    setSelYear(parsed.year);
    setSelMonth(parsed.month);
    setSelDay(parsed.day);
    setVisible(true);
  };

  const handleConfirm = () => {
    playSound('tap');
    const maxDay = getDaysInMonth(selYear, selMonth);
    const safeDay = Math.min(selDay, maxDay);
    const mm = String(selMonth).padStart(2, '0');
    const dd = String(safeDay).padStart(2, '0');
    onChange(`${selYear}-${mm}-${dd}`);
    setVisible(false);
  };

  return (
    <>
      <Pressable
        onPress={openModal}
        accessibilityRole="button"
        accessibilityLabel="اختيار تاريخ الميلاد"
        style={({ pressed }) => [
          styles.trigger,
          {
            backgroundColor: theme.surfaceMuted,
            borderColor: hasError ? theme.danger : theme.border,
          },
          pressed && { opacity: 0.85 },
        ]}>
        <Ionicons name="chevron-down" size={18} color={theme.textMuted} />
        <Text
          style={[
            styles.triggerText,
            { color: value ? theme.textPrimary : theme.textMuted },
          ]}>
          {value ? formatArabicDate(value) : 'اختر تاريخ الميلاد'}
        </Text>
        <Ionicons name="calendar-outline" size={20} color={theme.primary} />
      </Pressable>

      <Modal
        visible={visible}
        transparent
        animationType="fade"
        onRequestClose={() => setVisible(false)}>
        <View style={styles.backdrop}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => {
              playSound('tap');
              setVisible(false);
            }}
          />
          <GlassSurface
            variant="glass"
            intensity="strong"
            radius={Radius.xl}
            style={styles.sheet}>
            <View style={styles.sheetHeader}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="إغلاق"
                onPress={() => {
                  playSound('tap');
                  setVisible(false);
                }}
                style={[styles.closeBtn, { backgroundColor: theme.surfaceMuted }]}>
                <Ionicons name="close" size={20} color={theme.textSecondary} />
              </Pressable>
              <Text style={[styles.sheetTitle, { color: theme.textPrimary }]}>
                اختر تاريخ الميلاد
              </Text>
            </View>

            <View style={styles.columnsHeader}>
              <Text style={[styles.colLabel, { color: theme.textMuted }]}>
                السنة
              </Text>
              <Text style={[styles.colLabel, { color: theme.textMuted }]}>
                الشهر
              </Text>
              <Text style={[styles.colLabel, { color: theme.textMuted }]}>
                اليوم
              </Text>
            </View>

            <View style={styles.columnsRow}>
              <FlatList
                data={YEARS}
                keyExtractor={(y) => String(y)}
                style={[styles.colList, { backgroundColor: theme.surfaceMuted }]}
                contentContainerStyle={styles.colContent}
                showsVerticalScrollIndicator={false}
                renderItem={({ item: y }) => {
                  const active = y === selYear;
                  return (
                    <Pressable
                      onPress={() => {
                        playSound('tap');
                        setSelYear(y);
                      }}
                      style={[
                        styles.optionPill,
                        active && { backgroundColor: theme.primary },
                      ]}>
                      <Text
                        style={[
                          styles.optionText,
                          {
                            color: active
                              ? theme.textOnPrimary
                              : theme.textPrimary,
                            fontFamily: active
                              ? AppFonts.bold
                              : AppFonts.medium,
                          },
                        ]}>
                        {y}
                      </Text>
                    </Pressable>
                  );
                }}
              />

              <FlatList
                data={MONTHS}
                keyExtractor={(m) => String(m)}
                style={[
                  styles.colList,
                  styles.colMonth,
                  { backgroundColor: theme.surfaceMuted },
                ]}
                contentContainerStyle={styles.colContent}
                showsVerticalScrollIndicator={false}
                renderItem={({ item: m }) => {
                  const active = m === selMonth;
                  return (
                    <Pressable
                      onPress={() => {
                        playSound('tap');
                        setSelMonth(m);
                      }}
                      style={[
                        styles.optionPill,
                        active && { backgroundColor: theme.primary },
                      ]}>
                      <Text
                        style={[
                          styles.optionText,
                          {
                            color: active
                              ? theme.textOnPrimary
                              : theme.textPrimary,
                            fontFamily: active
                              ? AppFonts.bold
                              : AppFonts.medium,
                          },
                        ]}>
                        {ARABIC_MONTHS[m - 1]}
                      </Text>
                    </Pressable>
                  );
                }}
              />

              <FlatList
                data={days}
                keyExtractor={(d) => String(d)}
                style={[styles.colList, { backgroundColor: theme.surfaceMuted }]}
                contentContainerStyle={styles.colContent}
                showsVerticalScrollIndicator={false}
                renderItem={({ item: d }) => {
                  const active = d === Math.min(selDay, days.length);
                  return (
                    <Pressable
                      onPress={() => {
                        playSound('tap');
                        setSelDay(d);
                      }}
                      style={[
                        styles.optionPill,
                        active && { backgroundColor: theme.primary },
                      ]}>
                      <Text
                        style={[
                          styles.optionText,
                          {
                            color: active
                              ? theme.textOnPrimary
                              : theme.textPrimary,
                            fontFamily: active
                              ? AppFonts.bold
                              : AppFonts.medium,
                          },
                        ]}>
                        {d}
                      </Text>
                    </Pressable>
                  );
                }}
              />
            </View>

            <Pressable
              onPress={handleConfirm}
              style={({ pressed }) => [
                styles.confirmBtn,
                {
                  backgroundColor: theme.primary,
                  opacity: pressed ? 0.88 : 1,
                },
              ]}>
              <Text
                style={[styles.confirmText, { color: theme.textOnPrimary }]}>
                تأكيد التاريخ ({Math.min(selDay, days.length)}{' '}
                {ARABIC_MONTHS[selMonth - 1]} {selYear})
              </Text>
            </Pressable>
          </GlassSurface>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  trigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 50,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderRadius: Radius.md,
    borderWidth: 1,
    gap: Spacing.sm,
  },
  triggerText: {
    flex: 1,
    fontFamily: AppFonts.medium,
    fontSize: 16,
    textAlign: 'right',
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(10, 15, 16, 0.56)',
    justifyContent: 'center',
    paddingHorizontal: Spacing.xl,
  },
  sheet: {
    padding: Spacing.xl,
    maxHeight: '78%',
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.md,
  },
  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetTitle: {
    fontFamily: AppFonts.bold,
    fontSize: 19,
  },
  columnsHeader: {
    flexDirection: 'row',
    marginBottom: Spacing.sm,
    gap: Spacing.sm,
  },
  colLabel: {
    flex: 1,
    textAlign: 'center',
    fontFamily: AppFonts.semiBold,
    fontSize: 13,
  },
  columnsRow: {
    flexDirection: 'row',
    height: 224,
    gap: Spacing.sm,
    marginBottom: Spacing.lg,
  },
  colList: {
    flex: 1,
    borderRadius: Radius.md,
  },
  colMonth: {
    flex: 1.25,
  },
  colContent: {
    padding: 6,
    gap: 4,
  },
  optionPill: {
    minHeight: 40,
    paddingVertical: 8,
    paddingHorizontal: 6,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionText: {
    fontSize: 14,
  },
  confirmBtn: {
    minHeight: 48,
    borderRadius: Radius.md,
    paddingVertical: Spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmText: {
    fontFamily: AppFonts.bold,
    fontSize: 15,
  },
});
