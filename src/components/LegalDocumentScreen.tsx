import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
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

const WELCOME_DIORAMA = require('@/assets/images/welcome-3d-hero.jpg');
const APP_ICON_3D = require('@/assets/images/icon.png');
const CHEST_3D = require('@/assets/images/chest-3d.jpg');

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
  const { theme, isDark } = useAppTheme();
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
    <GlassSurface variant="surface" radius={Radius.xl} style={styles.card}>
      <View style={styles.sectionTitleRow}>
        <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>
          {item.title}
        </Text>
        {/* 3D Sculpted Number Medallion */}
        <View
          style={[
            styles.indexPedestal,
            { backgroundColor: isDark ? '#05221B' : '#062C23' },
          ]}>
          <View
            style={[
              styles.indexCap,
              {
                backgroundColor: theme.primary,
                borderColor: '#F2D583',
              },
            ]}>
            <View pointerEvents="none" style={styles.miniGloss} />
            <Text style={styles.indexBadgeText}>{index + 1}</Text>
          </View>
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
              {/* 3D Diorama Header Banner */}
              <View style={styles.introBannerWrap}>
                <Image
                  source={WELCOME_DIORAMA}
                  style={styles.introBannerImg}
                  contentFit="cover"
                  alt=""
                  accessible={false}
                />
                <View style={[StyleSheet.absoluteFill, styles.introBannerOverlay]} />
                <View style={styles.introBadgeCorner}>
                  <MaterialCommunityIcons
                    name={iconName}
                    size={18}
                    color="#F2D583"
                  />
                </View>
              </View>

              {/* Floating 3D App Icon Pedestal */}
              <View style={styles.introIconPedestal}>
                <View style={styles.introIconFrame}>
                  <Image
                    source={APP_ICON_3D}
                    style={styles.introIconImg}
                    contentFit="cover"
                    alt="شعار تطبيق زاد"
                    accessibilityLabel="شعار تطبيق زاد"
                  />
                </View>
              </View>

              <View style={styles.introTextBody}>
                <Text style={[styles.introTitle, { color: theme.textPrimary }]}>
                  {title}
                </Text>
                <Text
                  style={[styles.introSub, { color: theme.textSecondary }]}>
                  {subtitle}
                </Text>
              </View>
            </GlassSurface>
          }
          ListFooterComponent={
            <View style={styles.footerBlock}>
              <GlassSurface
                variant="surface"
                radius={Radius.xl}
                style={[
                  styles.sadaqahCard,
                  {
                    borderColor: theme.gold,
                    borderBottomColor: isDark ? '#5C4212' : '#B9923F',
                  },
                ]}>
                <View style={styles.chestMedallion}>
                  <Image
                    source={CHEST_3D}
                    style={styles.chestImg}
                    contentFit="cover"
                    alt="صندوق الصدقة الجارية ثلاثي الأبعاد"
                    accessibilityLabel="صندوق الصدقة الجارية ثلاثي الأبعاد"
                  />
                </View>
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
                <View
                  style={[
                    styles.openSourceBanner,
                    {
                      backgroundColor: isDark
                        ? 'rgba(11, 33, 27, 0.92)'
                        : 'rgba(255, 252, 245, 0.94)',
                      borderColor: theme.border,
                    },
                  ]}>
                  <Text
                    style={[
                      styles.openSourceText,
                      { color: theme.textSecondary },
                    ]}>
                    مشروع مفتوح المصدر، مجاني بالكامل وبدون إعلانات
                  </Text>
                </View>

                <Pressable
                  accessibilityRole="link"
                  accessibilityLabel="موقع الشركة المطورة olovix.com"
                  onPress={openDeveloperSite}
                  style={[
                    styles.devPill3D,
                    {
                      backgroundColor: theme.primary,
                      borderColor: '#F2D583',
                      borderBottomColor: '#05221B',
                    },
                  ]}>
                  <Ionicons name="globe-outline" size={15} color="#F2D583" />
                  <Text style={styles.devLinkText}>تطوير: olovix.com</Text>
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
    alignItems: 'center',
    marginBottom: Spacing.xs,
  },
  introBannerWrap: {
    width: '100%',
    height: 120,
    position: 'relative',
    overflow: 'hidden',
  },
  introBannerImg: {
    width: '100%',
    height: '100%',
  },
  introBannerOverlay: {
    backgroundColor: 'rgba(8, 52, 42, 0.22)',
  },
  introBadgeCorner: {
    position: 'absolute',
    top: 10,
    left: 10,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(8, 52, 42, 0.85)',
    borderWidth: 1.5,
    borderColor: '#F2D583',
    alignItems: 'center',
    justifyContent: 'center',
  },
  introIconPedestal: {
    width: 68,
    height: 72,
    borderRadius: 19,
    backgroundColor: '#7A581B',
    paddingBottom: 4,
    marginTop: -36,
    alignItems: 'center',
  },
  introIconFrame: {
    width: 68,
    height: 68,
    borderRadius: 18,
    borderWidth: 2.5,
    borderColor: '#F2D583',
    overflow: 'hidden',
    backgroundColor: '#0B4639',
  },
  introIconImg: {
    width: '100%',
    height: '100%',
  },
  introTextBody: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.xl,
    alignItems: 'center',
    gap: 4,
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
  indexPedestal: {
    width: 32,
    height: 35,
    borderRadius: 16,
    paddingBottom: 3,
    alignItems: 'center',
  },
  indexCap: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1.8,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  miniGloss: {
    position: 'absolute',
    top: 2,
    width: 18,
    height: 6,
    borderRadius: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
  },
  indexBadgeText: {
    fontFamily: AppFonts.bold,
    fontSize: 13,
    color: '#FFFFFF',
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
    padding: Spacing.xl,
    alignItems: 'center',
    gap: 8,
  },
  chestMedallion: {
    width: 58,
    height: 58,
    borderRadius: 29,
    borderWidth: 2.5,
    borderColor: '#F2D583',
    overflow: 'hidden',
  },
  chestImg: {
    width: '100%',
    height: '100%',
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
    gap: Spacing.sm,
    paddingVertical: Spacing.xs,
  },
  openSourceBanner: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: 8,
    borderRadius: Radius.pill,
    borderWidth: 1,
  },
  openSourceText: {
    fontFamily: AppFonts.semiBold,
    fontSize: 12,
    textAlign: 'center',
  },
  devPill3D: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: Spacing.xl,
    paddingVertical: 9,
    borderRadius: Radius.pill,
    borderWidth: 1.4,
    borderBottomWidth: 3.5,
  },
  devLinkText: {
    fontFamily: AppFonts.bold,
    fontSize: 13,
    color: '#FFFFFF',
  },
});
