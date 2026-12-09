import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Platform,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '@/hooks/useColors';
import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import {
  useCreateStrategy,
  getGetStrategiesQueryKey,
} from '@workspace/api-client-react';
import { useQueryClient } from '@tanstack/react-query';
import * as Haptics from 'expo-haptics';

type AssetType = 'stock' | 'crypto';
type ConditionType = 'price_above' | 'price_below' | 'stop_loss' | 'take_profit';
type Side = 'buy' | 'sell';
type OrderType = 'market' | 'limit';
type QuantityType = 'fixed' | 'percentage_of_cash';

const CONDITION_LABELS: Record<ConditionType, string> = {
  price_above: 'Price Above',
  price_below: 'Price Below',
  stop_loss: 'Stop Loss',
  take_profit: 'Take Profit',
};

function Pill<T extends string>({
  options,
  value,
  onChange,
  labels,
  colors,
}: {
  options: T[];
  value: T;
  onChange: (v: T) => void;
  labels?: Record<string, string>;
  colors: any;
}) {
  return (
    <View style={{ flexDirection: 'row', backgroundColor: colors.muted, borderRadius: colors.radius, padding: 3, marginBottom: 14 }}>
      {options.map((opt) => (
        <TouchableOpacity
          key={opt}
          style={{
            flex: 1,
            paddingVertical: 9,
            borderRadius: colors.radius - 1,
            alignItems: 'center',
            backgroundColor: opt === value ? colors.card : 'transparent',
          }}
          onPress={() => { onChange(opt); Haptics.selectionAsync(); }}
        >
          <Text style={{
            fontSize: 13,
            fontFamily: 'Inter_600SemiBold',
            color: opt === value ? colors.foreground : colors.mutedForeground,
          }}>
            {labels?.[opt] ?? opt.charAt(0).toUpperCase() + opt.slice(1)}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

export default function NewStrategyScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const queryClient = useQueryClient();
  const createStrategy = useCreateStrategy();

  const [name, setName] = useState('');
  const [symbol, setSymbol] = useState('');
  const [assetType, setAssetType] = useState<AssetType>('stock');
  const [conditionType, setConditionType] = useState<ConditionType>('price_above');
  const [conditionValue, setConditionValue] = useState('');
  const [side, setSide] = useState<Side>('buy');
  const [orderType, setOrderType] = useState<OrderType>('market');
  const [quantityType, setQuantityType] = useState<QuantityType>('fixed');
  const [quantity, setQuantity] = useState('');
  const [limitPrice, setLimitPrice] = useState('');
  const [notes, setNotes] = useState('');

  const handleSave = () => {
    if (!name.trim() || !symbol.trim() || !conditionValue || !quantity) {
      Alert.alert('Missing fields', 'Please fill in name, symbol, condition value and quantity.');
      return;
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    createStrategy.mutate(
      {
        data: {
          name: name.trim(),
          symbol: symbol.toUpperCase(),
          assetType,
          direction: side === 'buy' ? 'long' : 'short',
          conditions: [
            {
              type: conditionType,
              value: parseFloat(conditionValue),
            },
          ],
          action: {
            side,
            orderType,
            quantityType,
            quantity: parseFloat(quantity),
            ...(orderType === 'limit' && limitPrice ? { limitPrice: parseFloat(limitPrice) } : {}),
          },
          ...(notes.trim() ? { notes: notes.trim() } : {}),
        },
      },
      {
        onSuccess: () => {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          queryClient.invalidateQueries({ queryKey: getGetStrategiesQueryKey() });
          router.back();
        },
        onError: (err: any) => {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
          Alert.alert('Error', err?.message ?? 'Failed to create strategy');
        },
      },
    );
  };

  const s = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    scroll: { flex: 1 },
    content: {
      paddingHorizontal: 20,
      paddingTop: 16,
      paddingBottom: Platform.OS === 'web' ? 34 : insets.bottom + 24,
    },
    section: { marginBottom: 24 },
    sectionTitle: {
      fontSize: 11,
      fontFamily: 'Inter_700Bold',
      color: colors.primary,
      letterSpacing: 1.5,
      textTransform: 'uppercase',
      marginBottom: 12,
    },
    label: { fontSize: 12, fontFamily: 'Inter_500Medium', color: colors.mutedForeground, marginBottom: 6 },
    input: {
      backgroundColor: colors.input,
      borderRadius: colors.radius,
      paddingHorizontal: 14,
      paddingVertical: 12,
      fontSize: 15,
      fontFamily: 'Inter_500Medium',
      color: colors.foreground,
      marginBottom: 14,
    },
    saveBtn: {
      backgroundColor: colors.primary,
      borderRadius: colors.radius,
      paddingVertical: 16,
      alignItems: 'center',
      marginTop: 8,
    },
    saveBtnText: { fontSize: 16, fontFamily: 'Inter_700Bold', color: '#FFF' },
    saveBtnDisabled: { opacity: 0.5 },
  });

  const canSave = name.trim() && symbol.trim() && conditionValue && quantity && !createStrategy.isPending;

  return (
    <View style={s.container}>
      <ScrollView style={s.scroll} contentContainerStyle={s.content} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        {/* Strategy basics */}
        <View style={s.section}>
          <Text style={s.sectionTitle}>Strategy</Text>
          <Text style={s.label}>Name</Text>
          <TextInput
            style={s.input}
            placeholder="e.g. BTC Buy Dip"
            placeholderTextColor={colors.mutedForeground}
            value={name}
            onChangeText={setName}
          />
          <Text style={s.label}>Symbol</Text>
          <TextInput
            style={s.input}
            placeholder="AAPL, BTC/USD…"
            placeholderTextColor={colors.mutedForeground}
            value={symbol}
            onChangeText={(t) => setSymbol(t.toUpperCase())}
            autoCapitalize="characters"
          />
          <Text style={s.label}>Asset Type</Text>
          <Pill
            options={['stock', 'crypto'] as AssetType[]}
            value={assetType}
            onChange={setAssetType}
            labels={{ stock: 'Stock', crypto: 'Crypto' }}
            colors={colors}
          />
        </View>

        {/* Condition */}
        <View style={s.section}>
          <Text style={s.sectionTitle}>Trigger Condition</Text>
          <Text style={s.label}>Trigger When</Text>
          <Pill
            options={['price_above', 'price_below', 'stop_loss', 'take_profit'] as ConditionType[]}
            value={conditionType}
            onChange={setConditionType}
            labels={CONDITION_LABELS}
            colors={colors}
          />
          <Text style={s.label}>Price Threshold (USD)</Text>
          <TextInput
            style={s.input}
            placeholder="0.00"
            placeholderTextColor={colors.mutedForeground}
            value={conditionValue}
            onChangeText={setConditionValue}
            keyboardType="decimal-pad"
          />
        </View>

        {/* Action */}
        <View style={s.section}>
          <Text style={s.sectionTitle}>Action</Text>
          <Text style={s.label}>Direction</Text>
          <Pill
            options={['buy', 'sell'] as Side[]}
            value={side}
            onChange={setSide}
            labels={{ buy: 'BUY', sell: 'SELL' }}
            colors={colors}
          />
          <Text style={s.label}>Order Type</Text>
          <Pill
            options={['market', 'limit'] as OrderType[]}
            value={orderType}
            onChange={setOrderType}
            labels={{ market: 'Market', limit: 'Limit' }}
            colors={colors}
          />
          <Text style={s.label}>Quantity Type</Text>
          <Pill
            options={['fixed', 'percentage_of_cash'] as QuantityType[]}
            value={quantityType}
            onChange={setQuantityType}
            labels={{ fixed: 'Fixed', percentage_of_cash: '% of Cash' }}
            colors={colors}
          />
          <Text style={s.label}>{quantityType === 'fixed' ? 'Units' : 'Percentage (%)'}</Text>
          <TextInput
            style={s.input}
            placeholder={quantityType === 'fixed' ? '1.0' : '10'}
            placeholderTextColor={colors.mutedForeground}
            value={quantity}
            onChangeText={setQuantity}
            keyboardType="decimal-pad"
          />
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
        </View>

        {/* Notes */}
        <View style={s.section}>
          <Text style={s.sectionTitle}>Notes (optional)</Text>
          <TextInput
            style={[s.input, { height: 80, textAlignVertical: 'top', paddingTop: 12 }]}
            placeholder="Describe your strategy rationale…"
            placeholderTextColor={colors.mutedForeground}
            value={notes}
            onChangeText={setNotes}
            multiline
          />
        </View>

        <TouchableOpacity
          style={[s.saveBtn, !canSave && s.saveBtnDisabled]}
          onPress={handleSave}
          disabled={!canSave}
        >
          <Text style={s.saveBtnText}>
            {createStrategy.isPending ? 'Creating…' : 'Create Strategy'}
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}
