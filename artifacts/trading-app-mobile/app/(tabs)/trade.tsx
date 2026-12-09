import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  FlatList,
  RefreshControl,
  Platform,
  ScrollView,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '@/hooks/useColors';
import { Feather } from '@expo/vector-icons';
import {
  useGetTrades,
  useExecuteTrade,
  getGetTradesQueryKey,
} from '@workspace/api-client-react';
import { useQueryClient } from '@tanstack/react-query';
import * as Haptics from 'expo-haptics';
import { formatGbp, formatPercent, pnlColor } from '@/utils/currency';

type Side = 'buy' | 'sell';
type OrderType = 'market' | 'limit';

export default function TradeScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();

  const [symbol, setSymbol] = useState('');
  const [side, setSide] = useState<Side>('buy');
  const [orderType, setOrderType] = useState<OrderType>('market');
  const [qty, setQty] = useState('');
  const [limitPrice, setLimitPrice] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const executeTrade = useExecuteTrade();
  const { data: trades } = useGetTrades({ limit: 50 });

  const onRefresh = async () => {
    setRefreshing(true);
    await queryClient.invalidateQueries({ queryKey: getGetTradesQueryKey() });
    setRefreshing(false);
  };

  const handleSubmit = () => {
    if (!symbol.trim() || !qty) return;
    setSuccessMsg('');
    setErrorMsg('');
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    executeTrade.mutate(
      {
        data: {
          symbol: symbol.toUpperCase(),
          side,
          orderType,
          qty: parseFloat(qty),
          assetType: 'stock',
          ...(orderType === 'limit' && limitPrice ? { limitPrice: parseFloat(limitPrice) } : {}),
        },
      },
      {
        onSuccess: () => {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          setSuccessMsg(`${side.toUpperCase()} order placed for ${symbol.toUpperCase()}`);
          setSymbol('');
          setQty('');
          setLimitPrice('');
          queryClient.invalidateQueries({ queryKey: getGetTradesQueryKey() });
        },
        onError: (err: any) => {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
          setErrorMsg(err?.message ?? 'Trade failed');
        },
      },
    );
  };

  const s = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    header: {
      paddingTop: Platform.OS === 'web' ? 67 : insets.top + 12,
      paddingHorizontal: 20,
      paddingBottom: 16,
    },
    title: { fontSize: 22, fontFamily: 'Inter_700Bold', color: colors.foreground },

    form: {
      marginHorizontal: 16,
      marginBottom: 16,
      backgroundColor: colors.card,
      borderRadius: colors.radius,
      padding: 16,
      borderWidth: 1,
      borderColor: colors.border,
    },
    row: { flexDirection: 'row', gap: 10, marginBottom: 12 },
    label: { fontSize: 11, fontFamily: 'Inter_600SemiBold', color: colors.mutedForeground, letterSpacing: 1, textTransform: 'uppercase', marginBottom: 6 },
    input: {
      backgroundColor: colors.input,
      borderRadius: colors.radius,
      paddingHorizontal: 14,
      paddingVertical: 12,
      fontSize: 15,
      fontFamily: 'Inter_500Medium',
      color: colors.foreground,
      marginBottom: 12,
    },

    toggleGroup: { flexDirection: 'row', gap: 8, marginBottom: 12 },
    toggleBtn: {
      flex: 1,
      paddingVertical: 12,
      borderRadius: colors.radius,
      alignItems: 'center',
      backgroundColor: colors.muted,
    },
    toggleBtnActive: { flex: 1, paddingVertical: 12, borderRadius: colors.radius, alignItems: 'center' },
    toggleBtnText: { fontSize: 14, fontFamily: 'Inter_700Bold' },

    orderTypePill: {
      flexDirection: 'row',
      backgroundColor: colors.muted,
      borderRadius: colors.radius,
      padding: 3,
      marginBottom: 12,
    },
    orderTypeOpt: { flex: 1, paddingVertical: 8, borderRadius: colors.radius - 2, alignItems: 'center' },
    orderTypeText: { fontSize: 13, fontFamily: 'Inter_600SemiBold', color: colors.mutedForeground },
    orderTypeActiveText: { fontSize: 13, fontFamily: 'Inter_600SemiBold', color: colors.foreground },

    submitBtn: {
      borderRadius: colors.radius,
      paddingVertical: 14,
      alignItems: 'center',
    },
    submitBtnText: { fontSize: 16, fontFamily: 'Inter_700Bold', color: '#FFF' },

    feedback: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: colors.radius, marginHorizontal: 16, marginBottom: 10 },
    feedbackText: { fontSize: 13, fontFamily: 'Inter_500Medium' },

    sectionLabel: {
      fontSize: 11,
      fontFamily: 'Inter_600SemiBold',
      color: colors.mutedForeground,
      letterSpacing: 1,
      textTransform: 'uppercase',
      paddingHorizontal: 16,
      paddingVertical: 10,
    },
    tradeRow: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: 12,
      paddingHorizontal: 16,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    tradeSide: { fontSize: 11, fontFamily: 'Inter_700Bold', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 3, marginRight: 10 },
    tradeSymbol: { fontSize: 15, fontFamily: 'Inter_700Bold', color: colors.foreground },
    tradeMeta: { fontSize: 12, fontFamily: 'Inter_400Regular', color: colors.mutedForeground, marginTop: 1 },
    tradeRight: { flex: 1, alignItems: 'flex-end' },
    tradePrice: { fontSize: 13, fontFamily: 'Inter_500Medium', color: colors.foreground },
    tradeQty: { fontSize: 12, fontFamily: 'Inter_400Regular', color: colors.mutedForeground, marginTop: 1 },
    statusBadge: { fontSize: 10, fontFamily: 'Inter_600SemiBold', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 3, marginTop: 3, alignSelf: 'flex-end' },

    emptyContainer: { alignItems: 'center', paddingTop: 40, gap: 8 },
    emptyText: { fontSize: 14, fontFamily: 'Inter_400Regular', color: colors.mutedForeground },
  });

  const canSubmit = symbol.trim().length > 0 && qty.trim().length > 0 && !executeTrade.isPending;
  const buyColor = colors.success;
  const sellColor = colors.primary;

  return (
    <View style={s.container}>
      <View style={s.header}>
        <Text style={s.title}>Trade</Text>
      </View>

      <FlatList
        data={trades}
        keyExtractor={(item) => `${item.id}`}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
        contentContainerStyle={{ paddingBottom: Platform.OS === 'web' ? 34 : insets.bottom + 16 }}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <>
            {/* Execute form */}
            <View style={s.form}>
              {/* Symbol */}
              <Text style={s.label}>Symbol</Text>
              <TextInput
                style={s.input}
                placeholder="AAPL, BTC/USD…"
                placeholderTextColor={colors.mutedForeground}
                value={symbol}
                onChangeText={(t) => setSymbol(t.toUpperCase())}
                autoCapitalize="characters"
              />

              {/* Buy / Sell */}
              <Text style={s.label}>Direction</Text>
              <View style={s.toggleGroup}>
                {(['buy', 'sell'] as Side[]).map((s2) => (
                  <TouchableOpacity
                    key={s2}
                    style={[
                      s2 === side ? s.toggleBtnActive : s.toggleBtn,
                      s2 === side && { backgroundColor: s2 === 'buy' ? buyColor : sellColor },
                    ]}
                    onPress={() => { setSide(s2); Haptics.selectionAsync(); }}
                  >
                    <Text style={[s.toggleBtnText, { color: s2 === side ? '#FFF' : colors.mutedForeground }]}>
                      {s2 === 'buy' ? 'BUY' : 'SELL'}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Order type */}
              <Text style={s.label}>Order Type</Text>
              <View style={s.orderTypePill}>
                {(['market', 'limit'] as OrderType[]).map((ot) => (
                  <TouchableOpacity
                    key={ot}
                    style={[s.orderTypeOpt, orderType === ot && { backgroundColor: colors.card }]}
                    onPress={() => { setOrderType(ot); Haptics.selectionAsync(); }}
                  >
                    <Text style={orderType === ot ? s.orderTypeActiveText : s.orderTypeText}>
                      {ot.charAt(0).toUpperCase() + ot.slice(1)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Quantity */}
              <Text style={s.label}>Quantity</Text>
              <TextInput
                style={s.input}
                placeholder="0.00"
                placeholderTextColor={colors.mutedForeground}
                value={qty}
                onChangeText={setQty}
                keyboardType="decimal-pad"
              />

              {/* Limit price */}
              {orderType === 'limit' && (
                <>
                  <Text style={s.label}>Limit Price (USD)</Text>
                  <TextInput
                    style={s.input}
                    placeholder="0.00"
                    placeholderTextColor={colors.mutedForeground}
                    value={limitPrice}
                    onChangeText={setLimitPrice}
                    keyboardType="decimal-pad"
                  />
                </>
              )}

              {/* Submit */}
              <TouchableOpacity
                style={[s.submitBtn, { backgroundColor: side === 'buy' ? buyColor : sellColor, opacity: canSubmit ? 1 : 0.5 }]}
                onPress={handleSubmit}
                disabled={!canSubmit}
              >
                <Text style={s.submitBtnText}>
                  {executeTrade.isPending ? 'Executing…' : `${side.toUpperCase()} ${symbol || '—'}`}
                </Text>
              </TouchableOpacity>
            </View>

            {/* Feedback */}
            {successMsg !== '' && (
              <View style={[s.feedback, { backgroundColor: `${colors.success}22` }]}>
                <Text style={[s.feedbackText, { color: colors.success }]}>{successMsg}</Text>
              </View>
            )}
            {errorMsg !== '' && (
              <View style={[s.feedback, { backgroundColor: `${colors.primary}22` }]}>
                <Text style={[s.feedbackText, { color: colors.primary }]}>{errorMsg}</Text>
              </View>
            )}

            <Text style={s.sectionLabel}>History</Text>
          </>
        }
        ListEmptyComponent={
          <View style={s.emptyContainer}>
            <Feather name="clock" size={36} color={colors.mutedForeground} />
            <Text style={s.emptyText}>No trades yet</Text>
          </View>
        }
        renderItem={({ item }) => {
          const statusColor =
            item.status === 'filled' ? colors.success : item.status === 'failed' ? colors.primary : colors.mutedForeground;
          return (
            <View style={s.tradeRow}>
              <Text
                style={[
                  s.tradeSide,
                  {
                    backgroundColor: item.side === 'buy' ? `${colors.success}22` : `${colors.primary}22`,
                    color: item.side === 'buy' ? colors.success : colors.primary,
                  },
                ]}
              >
                {item.side.toUpperCase()}
              </Text>
              <View style={{ flex: 1 }}>
                <Text style={s.tradeSymbol}>{item.symbol}</Text>
                <Text style={s.tradeMeta}>
                  {new Date(item.executedAt).toLocaleString('en-GB', {
                    day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit',
                  })}
                </Text>
              </View>
              <View style={s.tradeRight}>
                <Text style={s.tradePrice}>{item.price ? formatGbp(item.price) : 'MKT'}</Text>
                <Text style={s.tradeQty}>×{parseFloat(item.qty).toFixed(6).replace(/\.?0+$/, '')}</Text>
                <Text style={[s.statusBadge, { backgroundColor: `${statusColor}22`, color: statusColor }]}>
                  {item.status}
                </Text>
              </View>
            </View>
          );
        }}
      />
    </View>
  );
}
