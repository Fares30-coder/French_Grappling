import { useIsFocused } from '@react-navigation/native';
import type { TechniqueDetail } from '@tatamap/shared';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { byStartPosition } from '../../../web/src/features/library/by-position';
import { loadTechnique, useCatalog } from '../data/catalog';
import { openLink, SITE_URL, writeToUs } from '../links';
import type { TabProps } from '../navigation';
import { WebViewer } from '../prototypes/WebViewer';
import { colors } from '../theme';
import { Button } from '../ui/Button';
import { FightersLegend } from '../ui/FightersLegend';
import { plural } from '../ui/plural';
import { RouteLine } from '../ui/RouteLine';
import { useReducedMotion } from '../ui/use-reduced-motion';

/** Technique playing in the demo. */
const DEMO_TECHNIQUE_SLUG = 'ciseau-garde-fermee';

const ignore = () => {};

/** A technique looping in 3D. Touches go through it: a drag scrolls the page, a tap opens it. */
function Demo({ onOpen }: { onOpen: (slug: string, name: string) => void }) {
  const focused = useIsFocused();
  const reducedMotion = useReducedMotion();
  // Asked again when the catalog gets further: at the first launch, the network may come late.
  const { status } = useCatalog();
  const [technique, setTechnique] = useState<TechniqueDetail | null>(null);
  // biome-ignore lint/correctness/useExhaustiveDependencies: `status` is the retry trigger
  useEffect(() => {
    if (!technique) loadTechnique(DEMO_TECHNIQUE_SLUG).then(setTechnique, ignore);
  }, [technique, status]);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={technique ? `Voir ${technique.name}` : 'Démonstration'}
      disabled={!technique}
      onPress={() => technique && onOpen(technique.slug, technique.name)}
      style={{ gap: 12 }}
    >
      <View style={styles.demo}>
        {focused && technique && (
          <WebViewer
            maxDpr={2}
            steps={technique.steps}
            stepIndex={0}
            playing={!reducedMotion}
            speed={1}
            cameraKey={0}
            onStepChange={ignore}
            onFirstFrame={ignore}
            onSample={ignore}
            onError={ignore}
          />
        )}
        <View style={styles.legend}>
          <FightersLegend />
        </View>
      </View>
      {technique && (
        <View style={{ gap: 6 }}>
          <Text style={styles.demoName}>{technique.name}</Text>
          <RouteLine from={technique.startPosition.name} to={technique.endPosition?.name} />
        </View>
      )}
    </Pressable>
  );
}

export function HomeScreen({ navigation }: TabProps<'Home'>) {
  const { techniques } = useCatalog();
  const open = (slug: string, name: string) => navigation.navigate('Technique', { slug, name });
  return (
    <ScrollView contentContainerStyle={styles.page}>
      <View style={{ gap: 16 }}>
        <Text accessibilityRole="header" style={styles.hero}>
          Le jiu-jitsu brésilien en 3D, expliqué en français
        </Text>
        <Text style={styles.lead}>
          {techniques ? plural(techniques.length, 'technique') : 'Des techniques'} décomposées étape
          par étape, à regarder sous tous les angles, et la carte des positions qui les relie.
        </Text>
        <View style={styles.actions}>
          <Button
            label="Ouvrir la bibliothèque"
            primary
            onPress={() => navigation.navigate('Library')}
          />
          <Button label="Voir la carte" onPress={() => navigation.navigate('Map')} />
        </View>
      </View>

      <Demo onOpen={open} />

      {techniques && (
        <View style={styles.start}>
          <Text accessibilityRole="header" style={styles.heading}>
            Par où commencer
          </Text>
          {byStartPosition(techniques).map((group) => (
            <View key={group.slug} style={styles.group}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${group.name}, ${plural(group.techniques.length, 'technique')}`}
                onPress={() => navigation.navigate('Library', { position: group.slug })}
                style={styles.groupHeader}
              >
                <Text style={styles.groupName}>{group.name}</Text>
                <Text style={styles.muted}>{plural(group.techniques.length, 'technique')}</Text>
              </Pressable>
              {group.techniques.map(({ slug, name, endPosition }) => (
                <Pressable
                  key={slug}
                  accessibilityRole="button"
                  onPress={() => open(slug, name)}
                  style={({ pressed }) => [styles.technique, pressed && { opacity: 0.6 }]}
                >
                  <Text style={styles.techniqueName}>{name}</Text>
                  <Text
                    style={{ color: endPosition ? colors.accentBright : colors.opponentBright }}
                  >
                    {endPosition?.name ?? 'soumission'}
                  </Text>
                </Pressable>
              ))}
            </View>
          ))}
        </View>
      )}

      <View style={{ gap: 12 }}>
        <Text accessibilityRole="header" style={styles.groupName}>
          Tu donnes des cours ?
        </Text>
        <Text style={styles.text}>
          Projette une technique sur l'écran du dojo, mets-la en pause sur chaque étape, puis envoie
          le lien à tes élèves pour qu'ils la revoient chez eux.
        </Text>
        <Button label="Écris-nous" onPress={() => writeToUs()} />
      </View>

      <View style={styles.footer}>
        <FooterLink label="À propos" onPress={() => navigation.navigate('About')} />
        <FooterLink
          label="Mentions légales"
          onPress={() => openLink(`${SITE_URL}/mentions-legales`)}
        />
        <FooterLink
          label="Confidentialité"
          onPress={() => openLink(`${SITE_URL}/confidentialite`)}
        />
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
  page: { padding: 16, paddingTop: 24, paddingBottom: 32, gap: 40 },
  hero: { color: colors.ink, fontSize: 38, lineHeight: 41, fontWeight: '900' },
  lead: { color: colors.inkMuted, fontSize: 17, lineHeight: 26 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  demo: {
    aspectRatio: 4 / 3,
    borderRadius: 6,
    overflow: 'hidden',
    backgroundColor: colors.surfaceSunken,
    pointerEvents: 'none',
  },
  legend: { position: 'absolute', top: 10, left: 14 },
  demoName: { color: colors.ink, fontSize: 18, fontWeight: '700' },
  start: { borderTopWidth: 2, borderColor: colors.ink, paddingTop: 18 },
  heading: { color: colors.ink, fontSize: 28, fontWeight: '800', marginBottom: 4 },
  group: { paddingVertical: 14, borderBottomWidth: 1, borderColor: colors.line },
  groupHeader: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  groupName: { color: colors.ink, fontSize: 22, fontWeight: '800' },
  muted: { color: colors.inkMuted, fontSize: 14 },
  technique: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
  },
  techniqueName: { color: colors.ink, fontSize: 16, flexShrink: 1 },
  text: { color: colors.inkMuted, fontSize: 16, lineHeight: 25 },
  footer: { borderTopWidth: 1, borderColor: colors.line, paddingTop: 12 },
  footerLink: { minHeight: 44, justifyContent: 'center' },
});
