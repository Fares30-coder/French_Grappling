import { useIsFocused } from '@react-navigation/native';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { techniqueOfDay } from '../../../web/src/features/home/technique-of-day';
import { byStartPosition } from '../../../web/src/features/library/by-position';
import { keepQuotes } from '../../../web/src/lib/typography';
import { changeAdChoices, unitId } from '../ads/ads';
import { hasAdChoices } from '../ads/unit-id';
import { useCatalog } from '../data/catalog';
import { openLink, SITE_URL, writeToUs } from '../links';
import type { TabProps } from '../navigation';
import { useNoAds } from '../purchases/purchases';
import { colors, display } from '../theme';
import { plural } from '../ui/plural';
import { useReducedMotion } from '../ui/use-reduced-motion';
import { Hero } from './Hero';
import { RemoveAds } from './RemoveAds';
import { TechniqueOfDay } from './TechniqueOfDay';

const MIN_HERO_HEIGHT = 540;

export function HomeScreen({ navigation }: TabProps<'Home'>) {
  const { techniques } = useCatalog();
  const groups = useMemo(() => byStartPosition(techniques ?? []), [techniques]);
  const ofDay = techniques && techniqueOfDay(techniques, new Date());
  const open = (slug: string, name: string) => navigation.navigate('Technique', { slug, name });

  const { status } = useNoAds();
  const focused = useIsFocused();
  const reducedMotion = useReducedMotion();
  // The first screen fills the space between the two bars. Only what is on screen moves.
  const [height, setHeight] = useState(0);
  const heroHeight = Math.max(height, MIN_HERO_HEIGHT);
  const [pastHero, setPastHero] = useState(false);

  return (
    <ScrollView
      onLayout={(e) => setHeight(e.nativeEvent.layout.height)}
      scrollEventThrottle={100}
      onScroll={(e) => setPastHero(e.nativeEvent.contentOffset.y > heroHeight * 0.8)}
    >
      {height > 0 && (
        <Hero
          groups={groups}
          count={techniques?.length}
          height={heroHeight}
          mounted={focused}
          playing={!pastHero && !reducedMotion}
          onOpen={open}
          onLibrary={() => navigation.navigate('Library')}
        />
      )}

      {groups.length > 0 && (
        <View>
          <Text accessibilityRole="header" style={styles.heading}>
            Par où commencer
          </Text>
          {groups.map((group) => (
            <View key={group.slug} style={styles.group}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${group.name}, ${plural(group.techniques.length, 'technique')}`}
                onPress={() => navigation.navigate('Library', { position: group.slug })}
                style={({ pressed }) => pressed && { opacity: 0.6 }}
              >
                <Text style={styles.groupName}>{group.name}</Text>
              </Pressable>
              <View>
                {group.techniques.map(({ slug, name, endPosition }) => (
                  <Pressable
                    key={slug}
                    accessibilityRole="button"
                    onPress={() => open(slug, name)}
                    style={({ pressed }) => [
                      styles.technique,
                      pressed && { backgroundColor: colors.field },
                    ]}
                  >
                    <Text style={styles.techniqueName}>{keepQuotes(name)}</Text>
                    <Text style={styles.techniqueEnd}>{endPosition?.name ?? 'Soumission'}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          ))}
        </View>
      )}

      {ofDay && <TechniqueOfDay technique={ofDay} onOpen={open} />}

      <View style={styles.clubs}>
        <Text accessibilityRole="header" style={styles.clubsTitle}>
          Tu donnes des cours{' '}?
        </Text>
        <Text style={styles.clubsText}>
          Projette une technique sur l'écran du dojo, mets-la en pause sur chaque étape, puis envoie
          le lien à tes élèves pour qu'ils la revoient chez eux.
        </Text>
        <Pressable
          accessibilityRole="button"
          onPress={() => writeToUs()}
          style={({ pressed }) => [styles.clubsButton, pressed && { opacity: 0.8 }]}
        >
          <Text style={styles.clubsButtonText}>Nous écrire</Text>
        </Pressable>
      </View>

      <View style={styles.footer}>
        <RemoveAds />
        <FooterLink label="À propos" onPress={() => navigation.navigate('About')} />
        <FooterLink
          label="Mentions légales"
          onPress={() => openLink(`${SITE_URL}/mentions-legales`)}
        />
        <FooterLink
          label="Confidentialité"
          onPress={() => openLink(`${SITE_URL}/confidentialite`)}
        />
        <FooterLink
          label="Conditions d'utilisation"
          onPress={() => openLink(`${SITE_URL}/conditions`)}
        />
        {hasAdChoices(unitId, status) && (
          <FooterLink label="Choix publicitaires" onPress={() => void changeAdChoices()} />
        )}
        <Text style={styles.muted}>
          © {new Date().getFullYear()} Tatamap, créé par Fares Haouari
        </Text>
      </View>
    </ScrollView>
  );
}

function FooterLink({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="link" onPress={onPress} style={styles.footerLink}>
      <Text style={styles.muted}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  heading: {
    color: colors.ink,
    ...display(56),
    paddingHorizontal: 16,
    paddingTop: 56,
    paddingBottom: 28,
  },
  group: {
    gap: 16,
    paddingHorizontal: 16,
    paddingVertical: 28,
    borderTopWidth: 1,
    borderColor: colors.lineStrong,
  },
  groupName: { color: colors.ink, ...display(60) },
  technique: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 20,
    marginHorizontal: -12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
  },
  techniqueName: { color: colors.ink, fontSize: 18, fontWeight: '700', flexShrink: 1 },
  techniqueEnd: { color: colors.inkMuted, fontSize: 16 },
  clubs: {
    gap: 24,
    marginTop: 6,
    paddingHorizontal: 16,
    paddingVertical: 40,
    backgroundColor: colors.brand,
  },
  clubsTitle: { color: colors.onBrand, ...display(56) },
  clubsText: { color: colors.onBrand, fontSize: 18, lineHeight: 28 },
  clubsButton: {
    minHeight: 48,
    justifyContent: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 24,
    borderRadius: 24,
    backgroundColor: colors.onBrand,
  },
  clubsButtonText: { color: colors.brand, fontSize: 16, fontWeight: '700' },
  footer: { padding: 16, paddingBottom: 32 },
  footerLink: { minHeight: 44, justifyContent: 'center' },
  muted: { color: colors.inkMuted, fontSize: 14 },
});
