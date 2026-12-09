import { Layout } from "@/components/layout";
import { useState } from "react";
import { useLocation } from "wouter";
import { useCreateStrategy } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { StrategyConditionType, StrategyActionSide, StrategyActionOrderType, StrategyActionQuantityType, StrategyAssetType, StrategyDirection } from "@workspace/api-client-react";
import { useToast } from "@/components/ui/use-toast";
import { Check, ChevronRight, X } from "lucide-react";

type Step = 1 | 2 | 3 | 4;

export default function NewStrategy() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const createStrategy = useCreateStrategy();
  
  const [step, setStep] = useState<Step>(1);
  
  // Form State
  const [name, setName] = useState("");
  const [symbol, setSymbol] = useState("");
  const [assetType, setAssetType] = useState<StrategyAssetType>("stock");
  const [direction, setDirection] = useState<StrategyDirection>("long");
  
  // Conditions
  const [conditions, setConditions] = useState<{type: StrategyConditionType, value?: number, period?: number}[]>([]);
  const [newConditionType, setNewConditionType] = useState<StrategyConditionType>("price_below");
  const [newConditionValue, setNewConditionValue] = useState("");
  
  // Actions
  const [actionSide, setActionSide] = useState<StrategyActionSide>("buy");
  const [actionOrderType, setActionOrderType] = useState<StrategyActionOrderType>("market");
  const [actionQtyType, setActionQtyType] = useState<StrategyActionQuantityType>("fixed");
  const [actionQty, setActionQty] = useState("");
  const [actionLimitPrice, setActionLimitPrice] = useState("");

  const handleAddCondition = () => {
    if (!newConditionType) return;
    setConditions([
      ...conditions, 
      { 
        type: newConditionType, 
        value: newConditionValue ? parseFloat(newConditionValue) : undefined 
      }
    ]);
    setNewConditionValue("");
  };

  const handleRemoveCondition = (index: number) => {
    setConditions(conditions.filter((_, i) => i !== index));
  };

  const handleSave = () => {
    if (!name || !symbol || conditions.length === 0 || !actionQty) {
      toast({ title: "Validation Error", description: "Please fill all required fields", variant: "destructive" });
      return;
    }

    createStrategy.mutate({
      data: {
        name,
        symbol: symbol.toUpperCase(),
        assetType,
        direction,
        conditions,
        action: {
          side: actionSide,
          orderType: actionOrderType,
          quantityType: actionQtyType,
          quantity: parseFloat(actionQty),
          limitPrice: actionOrderType === 'limit' && actionLimitPrice ? parseFloat(actionLimitPrice) : undefined
        }
      }
    }, {
      onSuccess: () => {
        toast({ title: "Success", description: "Strategy created and activated." });
        setLocation("/strategies");
      },
      onError: (err: any) => {
        toast({ title: "Error", description: err.message || "Failed to create strategy", variant: "destructive" });
      }
    });
  };

  return (
    <Layout>
      <div className="space-y-6 max-w-3xl mx-auto">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">New Strategy</h1>
          <p className="text-muted-foreground mt-1">Configure automated trading rules</p>
        </div>

        <div className="flex items-center justify-between mb-8 relative">
          <div className="absolute left-0 top-1/2 w-full h-0.5 bg-border -z-10 -translate-y-1/2"></div>
          {[1, 2, 3, 4].map((s) => (
            <div 
              key={s} 
              className={`flex items-center justify-center w-8 h-8 rounded-full border-2 text-xs font-bold bg-background transition-colors
                ${step === s ? 'border-primary text-primary' : 
                  step > s ? 'border-success text-success bg-success/10' : 
                  'border-muted text-muted-foreground'}`}
            >
              {step > s ? <Check className="h-4 w-4" /> : s}
            </div>
          ))}
        </div>

        <Card className="border-primary/20">
          <CardHeader>
            <CardTitle>
              {step === 1 && "Basic Information"}
              {step === 2 && "Trigger Conditions"}
              {step === 3 && "Trade Action"}
              {step === 4 && "Review & Activate"}
            </CardTitle>
            <CardDescription>
              {step === 1 && "Select the asset and strategy direction."}
              {step === 2 && "When should this strategy execute?"}
              {step === 3 && "What should happen when conditions are met?"}
              {step === 4 && "Verify your strategy before saving."}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            
            {/* STEP 1: Basic Info */}
            {step === 1 && (
              <div className="space-y-4 animate-in fade-in slide-in-from-right-4 duration-300">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Strategy Name</label>
                  <Input 
                    placeholder="e.g. BTC Dip Buyer" 
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    autoFocus
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Symbol</label>
                    <Input 
                      placeholder="AAPL, BTC, etc." 
                      value={symbol}
                      onChange={(e) => setSymbol(e.target.value.toUpperCase())}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Asset Type</label>
                    <Select value={assetType} onValueChange={(v: StrategyAssetType) => setAssetType(v)}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="stock">Stock</SelectItem>
                        <SelectItem value="crypto">Crypto</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Direction</label>
                  <Select value={direction} onValueChange={(v: StrategyDirection) => setDirection(v)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="long">Long (Buy low, sell high)</SelectItem>
                      <SelectItem value="short">Short (Sell high, buy low)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            )}

            {/* STEP 2: Conditions */}
            {step === 2 && (
              <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
                <div className="bg-muted/30 p-4 rounded-md border border-border">
                  <h4 className="text-sm font-medium mb-3">Active Conditions (AND)</h4>
                  {conditions.length === 0 ? (
                    <p className="text-sm text-muted-foreground italic">No conditions added yet. The strategy needs at least one trigger.</p>
                  ) : (
                    <div className="space-y-2">
                      {conditions.map((cond, idx) => (
                        <div key={idx} className="flex items-center justify-between bg-background border border-border p-2 rounded text-sm font-mono">
                          <span>{cond.type.replace(/_/g, ' ').toUpperCase()} {cond.value ? `(${cond.value})` : ''}</span>
                          <Button variant="ghost" size="icon" className="h-6 w-6 text-muted-foreground hover:text-destructive" onClick={() => handleRemoveCondition(idx)}>
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="space-y-4">
                  <h4 className="text-sm font-medium">Add New Condition</h4>
                  <div className="flex gap-2">
                    <Select value={newConditionType} onValueChange={(v: StrategyConditionType) => setNewConditionType(v)}>
                      <SelectTrigger className="flex-1"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="price_above">Price goes above</SelectItem>
                        <SelectItem value="price_below">Price goes below</SelectItem>
                        <SelectItem value="stop_loss">Stop Loss %</SelectItem>
                        <SelectItem value="take_profit">Take Profit %</SelectItem>
                        <SelectItem value="rsi_oversold">RSI Oversold ({"<"}30)</SelectItem>
                        <SelectItem value="rsi_overbought">RSI Overbought ({">"}70)</SelectItem>
                        <SelectItem value="ma_crossover_bullish">MA Cross (Bullish)</SelectItem>
                        <SelectItem value="ma_crossover_bearish">MA Cross (Bearish)</SelectItem>
                      </SelectContent>
                    </Select>
                    
                    {['price_above', 'price_below', 'stop_loss', 'take_profit'].includes(newConditionType) && (
                      <Input 
                        placeholder="Value" 
                        type="number"
                        className="w-32"
                        value={newConditionValue}
                        onChange={(e) => setNewConditionValue(e.target.value)}
                      />
                    )}
                    
                    <Button type="button" onClick={handleAddCondition} variant="secondary">Add</Button>
                  </div>
                </div>
              </div>
            )}

            {/* STEP 3: Actions */}
            {step === 3 && (
              <div className="space-y-4 animate-in fade-in slide-in-from-right-4 duration-300">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Action Side</label>
                    <Select value={actionSide} onValueChange={(v: StrategyActionSide) => setActionSide(v)}>
                      <SelectTrigger className={actionSide === 'buy' ? 'text-success' : 'text-destructive'}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="buy" className="text-success">BUY</SelectItem>
                        <SelectItem value="sell" className="text-destructive">SELL</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Order Type</label>
                    <Select value={actionOrderType} onValueChange={(v: StrategyActionOrderType) => setActionOrderType(v)}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="market">Market Order</SelectItem>
                        <SelectItem value="limit">Limit Order</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Sizing Method</label>
                    <Select value={actionQtyType} onValueChange={(v: StrategyActionQuantityType) => setActionQtyType(v)}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="fixed">Fixed Quantity</SelectItem>
                        <SelectItem value="percentage_of_cash">% of Available Cash</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">
                      {actionQtyType === 'fixed' ? 'Quantity' : 'Percentage (%)'}
                    </label>
                    <Input 
                      type="number" 
                      placeholder="0.00" 
                      value={actionQty}
                      onChange={(e) => setActionQty(e.target.value)}
                    />
                  </div>
                </div>

                {actionOrderType === 'limit' && (
                  <div className="space-y-2 animate-in slide-in-from-top-2">
                    <label className="text-sm font-medium">Limit Price</label>
                    <Input 
                      type="number" 
                      placeholder="Leave blank for dynamic limit based on trigger" 
                      value={actionLimitPrice}
                      onChange={(e) => setActionLimitPrice(e.target.value)}
                    />
                  </div>
                )}
              </div>
            )}

            {/* STEP 4: Review */}
            {step === 4 && (
              <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
                <div className="rounded-md border border-border overflow-hidden">
                  <div className="bg-muted p-4 border-b border-border flex justify-between items-center">
                    <div>
                      <h3 className="font-bold text-lg">{name}</h3>
                      <p className="text-sm text-muted-foreground font-mono">{symbol} • {assetType.toUpperCase()} • {direction.toUpperCase()}</p>
                    </div>
                  </div>
                  
                  <div className="p-4 bg-background">
                    <h4 className="text-xs font-bold text-muted-foreground mb-2 tracking-wider">WHEN:</h4>
                    <div className="space-y-1 mb-4">
                      {conditions.map((cond, idx) => (
                        <div key={idx} className="font-mono text-sm border-l-2 border-primary pl-2 ml-1">
                          {cond.type.replace(/_/g, ' ').toUpperCase()} {cond.value ? `(${cond.value})` : ''}
                        </div>
                      ))}
                    </div>

                    <h4 className="text-xs font-bold text-muted-foreground mb-2 tracking-wider">THEN:</h4>
                    <div className="font-mono text-sm border-l-2 border-primary pl-2 ml-1 flex items-center gap-2">
                      <span className={actionSide === 'buy' ? 'text-success font-bold' : 'text-destructive font-bold'}>
                        {actionSide.toUpperCase()}
                      </span>
                      <span>{actionQty} {actionQtyType === 'fixed' ? 'units' : '%'}</span>
                      <span>@ {actionOrderType.toUpperCase()}</span>
                      {actionLimitPrice && <span>Limit: {actionLimitPrice}</span>}
                    </div>
                  </div>
                </div>
              </div>
            )}
            
            <div className="flex justify-between pt-4 border-t border-border mt-6">
              <Button 
                variant="outline" 
                onClick={() => setStep(Math.max(1, step - 1) as Step)}
                disabled={step === 1}
              >
                Back
              </Button>
              
              {step < 4 ? (
                <Button 
                  onClick={() => setStep(step + 1 as Step)}
                  disabled={
                    (step === 1 && (!name || !symbol)) ||
                    (step === 2 && conditions.length === 0) ||
                    (step === 3 && !actionQty)
                  }
                >
                  Next <ChevronRight className="ml-2 h-4 w-4" />
                </Button>
              ) : (
                <Button 
                  onClick={handleSave} 
                  disabled={createStrategy.isPending}
                  className="bg-success text-success-foreground hover:bg-success/90"
                >
                  {createStrategy.isPending ? "Activating..." : "Create & Activate Strategy"}
                </Button>
              )}
            </div>
            
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
