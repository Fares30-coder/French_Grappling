import {
  type TechniqueListItem,
  type TechniqueListQuery,
  techniqueMatchesQuery,
} from '@tatamap/shared';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, Text, TextInput, View } from 'react-native';
import { type Catalog, refreshCatalog, useCatalog } from '../data/catalog';
import type { TabProps } from '../navigation';
import { colors, display } from '../theme';
import { Button } from '../ui/Button';
import { plural } from '../ui/plural';
import { Filters } from './Filters';
import { TechniqueCard } from './TechniqueCard';

function Message({ text, action, onPress }: { text: string; action: string; onPress: () => void }) {
  return (
    <View style={styles.message}>
      <Text style={styles.messageText}>{text}</Text>
      <Button label={action} onPress={onPress} />
    </View>
  );
}

function offlineLabel({ techniques, savedCount, status }: Catalog): string {
  const total = techniques?.length ?? 0;
  if (status === 'stale') {
    return `Pas de connexion : ${plural(savedCount, 'technique')} sur ${total} disponibles hors ligne`;
  }
  return savedCount >= total
    ? 'Tout est disponible hors ligne'
    : `Enregistrement pour le hors ligne : ${savedCount} sur ${total}`;
}

export function LibraryScreen({ navigation, route }: TabProps<'Library'>) {
  const catalog = useCatalog();
  const { techniques, positions, status } = catalog;
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState<TechniqueListQuery>({});
  // Coming from a position or a category: that filter only, like the site's links.
  useEffect(() => {
    if (!route.params) return;
    setFilters(route.params);
    setSearch('');
  }, [route.params]);

  const results = useMemo(() => {
    const query = { ...filters, q: search.trim() };
    return (techniques ?? []).filter((t) => techniqueMatchesQuery(t, query));
  }, [techniques, filters, search]);
  const open = useCallback(
    ({ slug, name }: TechniqueListItem) => navigation.navigate('Technique', { slug, name }),
    [navigation],
  );

  if (!techniques) {
    return status === 'error' ? (
      <View style={styles.center}>
        <Message
          text="La bibliothèque n'a pas pu être chargée. Vérifie ta connexion : une fois chargée, elle reste disponible sans réseau."
          action="Réessayer"
          onPress={() => void refreshCatalog()}
        />
      </View>
    ) : (
      <View style={styles.center}>
        <ActivityIndicator color={colors.ink} />
      </View>
    );
  }

  return (
    <FlatList
      data={results}
      keyExtractor={(t) => t.slug}
      renderItem={({ item }) => <TechniqueCard technique={item} onOpen={open} />}
      contentContainerStyle={styles.list}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      ListHeaderComponent={
        <View style={styles.header}>
          <TextInput
            accessibilityLabel="Rechercher une technique"
            value={search}
            onChangeText={setSearch}
            placeholder="Rechercher une technique, un tag…"
            placeholderTextColor={colors.inkFaint}
            autoCorrect={false}
            returnKeyType="search"
            clearButtonMode="while-editing"
            style={styles.search}
          />
          <Filters
            techniques={techniques}
            positions={positions}
            query={filters}
            onChange={(patch) => setFilters((f) => ({ ...f, ...patch }))}
          />
          <View>
            <Text style={styles.count}>{plural(results.length, 'technique')}</Text>
            <Text style={styles.offline}>{offlineLabel(catalog)}</Text>
          </View>
        </View>
      }
      ListEmptyComponent={
        <Message
          text="Aucune technique ne correspond à ta recherche."
          action="Effacer les filtres"
          onPress={() => {
            setSearch('');
            setFilters({});
          }}
        />
      }
    />
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', padding: 16 },
  list: { padding: 16, paddingBottom: 32, gap: 8 },
  header: { gap: 16, paddingBottom: 10 },
  search: {
    minHeight: 52,
    paddingHorizontal: 16,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: colors.lineStrong,
    backgroundColor: colors.surface,
    color: colors.ink,
    fontSize: 16,
  },
  count: { color: colors.ink, ...display(28) },
  offline: { color: colors.inkMuted, fontSize: 13, marginTop: 2 },
  message: { gap: 16, alignItems: 'flex-start' },
  messageText: { color: colors.inkMuted, fontSize: 16, lineHeight: 23 },
});
