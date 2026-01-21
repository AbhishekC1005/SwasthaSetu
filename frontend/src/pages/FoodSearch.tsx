
import React, { useState } from 'react';
import api from '../api';
import { Search, Loader2, ScanBarcode, Plus, Check, Utensils, Flame, Info, Camera, X } from 'lucide-react';
import { useZxing } from "react-zxing";
import { BarcodeFormat, DecodeHintType, BrowserMultiFormatReader } from '@zxing/library';

const FoodSearch: React.FC = () => {
    const [barcode, setBarcode] = useState('');
    const [result, setResult] = useState<any>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [logStatus, setLogStatus] = useState('');
    const [isScanning, setIsScanning] = useState(false);

    // React-ZXing Hook implementation
    const { ref } = useZxing({
        onDecodeResult(result) {
            const code = result.getText();
            setBarcode(code);
            setIsScanning(false);
            // Auto search
            handleSearch(new Event('submit') as any, code);
        },
        paused: !isScanning,
        hints: new Map<any, any>([
            [DecodeHintType.POSSIBLE_FORMATS, [
                BarcodeFormat.EAN_13,
                BarcodeFormat.EAN_8,
                BarcodeFormat.UPC_A,
                BarcodeFormat.UPC_E,
                BarcodeFormat.CODE_128,
            ]]
        ]),
        constraints: {
            video: {
                facingMode: 'environment',
                width: { min: 640, ideal: 1280 },
                focusMode: 'continuous'
            } as any
        }
    });

    const handleSearch = async (e: React.FormEvent, barcodeOverride?: string) => {
        if (e && e.preventDefault) e.preventDefault();

        const codeToSearch = barcodeOverride || barcode;
        if (!codeToSearch.trim()) return;

        if (barcodeOverride) setBarcode(barcodeOverride);

        setLoading(true);
        setError('');
        setResult(null);
        setLogStatus('');
        try {
            const res = await api.get(`/food/search?barcode=${codeToSearch}`);
            setResult(res.data);
        } catch (err: any) {
            setError('Product not found. Please check the barcode.');
        } finally {
            setLoading(false);
        }
    };

    const handleAddToLog = async () => {
        if (!result) return;
        try {
            await api.post('/tracking/log', {
                item_type: 'meal',
                name: result.name,
                status: 'completed',
                calories: result.calories || 0
            });
            setLogStatus('success');
            setTimeout(() => setLogStatus(''), 3000);
        } catch (err) {
            setLogStatus('error');
        }
    };

    return (
        <div className="p-6 md:p-8 max-w-5xl mx-auto space-y-10 font-sans text-slate-800 relative">
            {/* Scanner Modal */}
            {isScanning && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
                    <div className="bg-white rounded-2xl w-full max-w-md overflow-hidden relative animate-fade-in-up">
                        <button
                            onClick={() => setIsScanning(false)}
                            className="absolute right-4 top-4 z-10 p-2 bg-white/50 hover:bg-white rounded-full transition-colors"
                        >
                            <X className="w-5 h-5 text-slate-800" />
                        </button>
                        <div className="p-4 bg-[#FCC934] text-slate-900 font-bold text-center">
                            Scan Product Barcode
                        </div>
                        <div className="p-0 bg-black aspect-square relative flex items-center justify-center overflow-hidden">
                            {/* Camera Video Feed */}
                            <video ref={ref} className="w-full h-full object-cover" />

                            {/* Visual Guide Overlay */}
                            <div className="absolute inset-0 border-2 border-[#FCC934]/50 m-12 rounded-lg pointer-events-none animate-pulse"></div>
                            <div className="absolute top-1/2 left-0 right-0 h-0.5 bg-red-500/50"></div>

                            {/* Manual Capture Button */}
                            <div className="absolute bottom-6 left-0 right-0 flex justify-center pb-4 pointer-events-auto">
                                <button
                                    onClick={async () => {
                                        // Manual capture attempt
                                        const video = ref.current;
                                        if (video) {
                                            const canvas = document.createElement('canvas');
                                            canvas.width = video.videoWidth;
                                            canvas.height = video.videoHeight;
                                            const ctx = canvas.getContext('2d');
                                            if (ctx) {
                                                ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
                                                try {
                                                    const reader = new BrowserMultiFormatReader();
                                                    // Configure hints for manual scan too
                                                    const hints = new Map<any, any>([
                                                        [DecodeHintType.POSSIBLE_FORMATS, [
                                                            BarcodeFormat.EAN_13, BarcodeFormat.EAN_8,
                                                            BarcodeFormat.UPC_A, BarcodeFormat.UPC_E,
                                                            BarcodeFormat.CODE_128
                                                        ]]
                                                    ]);
                                                    reader.hints = hints;

                                                    const result = await reader.decodeFromImageUrl(canvas.toDataURL());
                                                    // If we get here, we found it
                                                    setBarcode(result.getText());
                                                    setIsScanning(false);
                                                    handleSearch(new Event('submit') as any, result.getText());
                                                } catch (e) {
                                                    // Silent fail on manual capture - or could show toast
                                                    console.log("Manual scan failed", e);
                                                }
                                            }
                                        }
                                    }}
                                    className="p-4 bg-white/20 backdrop-blur-md border-4 border-white rounded-full hover:scale-105 active:scale-95 transition-all shadow-lg"
                                >
                                    <div className="w-4 h-4 bg-white rounded-full"></div>
                                </button>
                            </div>
                        </div>
                        <div className="p-4 bg-white text-center">
                            <p className="text-slate-500 text-sm">Align barcode and wait or tap button</p>
                        </div>
                    </div>
                </div>
            )}

            {/* Header */}
            <div className="text-center space-y-2">
                <div className="inline-flex items-center justify-center p-3 bg-[#FCC934]/10 rounded-full mb-2">
                    <Utensils className="w-8 h-8 text-[#E6B022]" />
                </div>
                <h1 className="text-4xl font-bold text-slate-900 tracking-tight">Food Search</h1>
                <p className="text-slate-500 font-medium text-lg">Lookup nutritional info or scan a barcode.</p>
            </div>

            {/* Search Section */}
            <div className="max-w-2xl mx-auto">
                <form onSubmit={handleSearch} className="relative group z-10">
                    <div className="absolute inset-y-0 left-0 pl-5 flex items-center pointer-events-none">
                        <Search className="h-6 w-6 text-slate-400 group-focus-within:text-[#E6B022] transition-colors" />
                    </div>
                    <input
                        value={barcode}
                        onChange={e => setBarcode(e.target.value)}
                        placeholder="Type food name or scan barcode..."
                        className="block w-full pl-14 pr-32 py-4 bg-white border border-slate-200 rounded-full text-lg shadow-sm placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-[#FCC934]/50 focus:border-[#FCC934] transition-all hover:shadow-md"
                        autoFocus
                    />

                    <div className="absolute right-2.5 top-2.5 flex items-center gap-2">
                        <button
                            type="button"
                            onClick={() => setIsScanning(true)}
                            className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors"
                            title="Scan with Camera"
                        >
                            <Camera className="w-5 h-5" />
                        </button>
                        <button
                            type="submit"
                            disabled={loading || !barcode}
                            className="bg-[#FCC934] text-slate-900 font-bold py-2 px-6 rounded-full hover:bg-[#FDB813] transition-colors disabled:opacity-0 disabled:scale-95 duration-200"
                        >
                            {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Search'}
                        </button>
                    </div>
                </form>

                {/* Popular Chips */}
                {!result && !error && (
                    <div className="mt-8 text-center animate-fade-in">
                        <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4">Popular Searches</p>
                        <div className="flex flex-wrap justify-center gap-2">
                            {['Oats', 'Almond Milk', 'Whole Wheat Bread', 'Greek Yogurt', 'Banana'].map(tag => (
                                <button
                                    key={tag}
                                    onClick={() => setBarcode(tag)} // In a real app this would trigger a keyword search
                                    className="px-4 py-1.5 bg-slate-50 text-slate-600 rounded-full text-sm font-medium border border-slate-200 hover:border-[#FCC934] hover:bg-[#FCC934]/5 hover:text-[#E6B022] transition-colors cursor-pointer"
                                >
                                    {tag}
                                </button>
                            ))}
                        </div>
                    </div>
                )}
            </div>

            {/* Error State */}
            {error && (
                <div className="max-w-xl mx-auto p-4 bg-red-50 border border-red-100 rounded-xl flex items-center gap-3 text-red-600 animate-slide-up">
                    <Info className="w-5 h-5 flex-shrink-0" />
                    <p className="font-medium">{error}</p>
                </div>
            )}

            {/* Result Card */}
            {result && (
                <div className="max-w-2xl mx-auto animate-slide-up">
                    <div className="bg-white rounded-2xl border border-slate-100 shadow-xl shadow-[#FCC934]/5 overflow-hidden">
                        {/* Header Bar */}
                        <div className="bg-[#FCC934]/10 px-8 py-6 border-b border-[#FCC934]/20 flex items-start justify-between">
                            <div>
                                <h2 className="text-2xl font-bold text-slate-900">{result.name}</h2>
                                <p className="text-[#B0861A] font-medium">{result.brand || 'Unknown Brand'}</p>
                            </div>
                            <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center shadow-sm text-[#E6B022]">
                                {result.image_url ?
                                    <img src={result.image_url} alt="" className="w-8 h-8 object-contain" /> :
                                    <Utensils className="w-6 h-6" />
                                }
                            </div>
                        </div>

                        {/* Nutrition Grid */}
                        <div className="p-6 md:p-8">
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
                                {/* Calories */}
                                <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 flex flex-col items-center justify-center text-center">
                                    <div className="w-8 h-8 bg-[#FCC934]/20 text-[#E6B022] rounded-full flex items-center justify-center mb-2">
                                        <Flame className="w-4 h-4" />
                                    </div>
                                    <span className="text-2xl font-bold text-slate-900 tracking-tight">{result.calories || 0}</span>
                                    <span className="text-xs font-bold text-slate-400 uppercase mt-1">Calories</span>
                                </div>

                                {/* Protein */}
                                <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 flex flex-col items-center justify-center text-center">
                                    <div className="w-8 h-8 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center mb-2">
                                        <span className="text-xs font-black">P</span>
                                    </div>
                                    <span className="text-2xl font-bold text-slate-900 tracking-tight">{result.protein || 0}g</span>
                                    <span className="text-xs font-bold text-slate-400 uppercase mt-1">Protein</span>
                                </div>

                                {/* Carbs */}
                                <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 flex flex-col items-center justify-center text-center">
                                    <div className="w-8 h-8 bg-amber-100 text-amber-600 rounded-full flex items-center justify-center mb-2">
                                        <span className="text-xs font-black">C</span>
                                    </div>
                                    <span className="text-2xl font-bold text-slate-900 tracking-tight">{result.carbs || 0}g</span>
                                    <span className="text-xs font-bold text-slate-400 uppercase mt-1">Carbs</span>
                                </div>

                                {/* Fat */}
                                <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 flex flex-col items-center justify-center text-center">
                                    <div className="w-8 h-8 bg-red-100 text-red-500 rounded-full flex items-center justify-center mb-2">
                                        <span className="text-xs font-black">F</span>
                                    </div>
                                    <span className="text-2xl font-bold text-slate-900 tracking-tight">{result.fat || 0}g</span>
                                    <span className="text-xs font-bold text-slate-400 uppercase mt-1">Fat</span>
                                </div>
                            </div>

                            {/* Extra Info Row */}
                            <div className="flex flex-wrap gap-4 justify-center mb-8 border-t border-slate-100 pt-6">
                                <div className="flex items-center gap-2 px-4 py-2 bg-slate-50 rounded-full text-sm text-slate-600 font-medium">
                                    <span>Serving: {result.serving_size || '100g'}</span>
                                </div>
                                {result.sugar > 5 && (
                                    <div className="flex items-center gap-2 px-4 py-2 bg-red-50 rounded-full text-sm text-red-600 font-medium">
                                        <span>High Sugar: {result.sugar}g</span>
                                    </div>
                                )}
                                <div className="flex items-center gap-2 px-4 py-2 bg-slate-50 rounded-full text-sm text-slate-600 font-medium">
                                    <ScanBarcode className="w-4 h-4 text-slate-400" />
                                    <span>{barcode}</span>
                                </div>
                            </div>

                            {/* Action Button */}
                            <button
                                onClick={handleAddToLog}
                                disabled={logStatus === 'success'}
                                className={`w-full py-4 rounded-xl font-bold text-lg flex items-center justify-center gap-2 transition-all duration-300
                                    ${logStatus === 'success'
                                        ? 'bg-[#5BB974] text-white cursor-default'
                                        : 'bg-slate-900 text-white hover:bg-slate-800 hover:shadow-lg'
                                    }
                                `}
                            >
                                {logStatus === 'success' ? (
                                    <>
                                        <Check className="w-6 h-6" />
                                        Added to Log
                                    </>
                                ) : (
                                    <>
                                        <Plus className="w-5 h-5" />
                                        Add to Daily Log
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default FoodSearch;
