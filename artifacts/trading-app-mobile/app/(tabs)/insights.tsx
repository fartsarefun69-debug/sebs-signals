import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '@/hooks/useColors';
import { Feather } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@clerk/expo';
import * as Haptics from 'expo-haptics';
import { formatGbp, toGbp } from '@/utils/currency';

type Pick = {
  symbol: string;
  name: string;
  assetType: 'stock' | 'crypto';
  action: string;
  confidence: number;
  riskLevel: 'low' | 'medium' | 'high';
  currentPrice: number;
  targetLow: number;
  targetHigh: number;
  timeHorizon: string;
  reasoning: string;
  keyFactors: string[];
};

type InsightsResponse = {
  picks: Pick[];
  marketSummary: string;
  generatedAt: string;
};

type Category = 'all' | 'stocks' | 'crypto';

const ACTION_COLORS: Record<string, string> = {
  'STRONG BUY': '#16a34a',
  BUY: '#27A655',
  HOLD: '#F59E0B',
  SELL: '#D41E23',
  'STRONG SELL': '#991b1b',
};

const RISK_COLORS: Record<string, string> = {
  low: '#27A655',
  medium: '#F59E0B',
  high: '#D41E23',
};

function PickCard({ item, colors }: { item: Pick; colors: any }) {
  const [expanded, setExpanded] = useState(false);
  const actionColor = ACTION_COLORS[item.action] ?? colors.mutedForeground;
  const riskColor = RISK_COLORS[item.riskLevel] ?? colors.mutedForeground;
  const upside = item.currentPrice > 0
    ? (((item.targetHigh - item.currentPrice) / item.currentPrice) * 100).toFixed(1)
    : '0.0';
  const gbpLow = toGbp(item.targetLow);
  const gbpHigh = toGbp(item.targetHigh);
  const fmt0 = (n: number) =>
    '£' + Math.round(n).toLocaleString('en-GB');

  const s = StyleSheet.create({
    card: {
      backgroundColor: colors.card,
      borderRadius: colors.radius,
      marginBottom: 10,
      borderWidth: 1,
      borderColor: colors.border,
      overflow: 'hidden',
    },
    top: { flexDirection: 'row', alignItems: 'center', padding: 14 },
    actionBadge: {
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: 3,
      marginRight: 10,
    },
    actionText: { fontSize: 11, fontFamily: 'Inter_700Bold', color: '#FFF' },
    middle: { flex: 1 },
    symbol: { fontSize: 16, fontFamily: 'Inter_700Bold', color: colors.foreground },
    name: { fontSize: 12, fontFamily: 'Inter_400Regular', color: colors.mutedForeground, marginTop: 1 },
    right: { alignItems: 'flex-end' },
    price: { fontSize: 16, fontFamily: 'Inter_600SemiBold', color: colors.foreground },
    upside: { fontSize: 12, fontFamily: 'Inter_500Medium', color: '#27A655', marginTop: 2 },

    barRow: { paddingHorizontal: 14, paddingBottom: 10 },
    barLabel: { fontSize: 11, fontFamily: 'Inter_500Medium', color: colors.mutedForeground, marginBottom: 4 },
    barBg: { height: 4, backgroundColor: colors.muted, borderRadius: 2 },
    barFill: { height: 4, borderRadius: 2 },

    meta: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      paddingHorizontal: 14,
      paddingBottom: 12,
    },
    metaText: { fontSize: 12, fontFamily: 'Inter_400Regular', color: colors.mutedForeground },
    metaVal: { fontSize: 12, fontFamily: 'Inter_600SemiBold' },

    expandBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 8,
      borderTopWidth: 1,
      borderTopColor: colors.border,
      gap: 4,
    },
    expandText: { fontSize: 12, fontFamily: 'Inter_500Medium', color: colors.mutedForeground },

    reasoning: { padding: 14, backgroundColor: colors.muted },
    reasoningText: { fontSize: 13, fontFamily: 'Inter_400Regular', color: colors.foreground, lineHeight: 20 },
    factor: { flexDirection: 'row', alignItems: 'flex-start', marginTop: 8, gap: 6 },
    factorDot: { width: 5, height: 5, borderRadius: 2.5, backgroundColor: colors.primary, marginTop: 6 },
    factorText: { flex: 1, fontSize: 12, fontFamily: 'Inter_400Regular', color: colors.mutedForeground, lineHeight: 18 },
  });

  return (
    <View style={s.card}>
      <View style={s.top}>
        <View style={[s.actionBadge, { backgroundColor: actionColor }]}>
          <Text style={s.actionText}>{item.action}</Text>
        </View>
        <View style={s.middle}>
          <Text style={s.symbol}>{item.symbol.replace('/USD', '')}</Text>
          <Text style={s.name} numberOfLines={1}>{item.name}</Text>
        </View>
        <View style={s.right}>
          <Text style={s.price}>{formatGbp(item.currentPrice)}</Text>
          <Text style={s.upside}>+{upside}% target</Text>
        </View>
      </View>

      {/* Confidence bar */}
      <View style={s.barRow}>
        <Text style={s.barLabel}>Confidence: {item.confidence}%</Text>
        <View style={s.barBg}>
          <View style={[s.barFill, { width: `${item.confidence}%` as any, backgroundColor: actionColor }]} />
        </View>
      </View>

      {/* Meta */}
      <View style={s.meta}>
        <Text style={s.metaText}>
          Target: <Text style={s.metaVal}>{fmt0(gbpLow)} – {fmt0(gbpHigh)}</Text>
        </Text>
        <Text style={[s.metaText, { color: riskColor }]}>
          {item.riskLevel.toUpperCase()} RISK
        </Text>
      </View>

      {/* Expand toggle */}
      <TouchableOpacity style={s.expandBtn} onPress={() => setExpanded((e) => !e)}>
        <Feather name={expanded ? 'chevron-up' : 'chevron-down'} size={14} color={colors.mutedForeground} />
        <Text style={s.expandText}>{expanded ? 'Less' : 'Reasoning'}</Text>
      </TouchableOpacity>

      {expanded && (
        <View style={s.reasoning}>
          <Text style={s.reasoningText}>{item.reasoning}</Text>
          {item.keyFactors?.map((f, i) => (
            <View key={i} style={s.factor}>
              <View style={s.factorDot} />
              <Text style={s.factorText}>{f}</Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

export default function InsightsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { getToken } = useAuth();
  const [category, setCategory] = useState<Category>('all');
  const [fetchKey, setFetchKey] = useState(0);

  const { data, isLoading, error, refetch } = useQuery<InsightsResponse>({
    queryKey: ['insights', category, fetchKey],
    queryFn: async () => {
      const token = await getToken();
      const base = process.env.EXPO_PUBLIC_DOMAIN
        ? `https://${process.env.EXPO_PUBLIC_DOMAIN}`
        : '';
      const catParam = category === 'stocks' ? 'stocks' : category === 'crypto' ? 'crypto' : 'all';
      const res = await fetch(`${base}/api/insights?category=${catParam}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) throw new Error('Analysis failed');
      return res.json() as Promise<InsightsResponse>;
    },
    enabled: fetchKey > 0,
    staleTime: 5 * 60 * 1000,
  });

  const s = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    header: {
      paddingTop: Platform.OS === 'web' ? 67 : insets.top + 12,
      paddingHorizontal: 20,
      paddingBottom: 12,
    },
    titleRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 14 },
    title: { fontSize: 22, fontFamily: 'Inter_700Bold', color: colors.foreground },
    aiBadge: {
      backgroundColor: `${colors.primary}22`,
      borderRadius: 3,
      paddingHorizontal: 8,
      paddingVertical: 3,
    },
    aiBadgeText: { fontSize: 11, fontFamily: 'Inter_700Bold', color: colors.primary, letterSpacing: 1 },

    catRow: { flexDirection: 'row', gap: 8 },
    catBtn: {
      paddingHorizontal: 14,
      paddingVertical: 8,
      borderRadius: 100,
      backgroundColor: colors.muted,
    },
    catBtnActive: {
      paddingHorizontal: 14,
      paddingVertical: 8,
      borderRadius: 100,
      backgroundColor: colors.primary,
    },
    catText: { fontSize: 13, fontFamily: 'Inter_600SemiBold', color: colors.mutedForeground },
    catTextActive: { fontSize: 13, fontFamily: 'Inter_600SemiBold', color: '#FFF' },

    listContent: {
      paddingHorizontal: 16,
      paddingBottom: Platform.OS === 'web' ? 34 : insets.bottom + 16,
    },

    runBtn: {
      margin: 16,
      borderRadius: colors.radius,
      paddingVertical: 16,
      backgroundColor: colors.primary,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 10,
    },
    runBtnText: { fontSize: 16, fontFamily: 'Inter_700Bold', color: '#FFF' },

    summaryCard: {
      backgroundColor: colors.card,
      borderRadius: colors.radius,
      padding: 14,
      marginBottom: 12,
      borderWidth: 1,
      borderColor: colors.border,
    },
    summaryText: { fontSize: 13, fontFamily: 'Inter_400Regular', color: colors.foreground, lineHeight: 20 },

    emptyContainer: { alignItems: 'center', paddingTop: 40, gap: 10 },
    emptyText: { fontSize: 15, fontFamily: 'Inter_400Regular', color: colors.mutedForeground, textAlign: 'center', paddingHorizontal: 30 },

    errorText: { fontSize: 14, fontFamily: 'Inter_400Regular', color: colors.primary, textAlign: 'center', padding: 20 },
  });

  const cats: { label: string; value: Category }[] = [
    { label: 'All Assets', value: 'all' },
    { label: 'Stocks', value: 'stocks' },
    { label: 'Crypto', value: 'crypto' },
  ];

  return (
    <View style={s.container}>
      <View style={s.header}>
        <View style={s.titleRow}>
          <Text style={s.title}>AI Insights</Text>
          <View style={s.aiBadge}>
            <Text style={s.aiBadgeText}>GPT</Text>
          </View>
        </View>
        <View style={s.catRow}>
          {cats.map((c) => (
            <TouchableOpacity
              key={c.value}
              style={c.value === category ? s.catBtnActive : s.catBtn}
              onPress={() => setCategory(c.value)}
            >
              <Text style={c.value === category ? s.catTextActive : s.catText}>{c.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <FlatList
        data={data?.picks ?? []}
        keyExtractor={(item) => item.symbol}
        contentContainerStyle={s.listContent}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <>
            {/* Run analysis button */}
            <TouchableOpacity
              style={[s.runBtn, isLoading && { opacity: 0.7 }]}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                setFetchKey((k) => k + 1);
              }}
              disabled={isLoading}
            >
              {isLoading ? (
                <ActivityIndicator color="#FFF" size="small" />
              ) : (
                <Feather name="zap" size={18} color="#FFF" />
              )}
              <Text style={s.runBtnText}>
                {isLoading ? 'Analysing…' : 'Run Analysis'}
              </Text>
            </TouchableOpacity>

            {error && (
              <Text style={s.errorText}>Analysis failed — check your connection and try again</Text>
            )}

            {data?.marketSummary && (
              <View style={s.summaryCard}>
                <Text style={s.summaryText}>{data.marketSummary}</Text>
              </View>
            )}
          </>
        }
        ListEmptyComponent={
          !isLoading && !error && fetchKey === 0 ? (
            <View style={s.emptyContainer}>
              <Feather name="cpu" size={40} color={colors.mutedForeground} />
              <Text style={s.emptyText}>
                Tap Run Analysis to fetch live prices and get AI-powered trade picks in GBP
              </Text>
            </View>
          ) : !isLoading && !error && fetchKey > 0 ? (
            <View style={s.emptyContainer}>
              <Text style={s.emptyText}>No picks returned — try again shortly</Text>
            </View>
          ) : null
        }
        renderItem={({ item }) => <PickCard item={item} colors={colors} />}
      />
    </View>
  );
}
