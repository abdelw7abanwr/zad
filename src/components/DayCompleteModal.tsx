import React from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { GlassSurface } from '@/components/GlassSurface';
import { Coin3D, TrophyBadge3D } from '@/components/Icons3D';
import { AppFonts } from '@/constants/fonts';
import { getFirstName } from '@/constants/prayers';
import { Radius, Spacing } from '@/constants/theme';
import { useAppTheme } from '@/hooks/use-app-theme';
import { playSound } from '@/services/soundService';
import { Gender } from '@/types/zad';

interface DayCompleteModalProps {
  visible: boolean;
  stageTitle: string;
  bonusPoints: number;
  fullName: string;
  gender: Gender;
  hasNextStage: boolean;
  onClose: () => void;
}

export function DayCompleteModal({
  visible,
  stageTitle,
  bonusPoints,
  fullName,
  gender,
  hasNextStage,
  onClose,
}: DayCompleteModalProps) {
  const { theme } = useAppTheme();

  const firstName = getFirstName(fullName);
  const isFemale = gender === 'female';

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Animated.View entering={FadeIn.duration(260)} style={styles.wrap}>
          <GlassSurface
            variant="glass"
            intensity="strong"
            radius={Radius.xl}
            style={styles.card}>
            <TrophyBadge3D size={74} claimed />

            <Text style={[styles.heading, { color: theme.textPrimary }]}>
              {isFemale ? 'بارك الله فيكِ' : 'بارك الله فيك'}
            </Text>

            <Text style={[styles.message, { color: theme.textSecondary }]}>
              {isFemale
                ? `أتممتِ الصلوات الخمس ليوم ${stageTitle} بنجاح يا ${firstName}.`
                : `أتممت الصلوات الخمس ليوم ${stageTitle} بنجاح يا ${firstName}.`}
            </Text>

            <View
              style={[
                styles.bonusBadge,
                {
                  backgroundColor: theme.goldSoft,
                  borderColor: theme.gold,
                },
              ]}>
              <Coin3D size={20} />
              <Text style={[styles.bonusText, { color: theme.gold }]}>
                +{bonusPoints} نقطة مكافأة إتمام اليوم
              </Text>
            </View>

            {hasNextStage ? (
              <Text style={[styles.unlockNote, { color: theme.primary }]}>
                تم تسجيل إنجازك في سجل الأيام المكتملة.
              </Text>
            ) : null}

            <Pressable
              onPress={() => {
                playSound('tap');
                onClose();
              }}
              style={({ pressed }) => [
                styles.button,
                {
                  backgroundColor: theme.primary,
                  opacity: pressed ? 0.88 : 1,
                },
              ]}>
              <Text style={[styles.buttonText, { color: theme.textOnPrimary }]}>
                متابعة
              </Text>
            </Pressable>
          </GlassSurface>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(10, 15, 16, 0.58)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.xl,
  },
  wrap: {
    width: '100%',
    maxWidth: 380,
  },
  card: {
    padding: Spacing.xxl,
    alignItems: 'center',
    gap: Spacing.md,
  },
  emblemCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.xs,
  },
  heading: {
    fontFamily: AppFonts.bold,
    fontSize: 22,
    textAlign: 'center',
  },
  message: {
    fontFamily: AppFonts.medium,
    fontSize: 15,
    lineHeight: 26,
    textAlign: 'center',
  },
  bonusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.pill,
    borderWidth: 1,
  },
  bonusText: {
    fontFamily: AppFonts.bold,
    fontSize: 14,
  },
  unlockNote: {
    fontFamily: AppFonts.medium,
    fontSize: 13,
    textAlign: 'center',
  },
  button: {
    width: '100%',
    minHeight: 48,
    paddingVertical: Spacing.md,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: Spacing.xs,
  },
  buttonText: {
    fontFamily: AppFonts.bold,
    fontSize: 16,
  },
});
