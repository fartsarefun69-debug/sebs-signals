import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '@/hooks/useColors';
import { Feather } from '@expo/vector-icons';
import {
  useGetPortfolioSummary,
  useGetAccount,
  useGetTrades,
} from '@workspace/api-client-react';
import { useQueryClient } from '@tanstack/react-query';
import { useClerk } from '@clerk/expo';
import { formatGbp, formatPercent, pnlColor } from '@/utils/currency';
import { useMe } from '@/hooks/useMe';

export default function DashboardScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const { signOut } = useClerk();
  const { isDeveloper } = useMe();
  const [refreshing, setRefreshing] = useState(false);

  const { data: summary, isLoading: loadingSummary } = useGetPortfolioSummary();
  const { data: account } = useGetAccount();
  const { data: trades } = useGetTrades({ limit: 8 });

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await queryClient.invalidateQueries();
    setRefreshing(false);
  }, [queryClient]);

  const s = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    header: {
      paddingTop: Platform.OS === 'web' ? 67 : insets.top + 12,
      paddingHorizontal: 20,
      paddingBottom: 12,
      backgroundColor: colors.background,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    logo: { fontSize: 18, fontFamily: 'Inter_700Bold', color: colors.foreground, letterSpacing: 2 },
    logoAccent: { color: colors.primary },
    liveDot: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      backgroundColor: colors.muted,
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: 100,
    },
    liveDotCircle: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.success },
    liveText: { fontSize: 11, fontFamily: 'Inter_600SemiBold', color: colors.mutedForeground },
    scroll: { flex: 1 },
    content: { paddingHorizontal: 16, paddingBottom: Platform.OS === 'web' ? 34 : insets.bottom + 16 },

    heroCard: {
      backgroundColor: colors.card,
      borderRadius: colors.radius,
      padding: 20,
      marginBottom: 12,
      borderWidth: 1,
      borderColor: colors.border,
    },
    heroLabel: { fontSize: 12, fontFamily: 'Inter_500Medium', color: colors.mutedForeground, marginBottom: 4 },
    heroValue: { fontSize: 36, fontFamily: 'Inter_700Bold', color: colors.foreground, letterSpacing: -1 },
    heroPnl: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6 },
    heroPnlText: { fontSize: 14, fontFamily: 'Inter_600SemiBold' },

    statsRow: { flexDirection: 'row', gap: 10, marginBottom: 20 },
    statCard: {
      flex: 1,
      backgroundColor: colors.card,
      borderRadius: colors.radius,
      padding: 14,
      alignItems: 'center',
      borderWidth: 1,
      borderColor: colors.border,
    },
    statValue: { fontSize: 22, fontFamily: 'Inter_700Bold', color: colors.foreground },
    statLabel: { fontSize: 11, fontFamily: 'Inter_400Regular', color: colors.mutedForeground, marginTop: 2, textAlign: 'center' },

    sectionTitle: { fontSize: 13, fontFamily: 'Inter_600SemiBold', color: colors.mutedForeground, marginBottom: 10, letterSpacing: 1, textTransform: 'uppercase' },

    tradeRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingVertical: 12,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    tradeSymbol: { fontSize: 15, fontFamily: 'Inter_700Bold', color: colors.foreground },
    tradeMeta: { fontSize: 12, fontFamily: 'Inter_400Regular', color: colors.mutedForeground, marginTop: 1 },
    tradeRight: { alignItems: 'flex-end' },
    tradeSide: { fontSize: 12, fontFamily: 'Inter_600SemiBold', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 3 },
    tradePrice: { fontSize: 13, fontFamily: 'Inter_500Medium', color: colors.foreground, marginTop: 3 },

    emptyText: { fontSize: 14, fontFamily: 'Inter_400Regular', color: colors.mutedForeground, textAlign: 'center', paddingVertical: 24 },
    skeleton: { backgroundColor: colors.muted, borderRadius: colors.radius },
  });

  const dayPnl = parseFloat(summary?.dayPnl ?? '0');
  const dayPct = parseFloat(summary?.dayPnlPercent ?? '0');

  return (
    <View style={s.container}>
      {/* Header */}
      <View style={s.header}>
        <Text style={s.logo}>
          SEBS<Text style={s.logoAccent}>·</Text>SIGNALS
        </Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <View style={s.liveDot}>
            <View
              style={[
                s.liveDotCircle,
                { backgroundColor: isDeveloper ? colors.primary : colors.success },
              ]}
            />
            <Text style={s.liveText}>{isDeveloper ? 'DEV' : 'VIEW ONLY'}</Text>
          </View>
          <TouchableOpacity
            onPress={() => signOut()}
            style={{
              padding: 6,
              borderRadius: colors.radius,
              backgroundColor: colors.muted,
            }}
            accessibilityLabel="Sign out"
          >
            <Feather name="log-out" size={14} color={colors.mutedForeground} />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        style={s.scroll}
        contentContainerStyle={s.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
        showsVerticalScrollIndicator={false}
      >
        {/* Portfolio value hero card */}
        <View style={s.heroCard}>
          <Text style={s.heroLabel}>PORTFOLIO VALUE</Text>
          {loadingSummary ? (
            <View style={[s.skeleton, { height: 44, width: 180, marginTop: 4 }]} />
          ) : (
            <Text style={s.heroValue}>
              {formatGbp(summary?.totalValue ?? '0')}
            </Text>
          )}
          <View style={s.heroPnl}>
            <Feather
              name={dayPnl >= 0 ? 'trending-up' : 'trending-down'}
              size={16}
              color={pnlColor(dayPnl, colors)}
            />
            <Text style={[s.heroPnlText, { color: pnlColor(dayPnl, colors) }]}>
              {formatGbp(dayPnl)} ({formatPercent(dayPct)}) today
            </Text>
          </View>
        </View>

        {/* Stats row */}
        <View style={s.statsRow}>
          <View style={s.statCard}>
            <Text style={s.statValue}>{summary?.openPositions ?? 0}</Text>
            <Text style={s.statLabel}>Positions</Text>
          </View>
          <View style={s.statCard}>
            <Text style={s.statValue}>{summary?.activeStrategies ?? 0}</Text>
            <Text style={s.statLabel}>Strategies</Text>
          </View>
          <View style={s.statCard}>
            <Text style={s.statValue}>{summary?.totalTrades ?? 0}</Text>
            <Text style={s.statLabel}>Trades</Text>
          </View>
        </View>

        {/* Buying power */}
        <View style={[s.heroCard, { marginBottom: 20, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }]}>
          <View>
            <Text style={s.heroLabel}>BUYING POWER</Text>
            <Text style={{ fontSize: 22, fontFamily: 'Inter_700Bold', color: colors.foreground, marginTop: 2 }}>
              {formatGbp(account?.buyingPower ?? '0')}
            </Text>
          </View>
          <Feather name="arrow-up-right" size={28} color={colors.primary} />
        </View>

        {/* Recent trades */}
        <Text style={s.sectionTitle}>Recent Activity</Text>
        {!trades || trades.length === 0 ? (
          <Text style={s.emptyText}>No trades yet</Text>
        ) : (
          trades.map((trade) => (
            <View key={trade.id} style={s.tradeRow}>
              <View>
                <Text style={s.tradeSymbol}>{trade.symbol}</Text>
                <Text style={s.tradeMeta}>
                  {new Date(trade.executedAt).toLocaleString('en-GB', {
                    day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit',
                  })}
                </Text>
              </View>
              <View style={s.tradeRight}>
                <Text
                  style={[
                    s.tradeSide,
                    {
                      backgroundColor: trade.side === 'buy' ? `${colors.success}22` : `${colors.primary}22`,
                      color: trade.side === 'buy' ? colors.success : colors.primary,
                    },
                  ]}
                >
                  {trade.side.toUpperCase()}
                </Text>
                <Text style={s.tradePrice}>
                  {trade.price ? formatGbp(trade.price) : 'MKT'} × {parseFloat(trade.qty).toFixed(4)}
                </Text>
              </View>
            </View>
          ))
        )}
      </ScrollView>
    </View>
  );
}
