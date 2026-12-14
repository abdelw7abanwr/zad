import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React from 'react';
import {
  FlatList,
  Linking,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AuroraBackdrop } from '@/components/AuroraBackdrop';
import { GlassSurface } from '@/components/GlassSurface';
import { AppFonts } from '@/constants/fonts';
import { Radius, Spacing } from '@/constants/theme';
import { useAppTheme } from '@/hooks/use-app-theme';
import { playSound } from '@/services/soundService';

export interface LegalSection {
  id: string;
  title: string;
  body: string;
}

interface LegalDocumentScreenProps {
  title: string;
  subtitle: string;
  iconName: keyof typeof MaterialCommunityIcons.glyphMap;
  sections: LegalSection[];
}

export function LegalDocumentScreen({
  title,
  subtitle,
  iconName,
  sections,
}: LegalDocumentScreenProps) {
  const { theme } = useAppTheme();
  const insets = useSafeAreaInsets();

  const openDeveloperSite = () => {
    playSound('tap');
    void Linking.openURL('https://olovix.com').catch(() => {});
  };

  const renderSection = ({
    item,
    index,
  }: {
    item: LegalSection;
    index: number;
  }) => (
    <GlassSurface variant="surface" radius={Radius.lg} style={styles.card}>
      <View style={styles.sectionTitleRow}>
        <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>
          {item.title}
        </Text>
        <View
          style={[
            styles.indexBadge,
            { backgroundColor: theme.primarySoft },
          ]}>
          <Text style={[styles.indexBadgeText, { color: theme.primary }]}>
            {index + 1}
          </Text>
        </View>
      </View>
      <Text style={[styles.sectionBody, { color: theme.textSecondary }]}>
        {item.body}
      </Text>
    </GlassSurface>
  );

  return (
    <View style={styles.root}>
      <AuroraBackdrop />

      <View style={styles.safeArea}>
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

            <Text style={styles.topBarTitle} numberOfLines={1}>
              {title}
            </Text>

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

        <FlatList
          data={sections}
          keyExtractor={(s) => s.id}
          renderItem={renderSection}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.listContent,
            { paddingBottom: insets.bottom + 44 },
          ]}
          ListHeaderComponent={
            <GlassSurface
              variant="surface"
              radius={Radius.xl}
              style={styles.introCard}>
              <View
                style={[
                  styles.introIconWrap,
                  {
                    backgroundColor: theme.primarySoft,
                    borderColor: theme.border,
                  },
                ]}>
                <MaterialCommunityIcons
                  name={iconName}
                  size={28}
                  color={theme.primary}
                />
              </View>
              <Text style={[styles.introTitle, { color: theme.textPrimary }]}>
                {title}
              </Text>
              <Text style={[styles.introSub, { color: theme.textSecondary }]}>
                {subtitle}
              </Text>
            </GlassSurface>
          }
          ListFooterComponent={
            <View style={styles.footerBlock}>
              <GlassSurface
                variant="surface"
                radius={Radius.xl}
                style={[
                  styles.sadaqahCard,
                  { borderColor: theme.gold, borderWidth: 1.2 },
                ]}>
                <MaterialCommunityIcons
                  name="heart-outline"
                  size={22}
                  color={theme.gold}
                />
                <Text
                  style={[styles.sadaqahTitle, { color: theme.textPrimary }]}>
                  صدقة جارية عن روح المطور ووالديه
                </Text>
                <Text
                  style={[styles.sadaqahBody, { color: theme.textSecondary }]}>
                  اللهم اجعل هذا العمل خالصاً لوجهك الكريم، واغفر للمطور ووالديه
                  وارحمهما، وبارك في كل من انتفع به أو نشره.
                </Text>
              </GlassSurface>

              <View style={styles.metaFooter}>
                <Text
                  style={[styles.openSourceText, { color: theme.textSecondary }]}>
                  مشروع مفتوح المصدر، مجاني بالكامل وبدون إعلانات
                </Text>
                <Pressable
                  accessibilityRole="link"
                  accessibilityLabel="موقع الشركة المطورة olovix.com"
                  onPress={openDeveloperSite}
                  style={styles.devLinkRow}>
                  <Ionicons
                    name="open-outline"
                    size={14}
                    color={theme.primary}
                  />
                  <Text style={[styles.devLinkText, { color: theme.primary }]}>
                    تطوير: olovix.com
                  </Text>
                </Pressable>
              </View>
            </View>
          }
        />
      </View>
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
  listContent: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
    maxWidth: 488,
    width: '100%',
    alignSelf: 'center',
    gap: Spacing.md,
  },
  introCard: {
    padding: Spacing.xl,
    alignItems: 'center',
    gap: Spacing.sm,
    marginBottom: Spacing.xs,
  },
  introIconWrap: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  introTitle: {
    fontFamily: AppFonts.bold,
    fontSize: 20,
    textAlign: 'center',
  },
  introSub: {
    fontFamily: AppFonts.regular,
    fontSize: 13,
    lineHeight: 22,
    textAlign: 'center',
  },
  card: {
    padding: Spacing.lg,
    gap: Spacing.sm,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: Spacing.sm,
  },
  indexBadge: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  indexBadgeText: {
    fontFamily: AppFonts.bold,
    fontSize: 12,
  },
  sectionTitle: {
    flex: 1,
    fontFamily: AppFonts.bold,
    fontSize: 15,
    textAlign: 'right',
  },
  sectionBody: {
    fontFamily: AppFonts.regular,
    fontSize: 14,
    lineHeight: 24,
    textAlign: 'right',
  },
  footerBlock: {
    marginTop: Spacing.sm,
    gap: Spacing.md,
  },
  sadaqahCard: {
    padding: Spacing.lg,
    alignItems: 'center',
    gap: 6,
  },
  sadaqahTitle: {
    fontFamily: AppFonts.bold,
    fontSize: 15,
    textAlign: 'center',
  },
  sadaqahBody: {
    fontFamily: AppFonts.regular,
    fontSize: 13,
    lineHeight: 22,
    textAlign: 'center',
  },
  metaFooter: {
    alignItems: 'center',
    gap: 6,
    paddingVertical: Spacing.xs,
  },
  openSourceText: {
    fontFamily: AppFonts.semiBold,
    fontSize: 12,
    textAlign: 'center',
  },
  devLinkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
  },
  devLinkText: {
    fontFamily: AppFonts.bold,
    fontSize: 13,
  },
});
