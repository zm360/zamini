
import React, { useState, useRef, useEffect } from 'react';
import { RestorationMode, HistoryItem } from './types';
import { restorePhoto } from './services/geminiService';

const App: React.FC = () => {
  const [originalImage, setOriginalImage] = useState<string | null>(null);
  const [restoredImage, setRestoredImage] = useState<string | null>(null);
  const [mode, setMode] = useState<RestorationMode>('full-restore');
  const [description, setDescription] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [sliderPos, setSliderPos] = useState(50);
  const [error, setError] = useState<string | null>(null);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const saved = localStorage.getItem('photo_restoration_history');
    if (saved) {
        try {
            setHistory(JSON.parse(saved));
        } catch (e) {
            console.error("Failed to load history", e);
        }
    }
  }, []);

  const saveToHistory = (item: HistoryItem) => {
    const newHistory = [item, ...history].slice(0, 10);
    setHistory(newHistory);
    localStorage.setItem('photo_restoration_history', JSON.stringify(newHistory));
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setOriginalImage(reader.result as string);
        setRestoredImage(null);
        setError(null);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleProcess = async () => {
    if (!originalImage) return;
    setIsProcessing(true);
    setError(null);
    try {
      const result = await restorePhoto({
        image: originalImage,
        mode,
        description
      });
      setRestoredImage(result);
      saveToHistory({
        id: Date.now().toString(),
        original: originalImage,
        restored: result,
        mode,
        timestamp: Date.now()
      });
    } catch (err: any) {
      setError(err.message || "Đã xảy ra lỗi trong quá trình xử lý.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleMove = (e: React.MouseEvent | React.TouchEvent) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    let x = 0;
    if ('touches' in e) {
      x = e.touches[0].clientX;
    } else {
      x = (e as React.MouseEvent).clientX;
    }
    const position = ((x - rect.left) / rect.width) * 100;
    setSliderPos(Math.max(0, Math.min(100, position)));
  };

  const downloadImage = (dataUrl: string, name: string) => {
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = name;
    link.click();
  };

  const modeOptions = [
    { id: 'full-restore', icon: 'fa-wand-magic-sparkles', label: 'Phục hồi toàn diện', desc: 'Sửa lỗi & tô màu' },
    { id: 'colorize', icon: 'fa-palette', label: 'Tô màu ảnh', desc: 'Đen trắng thành màu' },
    { id: 'repair', icon: 'fa-patch-check', label: 'Sửa chữa hư hại', desc: 'Xóa vết rách & xước' },
  ];

  return (
    <div className="min-h-screen bg-slate-50 pb-20">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-sm">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 bg-indigo-600 rounded-lg flex items-center justify-center text-white">
              <i className="fas fa-camera-retro text-xl"></i>
            </div>
            <div>
              <h1 className="font-bold text-slate-900 leading-tight">AI PhotoRestore</h1>
              <p className="text-xs text-slate-500 font-medium uppercase tracking-wider">Professional Lab</p>
            </div>
          </div>
          <button 
            onClick={() => fileInputRef.current?.click()}
            className="hidden md:flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-full font-medium transition-all shadow-md active:scale-95"
          >
            <i className="fas fa-plus"></i>
            Tải ảnh lên
          </button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column - Controls */}
        <div className="lg:col-span-4 space-y-6">
          <section className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
            <h2 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
              <i className="fas fa-sliders text-indigo-500"></i>
              Cấu hình phục chế
            </h2>
            
            <div className="space-y-3">
              {modeOptions.map((opt) => (
                <button
                  key={opt.id}
                  onClick={() => setMode(opt.id as RestorationMode)}
                  className={`w-full flex items-center gap-4 p-4 rounded-xl border-2 transition-all text-left ${
                    mode === opt.id 
                    ? 'border-indigo-600 bg-indigo-50/50' 
                    : 'border-slate-100 hover:border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                    mode === opt.id ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-500'
                  }`}>
                    <i className={`fas ${opt.icon}`}></i>
                  </div>
                  <div>
                    <div className="font-bold text-slate-900">{opt.label}</div>
                    <div className="text-sm text-slate-500">{opt.desc}</div>
                  </div>
                </button>
              ))}
            </div>

            <div className="mt-6">
              <label className="block text-sm font-semibold text-slate-700 mb-2">Ghi chú bổ sung (tùy chọn)</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Ví dụ: Giữ tông màu ấm, tập trung vào khuôn mặt..."
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                rows={3}
              />
            </div>

            <button
              onClick={handleProcess}
              disabled={!originalImage || isProcessing}
              className={`w-full mt-6 py-4 rounded-xl font-bold flex items-center justify-center gap-2 transition-all ${
                !originalImage || isProcessing
                ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                : 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-lg shadow-indigo-200 active:scale-[0.98]'
              }`}
            >
              {isProcessing ? (
                <>
                  <i className="fas fa-circle-notch fa-spin"></i>
                  Đang xử lý...
                </>
              ) : (
                <>
                  <i className="fas fa-wand-magic-sparkles"></i>
                  Bắt đầu phục chế
                </>
              )}
            </button>
          </section>

          {/* History Snippet */}
          {history.length > 0 && (
            <section className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
              <h2 className="text-sm font-bold text-slate-800 mb-4 flex items-center justify-between">
                <span>Lịch sử gần đây</span>
                <span className="text-xs font-normal text-slate-400 uppercase tracking-tighter">Tối đa 10 ảnh</span>
              </h2>
              <div className="grid grid-cols-5 gap-2">
                {history.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => {
                        setOriginalImage(item.original);
                        setRestoredImage(item.restored);
                    }}
                    className="aspect-square rounded-md overflow-hidden hover:ring-2 hover:ring-indigo-500 transition-all border border-slate-100"
                  >
                    <img src={item.restored} className="w-full h-full object-cover" alt="History" />
                  </button>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* Right Column - Image Viewport */}
        <div className="lg:col-span-8 flex flex-col gap-6">
          {!originalImage ? (
            <div 
              onClick={() => fileInputRef.current?.click()}
              className="flex-1 bg-white border-4 border-dashed border-slate-200 rounded-3xl flex flex-col items-center justify-center p-12 cursor-pointer hover:border-indigo-300 hover:bg-indigo-50/30 transition-all group min-h-[500px]"
            >
              <div className="w-20 h-20 bg-slate-100 rounded-full flex items-center justify-center mb-6 group-hover:scale-110 group-hover:bg-white group-hover:shadow-xl transition-all duration-500">
                <i className="fas fa-cloud-arrow-up text-3xl text-slate-400 group-hover:text-indigo-500"></i>
              </div>
              <h3 className="text-xl font-bold text-slate-800 mb-2">Tải ảnh của bạn lên</h3>
              <p className="text-slate-500 text-center max-w-sm mb-6">
                Chọn một bức ảnh cũ, đen trắng hoặc bị hư hại để bắt đầu quá trình phục chế thần kỳ bằng AI.
              </p>
              <button className="bg-white border-2 border-slate-200 px-6 py-2.5 rounded-full font-bold text-slate-700 hover:border-indigo-500 hover:text-indigo-600 transition-all">
                Duyệt tệp tin
              </button>
            </div>
          ) : (
            <div className="bg-white rounded-3xl p-4 shadow-sm border border-slate-200 overflow-hidden flex flex-col min-h-[500px]">
              <div className="flex items-center justify-between mb-4 px-2">
                <div className="flex gap-2">
                    <span className="px-3 py-1 bg-slate-100 text-slate-600 rounded-full text-xs font-bold uppercase tracking-wider">Gốc</span>
                    <i className="fas fa-arrow-right text-slate-300 self-center"></i>
                    <span className="px-3 py-1 bg-indigo-100 text-indigo-600 rounded-full text-xs font-bold uppercase tracking-wider">Phục chế</span>
                </div>
                <div className="flex gap-2">
                  <button 
                    onClick={() => setOriginalImage(null)}
                    className="w-8 h-8 flex items-center justify-center text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-full transition-all"
                  >
                    <i className="fas fa-trash-can"></i>
                  </button>
                  {restoredImage && (
                    <button 
                      onClick={() => downloadImage(restoredImage, 'restored-photo.png')}
                      className="flex items-center gap-2 bg-emerald-500 hover:bg-emerald-600 text-white px-4 py-1.5 rounded-full text-sm font-bold shadow-md transition-all active:scale-95"
                    >
                      <i className="fas fa-download"></i>
                      Lưu ảnh
                    </button>
                  )}
                </div>
              </div>

              {/* Comparison Viewer */}
              <div 
                ref={containerRef}
                className="relative flex-1 bg-slate-900 rounded-2xl overflow-hidden cursor-ew-resize select-none group"
                onMouseMove={handleMove}
                onTouchMove={handleMove}
              >
                {!restoredImage ? (
                  <div className="w-full h-full flex items-center justify-center relative">
                    <img 
                      src={originalImage} 
                      className="w-full h-full object-contain opacity-70 blur-[2px]" 
                      alt="Original Preview"
                    />
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-white bg-black/40">
                      {isProcessing ? (
                        <div className="text-center">
                            <div className="relative w-16 h-16 mb-4 mx-auto">
                                <div className="absolute inset-0 border-4 border-white/20 rounded-full"></div>
                                <div className="absolute inset-0 border-4 border-indigo-500 rounded-full border-t-transparent animate-spin"></div>
                            </div>
                            <p className="font-bold text-lg animate-pulse">Đang phục chế ảnh...</p>
                            <p className="text-sm text-white/60">Vui lòng chờ trong giây lát</p>
                        </div>
                      ) : (
                        <p className="font-bold">Nhấn "Bắt đầu phục chế" để xem kết quả</p>
                      )}
                    </div>
                  </div>
                ) : (
                  <>
                    <img 
                      src={restoredImage} 
                      className="absolute inset-0 w-full h-full object-contain" 
                      alt="Restored"
                    />
                    <div 
                      className="absolute inset-0 w-full h-full overflow-hidden"
                      style={{ clipPath: `inset(0 ${100 - sliderPos}% 0 0)` }}
                    >
                      <img 
                        src={originalImage} 
                        className="absolute inset-0 w-full h-full object-contain bg-slate-900" 
                        alt="Original"
                      />
                    </div>
                    {/* Slider Line */}
                    <div 
                      className="absolute top-0 bottom-0 w-1 bg-white shadow-[0_0_10px_rgba(0,0,0,0.5)] z-10 pointer-events-none"
                      style={{ left: `${sliderPos}%` }}
                    >
                      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-10 h-10 bg-white rounded-full shadow-xl flex items-center justify-center border-4 border-indigo-600">
                        <i className="fas fa-arrows-left-right text-indigo-600 text-sm"></i>
                      </div>
                    </div>
                    {/* Labels */}
                    <div className="absolute bottom-4 left-4 z-20 pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity">
                        <span className="bg-black/60 text-white px-2 py-1 rounded text-[10px] font-bold uppercase tracking-widest backdrop-blur-sm">Trước</span>
                    </div>
                    <div className="absolute bottom-4 right-4 z-20 pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity text-right">
                        <span className="bg-indigo-600/80 text-white px-2 py-1 rounded text-[10px] font-bold uppercase tracking-widest backdrop-blur-sm">Sau</span>
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-600 p-4 rounded-2xl flex items-start gap-3 animate-shake">
              <i className="fas fa-circle-exclamation mt-1"></i>
              <div className="text-sm font-medium">{error}</div>
            </div>
          )}

          <div className="bg-indigo-900 rounded-3xl p-8 text-white relative overflow-hidden">
            <div className="relative z-10">
              <h4 className="text-xl font-bold mb-2">Lời khuyên cho kết quả tốt nhất</h4>
              <ul className="space-y-2 text-indigo-100 text-sm opacity-90">
                <li className="flex items-center gap-2">
                  <i className="fas fa-check-circle text-emerald-400"></i>
                  Sử dụng ảnh có độ phân giải cao nếu có thể.
                </li>
                <li className="flex items-center gap-2">
                  <i className="fas fa-check-circle text-emerald-400"></i>
                  Đảm bảo ảnh gốc không bị quá mờ nhòe.
                </li>
                <li className="flex items-center gap-2">
                  <i className="fas fa-check-circle text-emerald-400"></i>
                  Mô tả cụ thể màu sắc mong muốn nếu bạn nhớ (ví dụ: "áo khoác xanh").
                </li>
              </ul>
            </div>
            <i className="fas fa-wand-sparkles absolute -bottom-10 -right-10 text-[180px] text-white/5 rotate-12"></i>
          </div>
        </div>
      </main>

      <input 
        type="file" 
        ref={fileInputRef} 
        onChange={handleFileUpload} 
        accept="image/*" 
        className="hidden" 
      />

      <footer className="fixed bottom-0 left-0 right-0 bg-white/80 backdrop-blur-md border-t border-slate-200 py-3 z-40 md:hidden">
        <div className="flex justify-around items-center px-4">
            <button onClick={() => setMode('full-restore')} className={`flex flex-col items-center gap-1 ${mode === 'full-restore' ? 'text-indigo-600' : 'text-slate-400'}`}>
                <i className="fas fa-wand-magic-sparkles text-lg"></i>
                <span className="text-[10px] font-bold">Restore</span>
            </button>
            <button onClick={() => fileInputRef.current?.click()} className="w-12 h-12 bg-indigo-600 rounded-full flex items-center justify-center text-white shadow-lg -mt-8 border-4 border-slate-50">
                <i className="fas fa-plus"></i>
            </button>
            <button onClick={() => setMode('colorize')} className={`flex flex-col items-center gap-1 ${mode === 'colorize' ? 'text-indigo-600' : 'text-slate-400'}`}>
                <i className="fas fa-palette text-lg"></i>
                <span className="text-[10px] font-bold">Color</span>
            </button>
        </div>
      </footer>
    </div>
  );
};

export default App;
