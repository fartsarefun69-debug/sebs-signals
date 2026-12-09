import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Switch,
  RefreshControl,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '@/hooks/useColors';
import { Feather } from '@expo/vector-icons';
import {
  useGetStrategies,
  useToggleStrategy,
  getGetStrategiesQueryKey,
} from '@workspace/api-client-react';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';

export default function StrategiesScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const router = useRouter();
  const [refreshing, setRefreshing] = useState(false);

  const { data: strategies, isLoading } = useGetStrategies();
  const toggleMutation = useToggleStrategy();

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await queryClient.invalidateQueries({ queryKey: getGetStrategiesQueryKey() });
    setRefreshing(false);
  }, [queryClient]);

  const handleToggle = (id: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    toggleMutation.mutate(
      { id },
      { onSuccess: () => queryClient.invalidateQueries({ queryKey: getGetStrategiesQueryKey() }) },
    );
  };

  const conditionLabel: Record<string, string> = {
    price_above: 'Price ↑',
    price_below: 'Price ↓',
    stop_loss: 'Stop Loss',
    take_profit: 'Take Profit',
    rsi_oversold: 'RSI Oversold',
    rsi_overbought: 'RSI Overbought',
    ma_crossover_bullish: 'MA Bull',
    ma_crossover_bearish: 'MA Bear',
  };

  const s = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    header: {
      paddingTop: Platform.OS === 'web' ? 67 : insets.top + 12,
      paddingHorizontal: 20,
      paddingBottom: 12,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    title: { fontSize: 22, fontFamily: 'Inter_700Bold', color: colors.foreground },
    addBtn: {
      width: 36,
      height: 36,
      backgroundColor: colors.primary,
      borderRadius: colors.radius,
      alignItems: 'center',
      justifyContent: 'center',
    },

    listContent: {
      paddingHorizontal: 16,
      paddingBottom: Platform.OS === 'web' ? 34 : insets.bottom + 16,
    },
    card: {
      backgroundColor: colors.card,
      borderRadius: colors.radius,
      padding: 14,
      marginBottom: 10,
      borderWidth: 1,
      borderColor: colors.border,
    },
    cardTop: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
    cardName: { flex: 1, fontSize: 16, fontFamily: 'Inter_700Bold', color: colors.foreground },
    symbolBadge: {
      backgroundColor: colors.muted,
      borderRadius: 3,
      paddingHorizontal: 8,
      paddingVertical: 3,
      marginRight: 10,
    },
    symbolText: { fontSize: 12, fontFamily: 'Inter_600SemiBold', color: colors.foreground },
    conditionRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 8 },
    conditionChip: {
      backgroundColor: `${colors.primary}22`,
      borderRadius: 3,
      paddingHorizontal: 8,
      paddingVertical: 4,
    },
    conditionText: { fontSize: 11, fontFamily: 'Inter_600SemiBold', color: colors.primary },
    cardBottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    tradeMeta: { fontSize: 12, fontFamily: 'Inter_400Regular', color: colors.mutedForeground },

    emptyContainer: { alignItems: 'center', paddingTop: 80, gap: 10 },
    emptyText: { fontSize: 15, fontFamily: 'Inter_400Regular', color: colors.mutedForeground },
    emptyHint: { fontSize: 13, fontFamily: 'Inter_400Regular', color: colors.mutedForeground, textAlign: 'center', paddingHorizontal: 40 },
    createBtn: {
      marginTop: 16,
      backgroundColor: colors.primary,
      borderRadius: colors.radius,
      paddingHorizontal: 20,
      paddingVertical: 12,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    createBtnText: { fontSize: 14, fontFamily: 'Inter_600SemiBold', color: '#FFF' },
  });

  return (
    <View style={s.container}>
      <View style={s.header}>
        <Text style={s.title}>Strategies</Text>
        <TouchableOpacity
          style={s.addBtn}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            router.push('/strategy/new' as any);
          }}
        >
          <Feather name="plus" size={20} color="#FFF" />
        </TouchableOpacity>
      </View>

      <FlatList
        data={strategies}
        keyExtractor={(item) => `${item.id}`}
        contentContainerStyle={s.listContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
        ListEmptyComponent={
          isLoading ? null : (
            <View style={s.emptyContainer}>
              <Feather name="sliders" size={40} color={colors.mutedForeground} />
              <Text style={s.emptyText}>No strategies yet</Text>
              <Text style={s.emptyHint}>Create an automated rule to trade when conditions are met</Text>
              <TouchableOpacity style={s.createBtn} onPress={() => router.push('/strategy/new' as any)}>
                <Feather name="plus" size={16} color="#FFF" />
                <Text style={s.createBtnText}>New Strategy</Text>
              </TouchableOpacity>
            </View>
          )
        }
        renderItem={({ item }) => (
          <View style={s.card}>
            <View style={s.cardTop}>
              <Text style={s.cardName}>{item.name}</Text>
              <View style={s.symbolBadge}>
                <Text style={s.symbolText}>{item.symbol}</Text>
              </View>
              <Switch
                value={item.status === 'active'}
                onValueChange={() => handleToggle(item.id)}
                trackColor={{ false: colors.muted, true: `${colors.primary}66` }}
                thumbColor={item.status === 'active' ? colors.primary : colors.mutedForeground}
                ios_backgroundColor={colors.muted}
              />
            </View>

            <View style={s.conditionRow}>
              {item.conditions.map((cond, i) => (
                <View key={i} style={s.conditionChip}>
                  <Text style={s.conditionText}>
                    {conditionLabel[cond.type] ?? cond.type}
                    {cond.value != null ? ` $${cond.value}` : ''}
                  </Text>
                </View>
              ))}
            </View>

            <View style={s.cardBottom}>
              <Text style={s.tradeMeta}>
                {item.action.side.toUpperCase()} {item.action.quantity}{item.action.quantityType === 'percentage_of_cash' ? '%' : ' units'} · {item.action.orderType}
              </Text>
              <Text style={s.tradeMeta}>
                {item.tradesExecuted} trade{item.tradesExecuted !== 1 ? 's' : ''}
              </Text>
            </View>
          </View>
        )}
      />
    </View>
  );
}
