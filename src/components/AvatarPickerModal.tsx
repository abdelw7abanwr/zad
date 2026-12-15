import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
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
import { AvatarCategory, AvatarOption, AVATARS } from '@/constants/avatars';
import { AppFonts } from '@/constants/fonts';
import { Radius, Spacing } from '@/constants/theme';
import { useAppTheme } from '@/hooks/use-app-theme';
import { playSound } from '@/services/soundService';

type FilterTab = 'all' | AvatarCategory;

const FILTER_TABS: { value: FilterTab; label: string }[] = [
  { value: 'all', label: 'الكل (20)' },
  { value: 'male', label: 'ذكور' },
  { value: 'female', label: 'إناث' },
  { value: 'symbol', label: 'رموز' },
];

interface AvatarPickerModalProps {
  visible: boolean;
  selectedId: number;
  onSelect: (avatarId: number) => void;
  onClose: () => void;
}

export function AvatarPickerModal({
  visible,
  selectedId,
  onSelect,
  onClose,
}: AvatarPickerModalProps) {
  const { theme } = useAppTheme();
  const [filter, setFilter] = useState<FilterTab>('all');

  const filtered = useMemo(() => {
    if (filter === 'all') return AVATARS;
    return AVATARS.filter((item) => item.category === filter);
  }, [filter]);

  const renderAvatarCell = ({ item }: { item: AvatarOption }) => {
    const isSelected = item.id === selectedId;
    return (
      <Pressable
        accessibilityRole="radio"
        accessibilityState={{ checked: isSelected }}
        accessibilityLabel={item.labelAr}
        onPress={() => {
          playSound('tap');
          onSelect(item.id);
          onClose();
        }}
        style={styles.cellWrap}>
        <View
          style={[
            styles.avatarPedestal,
            {
              backgroundColor: isSelected ? '#9A7020' : theme.border,
            },
          ]}>
          <View
            style={[
              styles.avatarCircle,
              {
                borderColor: isSelected ? '#F5D67B' : theme.borderStrong,
                borderWidth: isSelected ? 3 : 1.5,
              },
            ]}>
            <Image
              source={item.source}
              style={styles.avatarImg}
              contentFit="cover"
              alt={item.labelAr}
              accessibilityLabel={item.labelAr}
            />
          </View>
        </View>
        {isSelected ? (
          <View
            style={[
              styles.checkBadge,
              { backgroundColor: theme.primary, borderColor: '#F5D67B' },
            ]}>
            <Ionicons name="checkmark" size={12} color="#FFFFFF" />
          </View>
        ) : null}
      </Pressable>
    );
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={() => {
            playSound('tap');
            onClose();
          }}
        />
        <GlassSurface
          variant="surface"
          radius={Radius.xl}
          style={styles.sheet}>
          <View style={styles.headerRow}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="إغلاق"
              onPress={() => {
                playSound('tap');
                onClose();
              }}
              style={[styles.closeBtn, { backgroundColor: theme.surfaceMuted }]}>
              <Ionicons name="close" size={20} color={theme.textSecondary} />
            </Pressable>
            <Text style={[styles.title, { color: theme.textPrimary }]}>
              اختر شخصيتك ثلاثية الأبعاد
            </Text>
          </View>

          <View
            style={[
              styles.filterBar,
              { backgroundColor: theme.surfaceMuted },
            ]}>
            {FILTER_TABS.map((tab) => {
              const active = filter === tab.value;
              return (
                <Pressable
                  key={tab.value}
                  onPress={() => {
                    playSound('tap');
                    setFilter(tab.value);
                  }}
                  style={[
                    styles.filterBtn,
                    active && { backgroundColor: theme.primary },
                  ]}>
                  <Text
                    style={[
                      styles.filterText,
                      {
                        color: active
                          ? theme.textOnPrimary
                          : theme.textPrimary,
                      },
                    ]}>
                    {tab.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <FlatList
            data={filtered}
            keyExtractor={(item) => String(item.id)}
            numColumns={4}
            renderItem={renderAvatarCell}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.gridContent}
            columnWrapperStyle={styles.gridRow}
            style={styles.gridList}
          />
        </GlassSurface>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(6, 20, 16, 0.62)',
    justifyContent: 'center',
    paddingHorizontal: Spacing.lg,
  },
  sheet: {
    padding: Spacing.lg,
    maxHeight: '80%',
    gap: Spacing.md,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  closeBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontFamily: AppFonts.bold,
    fontSize: 17,
    textAlign: 'right',
  },
  filterBar: {
    flexDirection: 'row-reverse',
    padding: 4,
    borderRadius: Radius.md,
    gap: 4,
  },
  filterBtn: {
    flex: 1,
    minHeight: 36,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  filterText: {
    fontFamily: AppFonts.bold,
    fontSize: 12,
  },
  gridList: {
    maxHeight: 380,
  },
  gridContent: {
    paddingVertical: 6,
    gap: 12,
  },
  gridRow: {
    justifyContent: 'space-between',
    gap: 8,
  },
  cellWrap: {
    flex: 1,
    maxWidth: '24%',
    alignItems: 'center',
    position: 'relative',
  },
  avatarPedestal: {
    width: 68,
    height: 72,
    borderRadius: 34,
    paddingBottom: 4,
    alignItems: 'center',
  },
  avatarCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    overflow: 'hidden',
  },
  avatarImg: {
    width: '100%',
    height: '100%',
  },
  checkBadge: {
    position: 'absolute',
    bottom: 2,
    right: 4,
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
