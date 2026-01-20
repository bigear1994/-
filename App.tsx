
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  Plus, Trash2, PieChart, List, Wallet, Download, Upload, Filter, 
  Home, Baby, Gift, Coffee, Users, LogIn, LogOut, Lightbulb, Activity, 
  AlertCircle, FileText, Heart, ChevronRight, UploadCloud, X, Check, 
  Sparkles, Target, Star, MessageCircle, Edit3, Search, RotateCcw, 
  ChevronDown, Settings, Users2, PlusCircle, Palette, 
  Image as ImageIcon, Type as TypeIcon, Camera, Copy, RefreshCcw, TrendingDown, Info, Trophy
} from 'lucide-react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, Cell,
  AreaChart, Area
} from 'recharts';

import { Transaction, Summary, ReportPeriod, InsightTip, OCRResult } from './types';
import { DEFAULT_CATEGORIES, MEMBERS, CATEGORY_ICONS, CATEGORY_COLORS, MEMBER_AVATARS, SUB_CATEGORY_ICONS, ALL_AVAILABLE_ICONS } from './constants';
import { Card, Modal } from './components/UI';
import { getHappinessInsights, analyzeReceiptImage } from './services/geminiService';

const Avatar = ({ name }: { name: string }) => {
  const initials = name === '公共账户' ? '共' : name.slice(0, 1).toUpperCase();
  return (
    <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-black ${MEMBER_AVATARS[name] || 'bg-slate-100 text-slate-500'}`}>
      {initials}
    </div>
  );
};

export default function App() {
  const [familyId, setFamilyId] = useState<string>(localStorage.getItem('family_id') || '');
  const [joinedFamilies, setJoinedFamilies] = useState<string[]>(() => {
    const saved = localStorage.getItem('joined_families');
    return saved ? JSON.parse(saved) : (localStorage.getItem('family_id') ? [localStorage.getItem('family_id')!] : []);
  });
  const [isLoginView, setIsLoginView] = useState(!localStorage.getItem('family_id'));
  const [activeTab, setActiveTab] = useState<'dashboard' | 'analysis' | 'history'>('dashboard');
  const [transactions, setTransactions] = useState<Transaction[]>(() => {
    const saved = localStorage.getItem('family_transactions');
    return saved ? JSON.parse(saved) : [];
  });
  
  const [customIcons, setCustomIcons] = useState<Record<string, { type: 'lucide' | 'image' | 'emoji', value: string }>>(() => {
    const saved = localStorage.getItem('custom_subcategory_icons');
    return saved ? JSON.parse(saved) : {};
  });

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isFamilyModalOpen, setIsFamilyModalOpen] = useState(false);
  const [isIconPickerOpen, setIsIconPickerOpen] = useState(false);
  const [iconPickerTarget, setIconPickerTarget] = useState<string | null>(null);
  
  // 详情弹窗状态
  const [selectedDetail, setSelectedDetail] = useState<{
    title: string,
    amount: number,
    count: number,
    memberStats: {name: string, amount: number}[],
    filters: any,
    type: 'trend' | 'category'
  } | null>(null);

  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [importPreview, setImportPreview] = useState<Transaction[] | null>(null);
  const [reportPeriod, setReportPeriod] = useState<ReportPeriod>('month');
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [aiInsights, setAiInsights] = useState<InsightTip[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [isFilterExpanded, setIsFilterExpanded] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const customIconInputRef = useRef<HTMLInputElement>(null);

  const [filters, setFilters] = useState({
    keyword: '', startDate: '', endDate: '', minAmount: '', maxAmount: '', member: '全部', category: '全部'
  });

  const initialFormData = {
    date: new Date().toISOString().split('T')[0],
    type: 'expense' as 'expense' | 'income',
    category: '日常吃穿',
    subCategory: '餐饮美食',
    amount: '',
    member: '公共账户',
    note: '',
    happinessLevel: 5
  };

  const [formData, setFormData] = useState(initialFormData);

  useEffect(() => {
    localStorage.setItem('family_transactions', JSON.stringify(transactions));
    localStorage.setItem('joined_families', JSON.stringify(joinedFamilies));
    localStorage.setItem('custom_subcategory_icons', JSON.stringify(customIcons));
  }, [transactions, joinedFamilies, customIcons]);

  // --- 基础汇总逻辑 ---
  const filteredTransactions = useMemo(() => {
    const now = new Date();
    return transactions
      .filter(t => t.familyId === familyId)
      .filter(t => {
        if (reportPeriod !== 'all') {
          const tDate = new Date(t.date);
          if (reportPeriod === 'month' && (tDate.getMonth() !== now.getMonth() || tDate.getFullYear() !== now.getFullYear())) return false;
          if (reportPeriod === 'year' && tDate.getFullYear() !== now.getFullYear()) return false;
        }
        if (filters.keyword && !t.subCategory.includes(filters.keyword) && !t.note.includes(filters.keyword)) return false;
        if (filters.startDate && t.date < filters.startDate) return false;
        if (filters.endDate && t.date > filters.endDate) return false;
        if (filters.minAmount && t.amount < parseFloat(filters.minAmount)) return false;
        if (filters.maxAmount && t.amount > parseFloat(filters.maxAmount)) return false;
        if (filters.member !== '全部' && t.member !== filters.member) return false;
        if (filters.category !== '全部' && t.category !== filters.category) return false;
        return true;
      })
      .sort((a, b) => b.timestamp - a.timestamp);
  }, [transactions, familyId, reportPeriod, filters]);

  const summary = useMemo(() => {
    const income = filteredTransactions.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
    const expense = filteredTransactions.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);
    return { income, expense, balance: income - expense };
  }, [filteredTransactions]);

  const trendData = useMemo(() => {
    const data: any[] = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const label = `${d.getMonth() + 1}月`;
      const val = transactions
        .filter(t => t.familyId === familyId && t.type === 'expense' && new Date(t.date).getMonth() === d.getMonth() && new Date(t.date).getFullYear() === d.getFullYear())
        .reduce((sum, t) => sum + t.amount, 0);
      data.push({ label, expense: val, year: d.getFullYear(), month: d.getMonth() });
    }
    return data;
  }, [transactions, familyId]);

  const categoryRankData = useMemo(() => {
    const map: Record<string, number> = {};
    filteredTransactions.filter(t => t.type === 'expense').forEach(t => { map[t.category] = (map[t.category] || 0) + t.amount; });
    return Object.entries(map).sort(([, a], [, b]) => b - a).map(([name, value]) => ({ name, value }));
  }, [filteredTransactions]);

  const getIcon = (category: string, subCategory: string) => {
    const custom = customIcons[subCategory];
    if (custom) {
      if (custom.type === 'lucide') return React.cloneElement(ALL_AVAILABLE_ICONS[custom.value] as React.ReactElement<any>, { className: 'w-5 h-5' });
      if (custom.type === 'emoji') return <span className="text-xl leading-none">{custom.value}</span>;
      if (custom.type === 'image') return <img src={custom.value} alt={subCategory} className="w-6 h-6 object-cover rounded-md" />;
    }
    return SUB_CATEGORY_ICONS[subCategory] || CATEGORY_ICONS[category] || <Wallet className="w-5 h-5" />;
  };

  // --- 图表点击处理逻辑 ---
  const handleTrendClick = (data: any) => {
    if (!data || !data.activePayload) return;
    const p = data.activePayload[0].payload;
    const start = `${p.year}-${String(p.month + 1).padStart(2, '0')}-01`;
    const end = `${p.year}-${String(p.month + 1).padStart(2, '0')}-${new Date(p.year, p.month + 1, 0).getDate()}`;
    
    // 计算统计数据
    const monthTx = transactions.filter(t => t.familyId === familyId && t.type === 'expense' && t.date >= start && t.date <= end);
    const mStats: Record<string, number> = {};
    monthTx.forEach(t => mStats[t.member] = (mStats[t.member] || 0) + t.amount);
    
    setSelectedDetail({
      title: `${p.label} 支出分析`,
      amount: p.expense,
      count: monthTx.length,
      memberStats: Object.entries(mStats).map(([name, amount]) => ({name, amount})),
      filters: { startDate: start, endDate: end, category: '全部', keyword: '' },
      type: 'trend'
    });
  };

  const handleCategoryClick = (data: any) => {
    if (!data || !data.activePayload) return;
    const catName = data.activePayload[0].payload.name;
    
    // 计算统计数据
    const catTx = filteredTransactions.filter(t => t.category === catName && t.type === 'expense');
    const mStats: Record<string, number> = {};
    catTx.forEach(t => mStats[t.member] = (mStats[t.member] || 0) + t.amount);

    setSelectedDetail({
      title: `${catName} 支出分析`,
      amount: data.activePayload[0].payload.value,
      count: catTx.length,
      memberStats: Object.entries(mStats).map(([name, amount]) => ({name, amount})),
      filters: { category: catName, startDate: '', endDate: '', keyword: '' },
      type: 'category'
    });
  };

  const applyDetailAndJump = () => {
    if (!selectedDetail) return;
    setFilters(prev => ({ ...prev, ...selectedDetail.filters }));
    setReportPeriod('all');
    setActiveTab('history');
    setIsFilterExpanded(true);
    setSelectedDetail(null);
  };

  useEffect(() => {
    if (activeTab === 'analysis' && summary.expense > 0) {
      (async () => {
        setIsAiLoading(true);
        const tips = await getHappinessInsights(summary, filteredTransactions);
        setAiInsights(tips);
        setIsAiLoading(false);
      })();
    }
  }, [activeTab, reportPeriod]);

  // --- 智能识单逻辑 ---
  const startCamera = async () => {
    try {
      setIsCameraOpen(true);
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      if (videoRef.current) videoRef.current.srcObject = stream;
    } catch (err) {
      alert('无法开启摄像头，请确认已授予相机权限。');
      setIsCameraOpen(false);
    }
  };

  const stopCamera = () => {
    if (videoRef.current?.srcObject) {
      const tracks = (videoRef.current.srcObject as MediaStream).getTracks();
      tracks.forEach(track => track.stop());
    }
    setIsCameraOpen(false);
  };

  const captureAndAnalyze = async () => {
    if (!videoRef.current || !canvasRef.current) return;
    setIsAnalyzing(true);
    const canvas = canvasRef.current;
    const video = videoRef.current;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d')?.drawImage(video, 0, 0);
    
    const base64Image = canvas.toDataURL('image/jpeg', 0.8);
    
    const result = await analyzeReceiptImage(base64Image);
    if (result) {
      setFormData({
        ...formData,
        amount: result.amount.toString(),
        date: result.date || initialFormData.date,
        category: Object.keys(DEFAULT_CATEGORIES).includes(result.category) ? result.category : '日常吃穿',
        subCategory: result.subCategory || '餐饮美食',
        note: result.note || 'AI 识单录入'
      });
      stopCamera();
      alert('AI 识别成功！已自动填充表单。');
    } else {
      alert('AI 识别失败，请尝试手动录入。');
    }
    setIsAnalyzing(false);
  };

  // --- CSV 解析逻辑 ---
  const smartParseCSV = (text: string) => {
    const lines = text.split(/\r?\n/).filter(line => line.trim().length > 0);
    const results: Transaction[] = [];
    const currentYear = new Date().getFullYear();
    
    lines.forEach((line, index) => {
      if (index === 0 && (line.includes('日期') || line.includes('分类') || line.includes('金额'))) return;
      const parts = line.split(/[，,]/).map(s => s.trim());
      if (parts.length < 2) return;

      let date = new Date().toISOString().split('T')[0];
      let amount = 0;
      let category = '日常吃穿';
      let subCategory = '餐饮美食';
      let type: 'expense' | 'income' = 'expense';
      let member = '公共账户';

      parts.forEach(part => {
        const dateMatch = part.match(/(\d{2,4}[-./])?\d{1,2}[-./]\d{1,2}/);
        if (dateMatch) {
          let clean = part.replace(/\./g, '-').replace(/\//g, '-');
          const dp = clean.split('-');
          if (dp.length === 2) clean = `${currentYear}-${dp[0].padStart(2, '0')}-${dp[1].padStart(2, '0')}`;
          else if (dp.length === 3) {
             const y = dp[0].length === 2 ? `20${dp[0]}` : dp[0];
             clean = `${y}-${dp[1].padStart(2, '0')}-${dp[2].padStart(2, '0')}`;
          }
          if (!isNaN(new Date(clean).getTime())) date = clean;
        }
        const numMatch = part.match(/^-?\d+(\.\d+)?$/);
        if (numMatch && !part.includes('-') && !part.includes('/')) {
          const num = parseFloat(part);
          if (!isNaN(num)) amount = Math.abs(num);
        }
        for (const [mainCat, subCats] of Object.entries(DEFAULT_CATEGORIES)) {
          if (part === mainCat) { category = mainCat; subCategory = subCats[0]; }
          if (subCats.includes(part)) { category = mainCat; subCategory = part; }
        }
        if (part.includes('收入') || part.includes('工资')) { type = 'income'; category = '收入'; }
        if (MEMBERS.includes(part)) member = part;
      });

      if (amount > 0) {
        results.push({ id: Math.random().toString(36).substr(2, 9), date, type, category, subCategory, amount, member, note: '批量导入', familyId, timestamp: Date.now(), happinessLevel: 5 });
      }
    });
    return results;
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const results = smartParseCSV(event.target?.result as string);
        if (results.length > 0) setImportPreview(results);
        else alert('未找到有效数据。');
      };
      reader.readAsText(file);
    }
  };

  const confirmImport = () => {
    if (importPreview) {
      setTransactions(prev => [...importPreview, ...prev]);
      setImportPreview(null);
      setIsImportOpen(false);
    }
  };

  const handleSaveTransaction = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.amount) return;
    if (editingId) {
      setTransactions(prev => prev.map(t => t.id === editingId ? { ...t, ...formData, amount: parseFloat(formData.amount) } : t));
    } else {
      setTransactions(prev => [{ id: Math.random().toString(36).substr(2, 9), ...formData, amount: parseFloat(formData.amount), familyId, timestamp: Date.now() }, ...prev]);
    }
    setIsFormOpen(false); setEditingId(null); setFormData(initialFormData);
  };

  const handleLogin = (id: string) => {
    const trimmedId = id.trim();
    if (trimmedId.length < 4) return alert('家庭口令太短啦');
    setFamilyId(trimmedId);
    localStorage.setItem('family_id', trimmedId);
    if (!joinedFamilies.includes(trimmedId)) setJoinedFamilies(prev => [...prev, trimmedId]);
    setIsLoginView(false);
  };

  const handleLogout = () => {
    if(window.confirm('要暂时离开账本吗？')) {
      localStorage.removeItem('family_id');
      setFamilyId('');
      setIsLoginView(true);
    }
  };

  if (isLoginView) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-slate-50">
        <Card className="w-full max-sm p-10 space-y-8 glass-morphism rounded-[3rem] shadow-2xl">
          <div className="text-center space-y-4">
            <div className="happiness-gradient w-24 h-24 rounded-[2rem] rotate-12 flex items-center justify-center mx-auto shadow-xl"><Heart size={48} fill="white" className="text-white -rotate-12" /></div>
            <h1 className="text-3xl font-black text-slate-800">幸福账本</h1>
          </div>
          <div className="space-y-6">
            <form onSubmit={(e) => { e.preventDefault(); handleLogin((e.currentTarget.elements.namedItem('fid') as HTMLInputElement).value); }} className="relative">
              <input name="fid" type="text" required placeholder="输入家门钥匙 (ID)" className="w-full bg-white border-2 border-slate-100 rounded-2xl p-5 text-center text-xl font-bold focus:border-rose-300 outline-none" />
              <button type="submit" className="mt-4 w-full happiness-gradient text-white font-black py-5 rounded-2xl shadow-xl active:scale-95 transition-all">进入我们的家</button>
            </form>
            {joinedFamilies.length > 0 && (
              <div className="space-y-3 pt-4 border-t border-slate-100">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">最近加入</label>
                {joinedFamilies.map(id => (
                  <div key={id} onClick={() => handleLogin(id)} className="group flex items-center justify-between p-4 bg-white border border-slate-100 rounded-2xl cursor-pointer hover:border-rose-200">
                    <span className="font-bold text-slate-700">{id}</span>
                    <button onClick={(e) => { e.stopPropagation(); setJoinedFamilies(joinedFamilies.filter(f => f !== id)); }} className="text-slate-300 hover:text-rose-500"><X size={16} /></button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen max-w-md mx-auto relative flex flex-col bg-white/30 backdrop-blur-md shadow-2xl overflow-hidden border-x border-white/50">
      <header className="sticky top-0 z-40 bg-white/60 backdrop-blur-xl px-6 py-5 flex justify-between items-center border-b border-white/50">
        <div className="flex items-center gap-3 cursor-pointer group" onClick={() => setIsFamilyModalOpen(true)}>
          <div className="happiness-gradient text-white p-2 rounded-xl"><Sparkles size={18} /></div>
          <div>
            <div className="flex items-center gap-1.5"><h1 className="font-black text-slate-800">幸福账本</h1><ChevronDown size={14} className="text-slate-400" /></div>
            <div className="flex items-center gap-1"><div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></div><span className="text-[10px] text-slate-400 font-black uppercase">{familyId}</span></div>
          </div>
        </div>
        <div className="flex gap-1">
          <button onClick={() => setIsImportOpen(true)} className="p-2.5 rounded-xl text-slate-400"><Upload size={18} /></button>
          <button onClick={handleLogout} className="p-2.5 rounded-xl text-rose-400"><LogOut size={18} /></button>
        </div>
      </header>

      <main className="flex-1 overflow-y-auto hide-scrollbar p-6 space-y-8 pb-32">
        {activeTab === 'dashboard' && (
          <div className="space-y-8 animate-in fade-in zoom-in-95 duration-500">
            <div className="happiness-gradient rounded-[3rem] p-10 text-white shadow-2xl relative overflow-hidden">
              <div className="absolute -top-10 -right-10 opacity-10"><Heart size={200} fill="white" /></div>
              <div className="relative z-10 space-y-8">
                <div><p className="text-rose-100 text-xs font-black uppercase mb-2">Monthly Balance</p><h2 className="text-5xl font-black font-mono">¥{summary.balance.toLocaleString()}</h2></div>
                <div className="grid grid-cols-2 gap-4 pt-8 border-t border-white/20">
                  <div><p className="text-rose-100 text-[10px] font-bold uppercase mb-1">Expenses</p><p className="text-xl font-black">¥{summary.expense.toLocaleString()}</p></div>
                  <div className="text-right"><p className="text-rose-100 text-[10px] font-bold uppercase mb-1">Incomes</p><p className="text-xl font-black">¥{summary.income.toLocaleString()}</p></div>
                </div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Card onClick={() => setActiveTab('analysis')} className="py-8 flex flex-col items-center gap-4 group"><div className="p-4 bg-indigo-50 text-indigo-500 rounded-3xl"><PieChart size={32} /></div><p className="font-black text-slate-800 text-sm">资产分析</p></Card>
              <Card onClick={() => setActiveTab('history')} className="py-8 flex flex-col items-center gap-4 group"><div className="p-4 bg-violet-50 text-violet-500 rounded-3xl"><List size={32} /></div><p className="font-black text-slate-800 text-sm">往期明细</p></Card>
            </div>
            <div className="space-y-4">
              <div className="flex justify-between items-end px-2">
                <h3 className="font-black text-slate-800 text-lg">最近流转</h3>
                <button onClick={() => setActiveTab('history')} className="text-[10px] font-black text-rose-500 flex items-center gap-1 uppercase bg-rose-50 px-3 py-1.5 rounded-full">More <ChevronRight size={12} /></button>
              </div>
              <div className="space-y-4">
                {filteredTransactions.slice(0, 4).map(t => (
                  <div key={t.id} onClick={() => { setFormData({ date: t.date, type: t.type, category: t.category, subCategory: t.subCategory, amount: t.amount.toString(), member: t.member, note: t.note, happinessLevel: t.happinessLevel || 5 }); setEditingId(t.id); setIsFormOpen(true); }} className="flex items-center justify-between p-5 bg-white rounded-[2rem] shadow-sm hover:shadow-md transition-all border border-slate-50 cursor-pointer active:scale-[0.98]">
                    <div className="flex items-center gap-4">
                      <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shadow-lg text-white ${CATEGORY_COLORS[t.category] || 'bg-slate-500'}`}>{getIcon(t.category, t.subCategory)}</div>
                      <div className="space-y-1"><div className="flex items-center gap-2"><p className="font-black text-slate-800 text-sm">{t.subCategory}</p><Avatar name={t.member} /></div><div className="flex items-center gap-1 text-[10px] text-slate-400 font-bold"><span className="uppercase">{t.date}</span><span className="opacity-30">•</span><div className="flex gap-0.5">{[...Array(t.happinessLevel || 5)].map((_, i) => <Heart key={i} size={8} fill="currentColor" className="text-rose-300" />)}</div></div></div>
                    </div>
                    <p className={`font-black text-lg font-mono ${t.type === 'income' ? 'text-emerald-500' : 'text-slate-800'}`}>{t.type === 'income' ? '+' : '-'} {t.amount.toLocaleString()}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'analysis' && (
          <div className="space-y-8 animate-in slide-in-from-bottom-10 duration-500">
             <div className="flex bg-slate-100/50 p-2 rounded-2xl glass-morphism overflow-x-auto hide-scrollbar">
              {(['month', 'year', 'all'] as ReportPeriod[]).map(p => (
                <button key={p} onClick={() => setReportPeriod(p)} className={`flex-1 min-w-[80px] py-3 text-xs font-black rounded-xl transition-all ${reportPeriod === p ? 'bg-white text-rose-500 shadow-md' : 'text-slate-400'}`}>{p === 'month' ? '本月' : p === 'year' ? '年度' : '全部'}</button>
              ))}
            </div>
            
            <Card className="p-8 space-y-6 border-none glass-morphism rounded-[2.5rem] min-h-[300px]">
              <div className="flex justify-between items-center">
                <h3 className="font-black text-slate-800 flex items-center gap-2"><Activity size={20} className="text-rose-500" /> 支出趋势</h3>
                <span className="text-[10px] text-slate-300 font-bold uppercase tracking-tighter">点击波峰查看详情</span>
              </div>
              <div className="h-60 w-full mt-4">
                <ResponsiveContainer width="100%" height="100%" debounce={100}>
                  <AreaChart data={trendData} onClick={handleTrendClick} style={{ cursor: 'pointer' }}>
                    <defs><linearGradient id="colorExpense" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#f43f5e" stopOpacity={0.2}/><stop offset="95%" stopColor="#f43f5e" stopOpacity={0}/></linearGradient></defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{fontSize: 10, fontWeight: 700, fill: '#94a3b8'}} />
                    <Area type="monotone" dataKey="expense" stroke="#f43f5e" strokeWidth={4} fillOpacity={1} fill="url(#colorExpense)" activeDot={{ r: 8 }} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card className="p-8 space-y-8 border-none glass-morphism rounded-[2.5rem] min-h-[300px]">
              <div className="flex justify-between items-center">
                <h3 className="font-black text-slate-800 flex items-center gap-2"><PieChart size={20} className="text-rose-500" /> 分类权重</h3>
                <span className="text-[10px] text-slate-300 font-bold uppercase tracking-tighter">点击色块展开分析</span>
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%" debounce={100}>
                  <BarChart data={categoryRankData} layout="vertical" onClick={handleCategoryClick} style={{ cursor: 'pointer' }} margin={{ left: 20, right: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
                    <XAxis type="number" hide /><YAxis dataKey="name" type="category" axisLine={false} tickLine={false} tick={{fontSize: 10, fontWeight: 900, fill: '#64748b'}} width={60} />
                    <Bar dataKey="value" radius={[0, 10, 10, 0]} barSize={24}>{categoryRankData.map((entry, index) => <Cell key={`cell-${index}`} fill={CATEGORY_COLORS[entry.name] ? CATEGORY_COLORS[entry.name].replace('bg-', '#').replace('indigo-500', '6366f1').replace('amber-400', 'fbbf24').replace('rose-400', 'f87171').replace('emerald-400', '34d399').replace('violet-400', 'a78bfa') : '#94a3b8'} />)}</Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <div className="space-y-4 pb-24">
              <div className="flex items-center gap-2 px-2"><div className="w-8 h-8 rounded-full bg-amber-100 flex items-center justify-center text-amber-500"><Lightbulb size={18} fill="currentColor" /></div><h3 className="font-black text-slate-800">幸福 AI 建议</h3>{isAiLoading && <div className="w-4 h-4 border-2 border-rose-500 border-t-transparent animate-spin rounded-full" />}</div>
              {aiInsights.map((tip, idx) => (
                <div key={idx} className="p-6 rounded-[2rem] bg-white border border-slate-50 shadow-sm flex gap-4 transition-all hover:scale-[1.02]">
                  <div className="p-3 bg-slate-50 rounded-2xl text-slate-400"><MessageCircle size={20} /></div>
                  <div><p className="font-black text-slate-800 mb-1">{tip.title}</p><p className="text-xs font-medium text-slate-500 leading-relaxed">{tip.text}</p></div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'history' && (
          <div className="space-y-6 animate-in slide-in-from-left-10 duration-500 pb-20">
            <div className="flex justify-between items-end px-2">
              <div><h2 className="text-2xl font-black text-slate-800">所有记忆</h2><div className="flex gap-2 mt-1">{(['month', 'year', 'all'] as ReportPeriod[]).map(p => (<button key={p} onClick={() => setReportPeriod(p)} className={`text-[10px] font-black uppercase tracking-wider px-2 py-1 rounded-md ${reportPeriod === p ? 'bg-rose-500 text-white shadow-md' : 'bg-slate-100 text-slate-400'}`}>{p}</button>))}</div></div>
              <div className="flex gap-2"><button onClick={() => setIsFilterExpanded(!isFilterExpanded)} className={`p-3 rounded-2xl ${isFilterExpanded ? 'bg-indigo-500 text-white shadow-lg' : 'bg-indigo-50 text-indigo-500'}`}><Filter size={18} /></button></div>
            </div>
            {isFilterExpanded && (
              <Card className="p-6 space-y-6 animate-in fade-in duration-300">
                 <div className="relative"><Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" /><input type="text" placeholder="搜索内容..." className="w-full bg-slate-50 p-4 pl-12 rounded-2xl text-sm font-black outline-none" value={filters.keyword} onChange={e => setFilters({...filters, keyword: e.target.value})} /></div>
                 <div className="grid grid-cols-2 gap-4">
                   <select className="bg-slate-50 p-3 rounded-xl text-xs font-black outline-none" value={filters.member} onChange={e => setFilters({...filters, member: e.target.value})}><option value="全部">全部成员</option>{MEMBERS.map(m => <option key={m} value={m}>{m}</option>)}</select>
                   <select className="bg-slate-50 p-3 rounded-xl text-xs font-black outline-none" value={filters.category} onChange={e => setFilters({...filters, category: e.target.value})}><option value="全部">全部类型</option>{Object.keys(DEFAULT_CATEGORIES).map(c => <option key={c} value={c}>{c}</option>)}</select>
                 </div>
                 <button onClick={() => setFilters({ keyword: '', startDate: '', endDate: '', minAmount: '', maxAmount: '', member: '全部', category: '全部' })} className="w-full py-2 text-[10px] font-black text-slate-400 flex items-center justify-center gap-1 uppercase"><RotateCcw size={12} /> Reset</button>
              </Card>
            )}
            <div className="space-y-4">
              {filteredTransactions.map(t => (
                <Card key={t.id} onClick={() => { setFormData({ date: t.date, type: t.type, category: t.category, subCategory: t.subCategory, amount: t.amount.toString(), member: t.member, note: t.note, happinessLevel: t.happinessLevel || 5 }); setEditingId(t.id); setIsFormOpen(true); }} className="p-5 flex items-center justify-between group border border-transparent glass-morphism rounded-[2rem] cursor-pointer hover:border-rose-100 transition-all">
                  <div className="flex items-center gap-4"><div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-white shadow-md ${CATEGORY_COLORS[t.category] || 'bg-slate-500'}`}>{getIcon(t.category, t.subCategory)}</div><div><div className="flex items-center gap-2"><p className="font-black text-slate-800 text-sm">{t.subCategory}</p><Avatar name={t.member} /></div><p className="text-[10px] text-slate-400 font-bold uppercase mt-1">{t.date}</p></div></div>
                  <div className="text-right flex flex-col items-end gap-2"><p className={`font-black text-base font-mono ${t.type === 'income' ? 'text-emerald-500' : 'text-slate-800'}`}>{t.type === 'income' ? '+' : '-'} {t.amount.toLocaleString()}</p></div>
                </Card>
              ))}
            </div>
          </div>
        )}
      </main>

      {/* 详情数据快显弹窗 */}
      <Modal isOpen={!!selectedDetail} onClose={() => setSelectedDetail(null)} title="深度解析">
        {selectedDetail && (
          <div className="space-y-8 py-2">
            <div className="text-center space-y-2">
              <h4 className="text-lg font-black text-slate-800">{selectedDetail.title}</h4>
              <p className="text-4xl font-black text-slate-800 font-mono">¥{selectedDetail.amount.toLocaleString()}</p>
              <div className="inline-flex items-center gap-1 text-[10px] font-black text-rose-500 bg-rose-50 px-3 py-1 rounded-full uppercase tracking-wider">
                <FileText size={10} /> {selectedDetail.count} 笔交易记录
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex justify-between items-center px-1">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">家庭贡献榜</label>
              </div>
              <div className="grid gap-3">
                {selectedDetail.memberStats.length > 0 ? selectedDetail.memberStats.sort((a,b)=>b.amount-a.amount).map((stat, i) => (
                  <div key={stat.name} className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl">
                    <div className="flex items-center gap-3">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-black text-white ${i === 0 ? 'bg-amber-400 shadow-lg shadow-amber-100' : 'bg-slate-200 text-slate-500'}`}>
                        {i === 0 ? <Trophy size={14} /> : i+1}
                      </div>
                      <div className="flex items-center gap-2">
                        <Avatar name={stat.name} />
                        <span className="text-xs font-black text-slate-700">{stat.name}</span>
                      </div>
                    </div>
                    <p className="text-xs font-black text-slate-800 font-mono">¥{stat.amount.toLocaleString()}</p>
                  </div>
                )) : <div className="text-center py-4 text-slate-300 text-xs font-bold">暂无成员支出数据</div>}
              </div>
            </div>

            <div className="p-5 bg-indigo-50 rounded-[2rem] border border-indigo-100 flex items-start gap-3">
              <div className="p-2 bg-indigo-100 text-indigo-500 rounded-xl"><Info size={16} /></div>
              <div className="space-y-1">
                <p className="text-xs font-black text-indigo-900">资产洞察</p>
                <p className="text-[10px] font-medium text-indigo-700 leading-relaxed">
                  {selectedDetail.type === 'trend' 
                    ? `该月支出主要由 ${selectedDetail.memberStats[0]?.name || '大家'} 贡献。建议关注大额波动，保持健康的消费节奏。`
                    : `"${selectedDetail.title}" 是您家庭近期的核心开销。可以通过明细查看具体哪些子项占用了预算。`}
                </p>
              </div>
            </div>

            <button 
              onClick={applyDetailAndJump}
              className="w-full happiness-gradient text-white font-black py-5 rounded-[2.5rem] shadow-xl flex items-center justify-center gap-2 transition-all active:scale-95"
            >
              <span>查看完整明细</span>
              <ChevronRight size={20} />
            </button>
          </div>
        )}
      </Modal>

      {/* 底部导航 */}
      <div className="fixed bottom-8 left-1/2 -translate-x-1/2 w-[90%] max-sm:w-[95%] glass-morphism rounded-[2.5rem] shadow-2xl z-50 p-2 flex items-center justify-between">
        {[{ key: 'dashboard', label: '生活', Icon: Home }, { key: 'analysis', label: '智慧', Icon: PieChart }, { key: 'history', label: '回忆', Icon: List }].map(({ key, label, Icon }) => (
          <button key={key} onClick={() => setActiveTab(key as any)} className={`flex-1 flex flex-col items-center gap-1 py-3 transition-all ${activeTab === key ? 'text-rose-500' : 'text-slate-300 hover:text-slate-400'}`}><Icon size={22} strokeWidth={activeTab === key ? 3 : 2} /><span className="text-[10px] font-black">{label}</span></button>
        ))}
        <button onClick={() => { setFormData(initialFormData); setEditingId(null); setIsFormOpen(true); }} className="w-14 h-14 happiness-gradient text-white rounded-[1.5rem] shadow-xl shadow-rose-200 flex items-center justify-center transition-all hover:rotate-90 active:scale-90"><Plus size={32} /></button>
      </div>

      {/* 识单 Modal (Camera) */}
      <Modal isOpen={isCameraOpen} onClose={stopCamera} title="智能识单">
        <div className="space-y-6">
          <div className="relative rounded-[2rem] overflow-hidden bg-black aspect-[3/4] shadow-inner">
            <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover" />
            <canvas ref={canvasRef} className="hidden" />
            {isAnalyzing && (
              <div className="absolute inset-0 bg-black/60 flex flex-col items-center justify-center text-white space-y-4">
                <RefreshCcw size={48} className="animate-spin text-rose-400" />
                <p className="font-black text-lg animate-pulse">AI 正在精准分析...</p>
              </div>
            )}
            {!isAnalyzing && (
              <div className="absolute inset-x-0 bottom-8 flex justify-center">
                <button onClick={captureAndAnalyze} className="w-20 h-20 rounded-full bg-white/20 backdrop-blur-md border-4 border-white flex items-center justify-center active:scale-90 transition-all">
                  <div className="w-14 h-14 bg-white rounded-full shadow-lg" />
                </button>
              </div>
            )}
          </div>
          <p className="text-center text-[10px] text-slate-400 font-bold uppercase tracking-widest">请将收据金额与日期置于取景框中心</p>
        </div>
      </Modal>

      {/* 记账 Form Modal */}
      <Modal isOpen={isFormOpen} onClose={() => { setIsFormOpen(false); setEditingId(null); }} title={editingId ? "修改这笔记忆" : "记下这一刻"}>
        <form onSubmit={handleSaveTransaction} className="space-y-6">
          <div className="flex gap-4 items-center">
            <div className="flex-1 relative">
              <span className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-300 font-black text-2xl">¥</span>
              <input type="number" step="0.01" autoFocus required className="w-full bg-slate-50 rounded-3xl p-6 pl-12 text-4xl font-mono font-black outline-none border-2 border-transparent focus:border-rose-100" placeholder="0.00" value={formData.amount} onChange={e => setFormData({ ...formData, amount: e.target.value })} />
            </div>
            <button type="button" onClick={startCamera} className="w-20 h-20 bg-indigo-50 text-indigo-500 rounded-3xl flex items-center justify-center shadow-sm active:scale-90 transition-all hover:bg-indigo-100">
              <Camera size={32} />
            </button>
          </div>
          
          <div className="flex bg-slate-100 p-1.5 rounded-2xl">
            {['expense', 'income'].map(t => (
              <button key={t} type="button" onClick={() => setFormData({ ...formData, type: t as any })} className={`flex-1 py-3 rounded-xl text-xs font-black transition-all ${formData.type === t ? 'bg-white shadow-md text-rose-500' : 'text-slate-400'}`}>{t === 'expense' ? '支出' : '收入'}</button>
            ))}
          </div>

          <div className="space-y-2">
            <div className="flex justify-between items-center px-1"><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">幸福感</label><span className="text-[10px] font-black text-rose-500 bg-rose-50 px-2 py-0.5 rounded-full">{formData.happinessLevel} / 5</span></div>
            <div className="flex justify-between bg-slate-50 p-4 rounded-2xl">{[1, 2, 3, 4, 5].map(lv => (<button key={lv} type="button" onClick={() => setFormData({...formData, happinessLevel: lv})} className={`transition-all ${formData.happinessLevel >= lv ? 'text-rose-500 scale-110' : 'text-slate-200'}`}><Heart size={28} fill={formData.happinessLevel >= lv ? 'currentColor' : 'none'} /></button>))}</div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <select className="w-full bg-slate-50 p-5 rounded-3xl text-sm font-black outline-none appearance-none" value={formData.category} onChange={e => setFormData({ ...formData, category: e.target.value, subCategory: DEFAULT_CATEGORIES[e.target.value][0] })}>{Object.keys(DEFAULT_CATEGORIES).map(c => <option key={c} value={c}>{c}</option>)}</select>
            <div className="relative">
              <select className="w-full bg-slate-50 p-5 rounded-3xl text-sm font-black outline-none appearance-none pr-12" value={formData.subCategory} onChange={e => setFormData({ ...formData, subCategory: e.target.value })}>{DEFAULT_CATEGORIES[formData.category].map(sc => <option key={sc} value={sc}>{sc}</option>)}</select>
              <button type="button" onClick={() => { setIconPickerTarget(formData.subCategory); setIsIconPickerOpen(true); }} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-300 hover:text-rose-500"><Settings size={16} /></button>
            </div>
          </div>

          <div className="flex gap-4">
            <select className="flex-1 bg-slate-50 p-5 rounded-3xl text-sm font-black outline-none appearance-none" value={formData.member} onChange={e => setFormData({ ...formData, member: e.target.value })}>{MEMBERS.map(m => <option key={m} value={m}>{m}</option>)}</select>
            <input type="date" className="flex-1 bg-slate-50 p-5 rounded-3xl text-sm font-black outline-none" value={formData.date} onChange={e => setFormData({ ...formData, date: e.target.value })} />
          </div>

          <input type="text" placeholder="记录下背后的故事..." className="w-full bg-slate-50 p-5 rounded-3xl text-sm font-black outline-none" value={formData.note} onChange={e => setFormData({ ...formData, note: e.target.value })} />

          <div className="flex gap-3 pt-4">
            {editingId && <button type="button" onClick={() => { if(window.confirm('要删除吗？')) { setTransactions(transactions.filter(t => t.id !== editingId)); setIsFormOpen(false); } }} className="flex-1 bg-rose-50 text-rose-500 font-black py-6 rounded-[2rem]"><Trash2 size={24} className="mx-auto" /></button>}
            <button type="submit" className="flex-[3] happiness-gradient text-white font-black py-6 rounded-[2rem] shadow-xl active:scale-95 transition-all">{editingId ? "保存修改" : "存入幸福库"}</button>
          </div>
        </form>
      </Modal>

      {/* 导入 Modal */}
      <Modal isOpen={isImportOpen} onClose={() => { setIsImportOpen(false); setImportPreview(null); }} title={importPreview ? "核对导入数据" : "智慧导入"}>
        {importPreview ? (
          <div className="space-y-6">
            <div className="p-4 bg-amber-50 rounded-2xl border border-amber-100 flex gap-3 items-center"><AlertCircle className="text-amber-500" size={18} /><p className="text-[11px] text-amber-700 font-bold">已识别出 {importPreview.length} 条账单。</p></div>
            <div className="max-h-64 overflow-y-auto space-y-2 pr-2 hide-scrollbar">
              {importPreview.map((item, idx) => (
                <div key={idx} className="flex items-center justify-between p-3 bg-white rounded-2xl border border-slate-50 shadow-sm">
                  <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-white text-[10px] ${CATEGORY_COLORS[item.category]}`}>{getIcon(item.category, item.subCategory)}</div>
                    <div><p className="text-xs font-black text-slate-800">{item.subCategory}</p><p className="text-[9px] text-slate-400 font-bold">{item.date}</p></div>
                  </div>
                  <p className="font-mono font-black text-slate-800 text-sm">¥{item.amount.toLocaleString()}</p>
                </div>
              ))}
            </div>
            <div className="space-y-3 pt-2">
              <button onClick={confirmImport} className="w-full happiness-gradient text-white font-black py-5 rounded-[2rem] shadow-lg">确定导入</button>
              <button onClick={() => setImportPreview(null)} className="w-full bg-slate-50 text-slate-400 font-black py-4 rounded-[2rem]">重新上传</button>
            </div>
          </div>
        ) : (
          <div 
            onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }} 
            onDragLeave={() => setIsDragging(false)} 
            onDrop={(e) => { e.preventDefault(); setIsDragging(false); const f = e.dataTransfer.files?.[0]; if (f) { const reader = new FileReader(); reader.onload = (re) => { const results = smartParseCSV(re.target?.result as string); setImportPreview(results); }; reader.readAsText(f); } }} 
            onClick={() => fileInputRef.current?.click()} 
            className={`h-72 border-4 border-dashed rounded-[3rem] flex flex-col items-center justify-center gap-6 transition-all cursor-pointer ${isDragging ? 'border-rose-400 bg-rose-50/50' : 'border-slate-100 bg-slate-50/50'}`}
          >
            <input type="file" ref={fileInputRef} className="hidden" accept=".csv,.txt" onChange={handleFileChange} />
            <div className={`p-8 rounded-[2rem] shadow-xl ${isDragging ? 'happiness-gradient text-white' : 'bg-white text-slate-300'}`}><UploadCloud size={48} /></div>
            <p className="text-sm font-black text-slate-700">点击或将 CSV 账单拖入此区域</p>
          </div>
        )}
      </Modal>

      {/* 图标选择 Modal */}
      <Modal isOpen={isIconPickerOpen} onClose={() => { setIsIconPickerOpen(false); setIconPickerTarget(null); }} title="自定义图标">
        <div className="space-y-8">
          <div className="grid grid-cols-5 gap-3 max-h-64 overflow-y-auto pr-2 hide-scrollbar">
            {Object.entries(ALL_AVAILABLE_ICONS).map(([name, icon]) => (
              <button key={name} onClick={() => { setCustomIcons({...customIcons, [iconPickerTarget!]: { type: 'lucide', value: name } }); setIsIconPickerOpen(false); }} className="w-12 h-12 bg-slate-50 rounded-xl flex items-center justify-center text-slate-400 hover:bg-rose-50 hover:text-rose-500 transition-all">{React.cloneElement(icon as React.ReactElement<any>, { size: 24 })}</button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <button onClick={() => customIconInputRef.current?.click()} className="p-6 border-2 border-dashed border-slate-100 rounded-3xl flex flex-col items-center gap-2 text-slate-300 hover:border-rose-100 hover:text-rose-500"><UploadCloud size={24} /><span className="text-[10px] font-black uppercase">Upload Image</span><input type="file" ref={customIconInputRef} hidden accept="image/*" onChange={(e) => { const f = e.target.files?.[0]; if (f) { const r = new FileReader(); r.onload = (re) => { setCustomIcons({...customIcons, [iconPickerTarget!]: { type: 'image', value: re.target?.result as string } }); setIsIconPickerOpen(false); }; r.readAsDataURL(f); } }} /></button>
            <div className="p-6 bg-slate-50 rounded-3xl flex flex-col items-center gap-2">
              <TypeIcon size={24} className="text-slate-300" />
              <input type="text" maxLength={1} placeholder="Emoji" className="w-full text-center bg-transparent text-3xl outline-none" onBlur={(e) => { if (e.target.value) { setCustomIcons({...customIcons, [iconPickerTarget!]: { type: 'emoji', value: e.target.value } }); setIsIconPickerOpen(false); } }} />
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
}
