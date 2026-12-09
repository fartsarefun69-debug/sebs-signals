import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  RefreshControl,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '@/hooks/useColors';
import { Feather } from '@expo/vector-icons';
import {
  useGetWatchlist,
  useSearchSymbols,
  getSearchSymbolsQueryKey,
  useAddToWatchlist,
  useRemoveFromWatchlist,
  getGetWatchlistQueryKey,
} from '@workspace/api-client-react';
import { useQueryClient } from '@tanstack/react-query';
import * as Haptics from 'expo-haptics';
import { formatGbp, formatPercent, pnlColor } from '@/utils/currency';
import { useMe } from '@/hooks/useMe';

export default function MarketsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const { isDeveloper } = useMe();
  const [query, setQuery] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const { data: watchlist, isLoading } = useGetWatchlist();
  const { data: searchResults, isLoading: searching } = useSearchSymbols(
    { q: query, type: 'all' },
    {
      query: {
        queryKey: getSearchSymbolsQueryKey({ q: query, type: 'all' }),
        enabled: query.length >= 1,
      },
    },
  );

  const addMutation = useAddToWatchlist();
  const removeMutation = useRemoveFromWatchlist();

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await queryClient.invalidateQueries({ queryKey: getGetWatchlistQueryKey() });
    setRefreshing(false);
  }, [queryClient]);

  const handleAdd = (symbol: string, assetType: 'stock' | 'crypto') => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    addMutation.mutate(
      { data: { symbol, assetType } },
      {
        onSuccess: () => {
          setQuery('');
          queryClient.invalidateQueries({ queryKey: getGetWatchlistQueryKey() });
        },
      },
    );
  };

  const handleRemove = (symbol: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    removeMutation.mutate(
      { symbol },
      { onSuccess: () => queryClient.invalidateQueries({ queryKey: getGetWatchlistQueryKey() }) },
    );
  };

  const isInWatchlist = (symbol: string) => watchlist?.some((w) => w.symbol === symbol) ?? false;

  const s = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    header: {
      paddingTop: Platform.OS === 'web' ? 67 : insets.top + 12,
      paddingHorizontal: 20,
      paddingBottom: 12,
    },
    title: { fontSize: 22, fontFamily: 'Inter_700Bold', color: colors.foreground, marginBottom: 12 },
    searchBar: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.input,
      borderRadius: colors.radius,
      paddingHorizontal: 12,
      height: 44,
      gap: 8,
    },
    searchInput: {
      flex: 1,
      fontSize: 15,
      fontFamily: 'Inter_400Regular',
      color: colors.foreground,
    },
    searchResults: {
      backgroundColor: colors.card,
      borderRadius: colors.radius,
      marginHorizontal: 16,
      marginTop: 4,
      borderWidth: 1,
      borderColor: colors.border,
      maxHeight: 260,
      overflow: 'hidden',
    },
    searchRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingHorizontal: 16,
      paddingVertical: 12,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    searchSymbol: { fontSize: 15, fontFamily: 'Inter_700Bold', color: colors.foreground },
    searchName: { fontSize: 12, fontFamily: 'Inter_400Regular', color: colors.mutedForeground, marginTop: 1 },
    addBtn: {
      backgroundColor: colors.primary,
      borderRadius: colors.radius,
      paddingHorizontal: 12,
      paddingVertical: 6,
    },
    addBtnText: { fontSize: 12, fontFamily: 'Inter_600SemiBold', color: '#FFF' },
    addedBtn: { backgroundColor: colors.muted, borderRadius: colors.radius, paddingHorizontal: 12, paddingVertical: 6 },
    addedBtnText: { fontSize: 12, fontFamily: 'Inter_600SemiBold', color: colors.mutedForeground },

    listContent: { paddingHorizontal: 16, paddingBottom: Platform.OS === 'web' ? 34 : insets.bottom + 16 },
    sectionLabel: {
      fontSize: 11,
      fontFamily: 'Inter_600SemiBold',
      color: colors.mutedForeground,
      letterSpacing: 1,
      textTransform: 'uppercase',
      paddingVertical: 12,
    },
    watchRow: {
      backgroundColor: colors.card,
      borderRadius: colors.radius,
      padding: 14,
      marginBottom: 8,
      flexDirection: 'row',
      alignItems: 'center',
      borderWidth: 1,
      borderColor: colors.border,
    },
    watchSymbol: { fontSize: 16, fontFamily: 'Inter_700Bold', color: colors.foreground },
    watchName: { fontSize: 12, fontFamily: 'Inter_400Regular', color: colors.mutedForeground, marginTop: 1, maxWidth: 160 },
    watchRight: { flex: 1, alignItems: 'flex-end' },
    watchPrice: { fontSize: 16, fontFamily: 'Inter_600SemiBold', color: colors.foreground },
    watchChange: { fontSize: 13, fontFamily: 'Inter_500Medium', marginTop: 2 },
    deleteBtn: { padding: 8, marginLeft: 4 },

    emptyContainer: { alignItems: 'center', paddingTop: 60, gap: 10 },
    emptyText: { fontSize: 15, fontFamily: 'Inter_400Regular', color: colors.mutedForeground },
    emptyHint: { fontSize: 13, fontFamily: 'Inter_400Regular', color: colors.mutedForeground, textAlign: 'center', paddingHorizontal: 40 },
  });

  const showSearch = query.length >= 1;

  return (
    <View style={s.container}>
      {/* Header + Search */}
      <View style={s.header}>
        <Text style={s.title}>Markets</Text>
        {isDeveloper && (
          <View style={s.searchBar}>
            <Feather name="search" size={18} color={colors.mutedForeground} />
            <TextInput
              style={s.searchInput}
              placeholder="Search stocks, crypto..."
              placeholderTextColor={colors.mutedForeground}
              value={query}
              onChangeText={setQuery}
              autoCapitalize="characters"
              clearButtonMode="while-editing"
            />
            {searching && <ActivityIndicator size="small" color={colors.primary} />}
          </View>
        )}
      </View>

      {/* Search results */}
      {showSearch && searchResults && searchResults.length > 0 && (
        <View style={s.searchResults}>
          <FlatList
            data={searchResults.slice(0, 6)}
            keyExtractor={(item) => `${item.assetType}-${item.symbol}`}
            scrollEnabled={false}
            renderItem={({ item }) => {
              const added = isInWatchlist(item.symbol);
              return (
                <View style={s.searchRow}>
                  <View>
                    <Text style={s.searchSymbol}>{item.symbol}</Text>
                    <Text style={s.searchName} numberOfLines={1}>{item.name}</Text>
                  </View>
                  <TouchableOpacity
                    style={added ? s.addedBtn : s.addBtn}
                    disabled={added || addMutation.isPending}
                    onPress={() => handleAdd(item.symbol, item.assetType)}
                  >
                    <Text style={added ? s.addedBtnText : s.addBtnText}>
                      {added ? 'Added' : 'Add'}
                    </Text>
                  </TouchableOpacity>
                </View>
              );
            }}
          />
        </View>
      )}

      {/* Watchlist */}
      <FlatList
        data={watchlist}
        keyExtractor={(item) => `${item.id}`}
        contentContainerStyle={s.listContent}
        scrollEnabled={!showSearch}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
        }
        ListHeaderComponent={
          <Text style={s.sectionLabel}>Watchlist</Text>
        }
        ListEmptyComponent={
          isLoading ? null : (
            <View style={s.emptyContainer}>
              <Feather name="bar-chart-2" size={40} color={colors.mutedForeground} />
              <Text style={s.emptyText}>No symbols tracked</Text>
              <Text style={s.emptyHint}>Search above to add stocks or crypto to your watchlist</Text>
            </View>
          )
        }
        renderItem={({ item }) => {
          const chg = parseFloat(item.change ?? '0');
          return (
            <View style={s.watchRow}>
              <View style={{ flex: 1 }}>
                <Text style={s.watchSymbol}>{item.symbol}</Text>
                <Text style={s.watchName} numberOfLines={1}>{item.name}</Text>
              </View>
              <View style={s.watchRight}>
                <Text style={s.watchPrice}>{formatGbp(item.price ?? '0')}</Text>
                <Text style={[s.watchChange, { color: pnlColor(chg, colors) }]}>
                  {formatPercent(item.changePercent ?? '0')}
                </Text>
              </View>
              {isDeveloper && (
                <TouchableOpacity
                  style={s.deleteBtn}
                  onPress={() => handleRemove(item.symbol)}
                  disabled={removeMutation.isPending}
                >
                  <Feather name="trash-2" size={18} color={colors.mutedForeground} />
                </TouchableOpacity>
              )}
            </View>
          );
        }}
      />
    </View>
  );
}
