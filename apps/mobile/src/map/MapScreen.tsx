import {
  CATEGORY_LABELS_FR,
  type Graph,
  LEVEL_BELTS,
  POSITION_ROLE_LABELS_FR,
  type TechniqueSummary,
} from '@tatamap/shared';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  type ScrollViewInstance,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import {
  type GraphLayout,
  type LaidNode,
  layoutGraph,
} from '../../../web/src/features/map/graph-layout';
import { refreshCatalog, useCatalog } from '../data/catalog';
import type { TabProps } from '../navigation';
import { colors } from '../theme';
import { Button } from '../ui/Button';
import { plural } from '../ui/plural';

const EDGE = '#4e7c70';
const pct = (value: number, total: number): `${number}%` => `${(value / total) * 100}%`;

function GraphView({
  layout,
  selected,
  onSelect,
}: {
  layout: GraphLayout;
  selected: string | undefined;
  onSelect: (slug: string) => void;
}) {
  const { width, height, nodeSize, nodes, edges } = layout;
  const at = new Map(nodes.map((n) => [n.slug, n]));
  return (
    <View style={{ aspectRatio: width / height }}>
      <Svg viewBox={`0 0 ${width} ${height}`} style={StyleSheet.absoluteFill}>
        {edges.map(({ from, to, path }) => {
          const active = from === selected || to === selected;
          const color = active ? colors.accentBright : EDGE;
          const a = at.get(from);
          const b = at.get(to);
          if (!a || !b) return null;
          // The curves of the vertical layout arrive straight up or down on the node's edge.
          const dir = Math.sign(b.y - a.y) || 1;
          const tipY = b.y - dir * (nodeSize / 2 + 3);
          const opacity = selected && !active ? 0.35 : 1;
          return [
            <Path
              key={`${from}>${to}`}
              d={path}
              fill="none"
              stroke={color}
              strokeWidth={active ? 4 : 2.5}
              strokeOpacity={opacity}
            />,
            <Path
              key={`${from}>${to}-tip`}
              d={`M${b.x} ${tipY}l-7 ${-13 * dir}h14z`}
              fill={color}
              fillOpacity={opacity}
            />,
          ];
        })}
      </Svg>
      {nodes.map((node) => (
        <NodeButton
          key={node.slug}
          node={node}
          selected={node.slug === selected}
          dim={selected !== undefined && node.slug !== selected}
          onPress={() => onSelect(node.slug)}
          left={pct(node.x - nodeSize / 2, width)}
          top={pct(node.y - nodeSize / 2, height)}
          size={pct(nodeSize, width)}
        />
      ))}
    </View>
  );
}

function NodeButton({
  node,
  selected,
  dim,
  onPress,
  left,
  top,
  size,
}: {
  node: LaidNode;
  selected: boolean;
  dim: boolean;
  onPress: () => void;
  left: `${number}%`;
  top: `${number}%`;
  size: `${number}%`;
}) {
  const filled = node.role === 'top';
  const role = POSITION_ROLE_LABELS_FR[node.role].toLowerCase();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={`${node.name}, ${role}, ${plural(node.techniqueCount, 'technique')}`}
      onPress={onPress}
      style={[
        styles.node,
        { left, top, width: size },
        filled && { backgroundColor: colors.accent },
        node.role === 'neutral' && { borderStyle: 'dashed' },
        selected && { borderColor: colors.ink },
        dim && { opacity: 0.7 },
      ]}
    >
      <Text
        style={[styles.nodeName, filled && { color: colors.onAccent }]}
        adjustsFontSizeToFit
        numberOfLines={2}
      >
        {node.name}
      </Text>
      {node.submissions.length > 0 && (
        <Text style={[styles.nodeSubs, filled && { color: colors.onAccent }]}>
          {node.submissions.length} soum.
        </Text>
      )}
    </Pressable>
  );
}

function Links({
  title,
  edges,
  otherName,
  onOpen,
}: {
  title: string;
  edges: Graph['edges'];
  /** "→ Montée", "depuis Demi-garde", or nothing for a submission. */
  otherName: (edge: Graph['edges'][number]) => string;
  onOpen: (technique: TechniqueSummary) => void;
}) {
  if (edges.length === 0) return null;
  return (
    <View>
      <Text accessibilityRole="header" style={styles.linksTitle}>
        {title}
      </Text>
      {edges.map((edge) => {
        const { slug, name, category, level } = edge.technique;
        const color = category === 'submission' ? colors.opponentSoft : colors.accentSoft;
        return (
          <Pressable
            key={slug}
            accessibilityRole="button"
            onPress={() => onOpen(edge.technique)}
            style={({ pressed }) => [styles.link, pressed && { opacity: 0.6 }]}
          >
            <Text style={styles.linkName}>{name}</Text>
            <Text style={{ color, fontSize: 13 }}>
              {CATEGORY_LABELS_FR[category]}
              {otherName(edge)}, {LEVEL_BELTS[level].label.toLowerCase()}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function MapScreen({ navigation, route }: TabProps<'Map'>) {
  const { graph, status } = useCatalog();
  const layout = useMemo(() => (graph ? layoutGraph(graph, 'vertical') : null), [graph]);
  const [selectedSlug, setSelectedSlug] = useState<string | undefined>();
  const scroll = useRef<ScrollViewInstance>(null);
  const panelY = useRef(0);
  useEffect(() => {
    if (route.params) setSelectedSlug(route.params.position);
  }, [route.params]);

  if (!graph || !layout) {
    return (
      <View style={styles.center}>
        {status === 'loading' ? (
          <ActivityIndicator color={colors.ink} />
        ) : (
          <>
            <Text style={styles.text}>La carte n'a pas pu être chargée.</Text>
            <Button label="Réessayer" onPress={() => void refreshCatalog()} />
          </>
        )}
      </View>
    );
  }

  const selected = graph.nodes.find((n) => n.slug === selectedSlug);
  const nameOf = (slug: string) => graph.nodes.find((n) => n.slug === slug)?.name ?? slug;
  const select = (slug: string) => {
    if (slug === selectedSlug) return setSelectedSlug(undefined);
    setSelectedSlug(slug);
    // The panel is under the graph: bring it into view.
    requestAnimationFrame(() => scroll.current?.scrollTo({ y: panelY.current, animated: true }));
  };
  const open = ({ slug, name }: TechniqueSummary) =>
    navigation.navigate('Technique', { slug, name });
  const fromHere = graph.edges.filter((e) => e.from === selected?.slug);
  const toHere = graph.edges.filter((e) => e.to === selected?.slug);

  return (
    <ScrollView ref={scroll} contentContainerStyle={styles.page}>
      <Text style={styles.text}>
        Chaque position est un lieu, chaque technique un chemin. Choisis une position pour voir où
        elle mène.
      </Text>
      <View style={styles.graph}>
        <Text style={styles.muted}>Dessous</Text>
        <GraphView layout={layout} selected={selected?.slug} onSelect={select} />
        <Text style={styles.muted}>Dessus</Text>
        <View style={styles.legend}>
          <View style={styles.legendItem}>
            <View style={styles.dot} />
            <Text style={styles.muted}>Tu es dessous</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.dot, { backgroundColor: colors.accent }]} />
            <Text style={styles.muted}>Tu es dessus</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={styles.dash} />
            <Text style={styles.muted}>Renversement ou prise du dos</Text>
          </View>
          <View style={styles.legendItem}>
            <Text style={{ color: colors.opponentSoft, fontSize: 13 }}>soum.</Text>
            <Text style={styles.muted}>Soumissions depuis la position</Text>
          </View>
        </View>
      </View>

      <View
        style={styles.panel}
        onLayout={(e) => {
          panelY.current = e.nativeEvent.layout.y;
        }}
      >
        {selected ? (
          <>
            <View style={{ gap: 4 }}>
              <Text accessibilityRole="header" style={styles.title}>
                {selected.name}
              </Text>
              <Text style={styles.muted}>{POSITION_ROLE_LABELS_FR[selected.role]}</Text>
            </View>
            {selected.description !== '' && <Text style={styles.text}>{selected.description}</Text>}
            <Links
              title={`${plural(fromHere.length, 'technique')} depuis cette position`}
              edges={fromHere}
              otherName={(e) => (e.to ? ` → ${nameOf(e.to)}` : '')}
              onOpen={open}
            />
            <Links
              title="Pour y arriver"
              edges={toHere}
              otherName={(e) => ` depuis ${nameOf(e.from)}`}
              onOpen={open}
            />
            {selected.techniqueCount > 0 && (
              <Button
                label="Voir dans la bibliothèque"
                onPress={() => navigation.navigate('Library', { position: selected.slug })}
              />
            )}
          </>
        ) : (
          <>
            <Text accessibilityRole="header" style={styles.title}>
              Choisis une position
            </Text>
            <Text style={styles.text}>
              Touche une position sur la carte pour voir les techniques qui en partent et celles qui
              y mènent.
            </Text>
          </>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', padding: 16, gap: 16 },
  page: { padding: 16, paddingBottom: 32, gap: 24 },
  text: { color: colors.inkMuted, fontSize: 16, lineHeight: 24 },
  muted: { color: colors.inkMuted, fontSize: 13 },
  graph: { gap: 12, padding: 12, borderRadius: 6, backgroundColor: colors.surfaceSunken },
  node: {
    position: 'absolute',
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 4,
    borderRadius: 999,
    borderWidth: 3,
    borderColor: colors.accent,
    backgroundColor: colors.surfaceSunken,
  },
  nodeName: { color: colors.ink, fontSize: 12, fontWeight: '700', textAlign: 'center' },
  nodeSubs: { color: colors.opponentSoft, fontSize: 10 },
  legend: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 20, rowGap: 8 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 14, height: 14, borderRadius: 7, borderWidth: 2, borderColor: colors.accent },
  dash: { width: 20, height: 2, backgroundColor: EDGE },
  panel: { gap: 18, borderTopWidth: 2, borderColor: colors.ink, paddingTop: 18 },
  title: { color: colors.ink, fontSize: 26, fontWeight: '800' },
  linksTitle: { color: colors.ink, fontSize: 15, fontWeight: '700', marginBottom: 8 },
  link: { gap: 3, paddingVertical: 12, borderTopWidth: 1, borderColor: colors.line },
  linkName: { color: colors.ink, fontSize: 16, fontWeight: '700' },
});
