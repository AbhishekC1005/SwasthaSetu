import React, { useState, useRef, useCallback } from 'react';
import api from '../api';
import { Search, Loader2, ScanLine, X, UtensilsCrossed, Flame, Droplets } from 'lucide-react';
import { toast } from 'sonner';

export default function FoodSearch() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [barcode, setBarcode] = useState('');
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const searchFood = async (searchQuery?: string) => {
    const q = searchQuery || query;
    if (!q.trim()) return;
    setLoading(true);
    try {
      const res = await api.get(`/extras/food/search?query=${encodeURIComponent(q)}`);
      setResults(Array.isArray(res.data) ? res.data : res.data?.foods || []);
    } catch {
      toast.error('Search failed. Try again.');
      setResults([]);
    }
    setLoading(false);
  };

  const searchByBarcode = async (code: string) => {
    if (!code.trim()) return;
    setLoading(true);
    try {
      const res = await api.get(`/extras/food/barcode/${code}`);
      if (res.data) {
        setResults(Array.isArray(res.data) ? res.data : [res.data]);
        toast.success('Product found!');
      } else {
        toast.error('Product not found');
        setResults([]);
      }
    } catch {
      toast.error('Barcode lookup failed');
      setResults([]);
    }
    setLoading(false);
  };

  const startScanner = async () => {
    setScanning(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
    } catch {
      toast.error('Camera access denied. Enter barcode manually.');
      setScanning(false);
    }
  };

  const stopScanner = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }
    setScanning(false);
  }, []);

  const handleManualBarcode = () => {
    if (barcode.trim()) {
      searchByBarcode(barcode.trim());
      stopScanner();
    }
  };

  return (
    <div className="space-y-6 animate-fade-in" data-testid="food-search-page">
      <div>
        <h1 className="font-heading text-2xl font-bold">Food & Nutrition</h1>
        <p className="text-text-secondary text-sm mt-1">Search foods or scan barcodes for nutritional information</p>
      </div>

      {/* Search Bar */}
      <div className="flex gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" />
          <input
            value={query}
            onChange={e => setQuery(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && searchFood()}
            placeholder="Search foods (e.g., chicken breast, apple, rice)..."
            className="w-full h-10 pl-10 pr-4 rounded-lg border border-surface-border text-sm focus:outline-none focus:ring-2 focus:ring-primary-400"
            data-testid="food-search-input"
          />
        </div>
        <button onClick={() => searchFood()} disabled={loading} className="px-4 h-10 bg-primary-600 text-white rounded-lg text-sm font-medium hover:bg-primary-700 disabled:opacity-50 transition-colors" data-testid="food-search-btn">
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Search'}
        </button>
        <button onClick={scanning ? stopScanner : startScanner} className={`px-4 h-10 rounded-lg text-sm font-medium border transition-colors flex items-center gap-2 ${scanning ? 'bg-danger text-white border-danger' : 'border-surface-border text-text-secondary hover:bg-surface-container'}`} data-testid="barcode-scanner-btn">
          {scanning ? <><X className="w-4 h-4" /> Stop</> : <><ScanLine className="w-4 h-4" /> Scan</>}
        </button>
      </div>

      {/* Barcode Scanner */}
      {scanning && (
        <div className="rounded-xl border border-surface-border bg-surface p-5" data-testid="barcode-scanner">
          <div className="relative rounded-lg overflow-hidden bg-black mb-4" style={{ maxHeight: '240px' }}>
            <video ref={videoRef} className="w-full" playsInline muted />
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-48 h-32 border-2 border-primary-400 rounded-lg opacity-60" />
            </div>
          </div>
          <div className="flex gap-2">
            <input
              value={barcode}
              onChange={e => setBarcode(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleManualBarcode()}
              placeholder="Or enter barcode manually..."
              className="flex-1 h-10 px-4 rounded-lg border border-surface-border text-sm focus:outline-none focus:ring-2 focus:ring-primary-400"
              data-testid="barcode-manual-input"
            />
            <button onClick={handleManualBarcode} className="px-4 h-10 bg-primary-600 text-white rounded-lg text-sm font-medium hover:bg-primary-700 transition-colors" data-testid="barcode-submit-btn">
              Lookup
            </button>
          </div>
        </div>
      )}

      {/* Results */}
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {results.map((food: any, i: number) => (
          <div key={i} className="rounded-xl border border-surface-border bg-surface p-5 hover:shadow-md transition-shadow" data-testid={`food-result-${i}`}>
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-lg bg-accent-50 flex items-center justify-center">
                <UtensilsCrossed className="w-5 h-5 text-accent-500" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-heading font-semibold text-sm truncate">{food.food_name || food.name || food.product_name || 'Unknown Food'}</h3>
                {food.brand_name && <p className="text-xs text-text-muted">{food.brand_name}</p>}
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="text-center p-2 rounded-lg bg-surface-dim">
                <Flame className="w-4 h-4 mx-auto text-accent-500 mb-1" />
                <p className="text-sm font-bold">{food.nf_calories || food.calories || 'N/A'}</p>
                <p className="text-[10px] text-text-muted uppercase">kcal</p>
              </div>
              <div className="text-center p-2 rounded-lg bg-surface-dim">
                <p className="text-sm font-bold text-primary-600">{food.nf_protein || food.protein || 'N/A'}g</p>
                <p className="text-[10px] text-text-muted uppercase">Protein</p>
              </div>
              <div className="text-center p-2 rounded-lg bg-surface-dim">
                <p className="text-sm font-bold text-blue-600">{food.nf_total_carbohydrate || food.carbs || 'N/A'}g</p>
                <p className="text-[10px] text-text-muted uppercase">Carbs</p>
              </div>
            </div>
            {(food.nf_total_fat || food.fat) && (
              <div className="mt-3 flex items-center gap-2 text-xs text-text-muted">
                <Droplets className="w-3 h-3" />
                Fat: {food.nf_total_fat || food.fat}g | Fiber: {food.nf_dietary_fiber || food.fiber || 'N/A'}g
              </div>
            )}
            <p className="text-xs text-text-muted mt-2">Serving: {food.serving_qty || '1'} {food.serving_unit || 'serving'}</p>
          </div>
        ))}
      </div>

      {results.length === 0 && !loading && (
        <div className="text-center py-16">
          <UtensilsCrossed className="w-12 h-12 mx-auto text-text-muted mb-3" />
          <p className="text-text-secondary font-medium">Search for foods to see nutritional data</p>
          <p className="text-sm text-text-muted mt-1">Try "apple", "chicken", or scan a barcode</p>
        </div>
      )}
    </div>
  );
}
