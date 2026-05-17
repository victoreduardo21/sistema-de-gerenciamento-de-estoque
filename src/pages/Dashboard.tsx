import React, { useMemo } from 'react';
import { useData } from '../hooks/useData';
import { 
  TrendingUp, 
  Package, 
  AlertCircle, 
  CreditCard, 
  Banknote,
  Calendar,
  ChevronRight,
  TrendingDown,
  ArrowUpRight,
  ArrowDownRight,
  Plus,
  X,
  CheckCircle2
} from 'lucide-react';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  AreaChart,
  Area
} from 'recharts';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';
import { Link } from 'react-router-dom';

export default function Dashboard() {
  const { sales, products, machines, expenses, addSale, loading } = useData();
  const [chartPeriod, setChartPeriod] = React.useState<'7d' | '30d' | '12m'>('7d');
  const [selectedDate, setSelectedDate] = React.useState(new Date().toLocaleDateString('en-CA'));
  const [showManualModal, setShowManualModal] = React.useState(false);
  
  // Manual Entry Form State
  const [manualAmount, setManualAmount] = React.useState('');
  const [manualMethod, setManualMethod] = React.useState<'cash' | 'debit' | 'credit'>('cash');
  const [manualMachine, setManualMachine] = React.useState('');
  const [isSaving, setIsSaving] = React.useState(false);

  React.useEffect(() => {
    if (machines.length > 0 && !manualMachine) {
      setManualMachine(machines[0].id);
    }
  }, [machines]);

  const stats = useMemo(() => {
    if (loading) return null;
    
    const [y, m, d] = selectedDate.split('-').map(Number);
    const filterDate = new Date(y, m - 1, d, 12, 0, 0);
    const filterMonth = filterDate.getMonth();
    const filterYear = filterDate.getFullYear();

    const selectedDaySales = sales.filter(s => {
      const sDate = new Date(s.date);
      return sDate.toLocaleDateString('en-CA') === selectedDate;
    });

    const monthSales = sales.filter(s => {
      const sDate = new Date(s.date);
      return sDate.getMonth() === filterMonth && sDate.getFullYear() === filterYear;
    });

    const selectedDayExpenses = expenses.filter(e => {
      const eDate = new Date(e.date);
      return eDate.toLocaleDateString('en-CA') === selectedDate;
    });

    const monthExpenses = expenses.filter(e => {
      const eDate = new Date(e.date);
      return eDate.getMonth() === filterMonth && eDate.getFullYear() === filterYear;
    });
    
    const dayNetSales = selectedDaySales.reduce((acc, s) => acc + s.netTotal, 0);
    const monthNetSales = monthSales.reduce((acc, s) => acc + s.netTotal, 0);

    const dayExpensesTotal = selectedDayExpenses.reduce((acc, e) => acc + e.amount, 0);
    const monthExpensesTotal = monthExpenses.reduce((acc, e) => acc + e.amount, 0);
    
    const calculateGrossProfit = (salesList: typeof sales) => {
      return salesList.reduce((acc, s) => {
        const costs = s.items.reduce((itemAcc, item) => {
          const prod = products.find(p => p.id === item.productId);
          return itemAcc + (prod?.costPrice || 0) * item.quantity;
        }, 0);
        return acc + (s.netTotal - costs);
      }, 0);
    };

    const dayGrossProfit = calculateGrossProfit(selectedDaySales);
    const monthGrossProfit = calculateGrossProfit(monthSales);

    const dayNetProfit = dayGrossProfit - dayExpensesTotal;
    const monthNetProfit = monthGrossProfit - monthExpensesTotal;

    const lowStockCount = products.filter(p => p.stock <= p.minStock).length;
    const totalInventoryValue = products.reduce((acc, p) => acc + (p.stock * p.costPrice), 0);
    
    return {
      dayNetSales,
      monthNetSales,
      dayExpensesTotal,
      monthExpensesTotal,
      dayNetProfit,
      monthNetProfit,
      daySalesCount: selectedDaySales.length,
      lowStockCount,
      totalInventoryValue
    };
  }, [sales, products, expenses, loading, selectedDate]);

  const salesData = useMemo(() => {
    if (loading) return [];
    
    if (chartPeriod === '12m') {
      const months = Array.from({ length: 12 }, (_, i) => {
        const [y, m_idx, d_val] = selectedDate.split('-').map(Number);
        const d = new Date(y, m_idx - 1, d_val, 12, 0, 0);
        d.setMonth(d.getMonth() - (11 - i));
        return {
          month: d.getMonth(),
          year: d.getFullYear(),
          label: d.toLocaleDateString('pt-BR', { month: 'short' }).toUpperCase()
        };
      });

      return months.map(m => {
        const monthSales = sales.filter(s => {
          const sDate = new Date(s.date);
          return sDate.getMonth() === m.month && sDate.getFullYear() === m.year;
        });
        return {
          date: m.label,
          vendas: monthSales.reduce((acc, s) => acc + s.netTotal, 0)
        };
      });
    }

    const daysToGenerate = chartPeriod === '7d' ? 7 : 30;
    
    const labels = Array.from({ length: daysToGenerate }, (_, i) => {
      const [y, m_idx, d_val] = selectedDate.split('-').map(Number);
      const d = new Date(y, m_idx - 1, d_val, 12, 0, 0);
      d.setDate(d.getDate() - (daysToGenerate - 1 - i));
      return d.toLocaleDateString('en-CA');
    });

    return labels.map(dateStr => {
      const daySales = sales.filter(s => new Date(s.date).toLocaleDateString('en-CA') === dateStr);
      return {
        date: dateStr.split('-').slice(1).reverse().join('/'), // DD/MM
        vendas: daySales.reduce((acc, s) => acc + s.netTotal, 0)
      };
    });
  }, [sales, loading, chartPeriod, selectedDate]);

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualAmount || isSaving) return;

    setIsSaving(true);
    try {
      let amount = parseFloat(manualAmount.replace(',', '.'));
      if (isNaN(amount)) {
        alert('Por favor, insira um valor válido.');
        setIsSaving(false);
        return;
      }

      const machine = machines.find(m => m.id === manualMachine);
      
      let netTotal = amount;
      if (manualMethod !== 'cash' && machine) {
        const fee = manualMethod === 'credit' ? machine.creditFee : machine.debitFee;
        netTotal = amount * (1 - fee / 100);
      }

      const [year, month, day] = selectedDate.split('-').map(Number);
      const now = new Date();
      const saleDate = new Date(year, month - 1, day, now.getHours(), now.getMinutes(), now.getSeconds());

      const sale = {
        id: Math.random().toString(36).substr(2, 9),
        date: saleDate.toISOString(),
        items: [{
          productId: 'manual',
          name: 'Lançamento Manual',
          quantity: 1,
          price: amount
        }],
        total: amount,
        paymentMethod: manualMethod,
        machineId: manualMethod !== 'cash' ? manualMachine : undefined,
        netTotal
      };

      await addSale(sale as any);
      setShowManualModal(false);
      setManualAmount('');
    } catch (error) {
      console.error(error);
      alert('Erro ao salvar lançamento manual.');
    } finally {
      setIsSaving(false);
    }
  };

  if (loading || !stats) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-pink-50">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-pink-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-pink-600 font-bold animate-pulse">Carregando seus números da sorte...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      <header className="flex flex-col xl:flex-row justify-between items-start xl:items-end gap-6">
        <div>
          <h1 className="text-4xl font-black text-gray-900 tracking-tight">Oii, Gih! 👋</h1>
          <p className="text-gray-500 mt-1 font-medium italic">Confira como estão as doçuras e os lucros de hoje.</p>
        </div>
        
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 w-full xl:w-auto">
          <button
            onClick={() => setShowManualModal(true)}
            className="px-6 py-3 bg-white border-2 border-pink-500 text-pink-600 rounded-2xl font-black text-[10px] tracking-widest uppercase hover:bg-pink-500 hover:text-white transition-all shadow-md shadow-pink-100 flex items-center justify-center gap-2 group"
          >
            <Plus size={16} className="group-hover:rotate-90 transition-transform" />
            Lançamento Manual
          </button>

          {/* Period Selector in Header */}
          <div className="bg-white p-1 rounded-2xl border border-pink-100 shadow-sm flex shrink-0">
            {[
              { id: '7d', label: '7 DIAS' },
              { id: '30d', label: '30 DIAS' },
              { id: '12m', label: '12 MESES' }
            ].map((p) => (
              <button
                key={p.id}
                onClick={() => setChartPeriod(p.id as any)}
                className={cn(
                  "flex-1 px-4 sm:px-6 py-2.5 rounded-xl text-[10px] font-black tracking-widest transition-all",
                  chartPeriod === p.id 
                    ? "bg-pink-500 text-white shadow-lg shadow-pink-100" 
                    : "text-gray-400 hover:text-gray-600"
                )}
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="bg-white px-5 py-3 rounded-2xl border border-pink-100 shadow-sm shadow-pink-50 flex items-center justify-center gap-3 text-sm font-bold text-gray-600 whitespace-nowrap relative group shrink-0">
            <Calendar size={20} className="text-pink-500" />
            <input 
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="bg-transparent outline-none cursor-pointer focus:text-pink-600 transition-colors"
            />
            {selectedDate !== new Date().toLocaleDateString('en-CA') && (
              <button 
                onClick={() => setSelectedDate(new Date().toLocaleDateString('en-CA'))}
                className="ml-2 px-2 py-0.5 bg-pink-100 text-pink-600 rounded-md text-[10px] font-black hover:bg-pink-500 hover:text-white transition-all uppercase tracking-wider"
              >
                Hoje
              </button>
            )}
            {selectedDate === new Date().toLocaleDateString('en-CA') && (
              <div className="flex items-center gap-1.5 ml-2">
                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse shadow-sm shadow-green-200" />
                <span className="text-[10px] text-green-600 font-black uppercase tracking-widest">Live</span>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Quick Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Hoje */}
        <div className="bg-white p-6 rounded-[2rem] border border-gray-100 shadow-sm hover:shadow-xl hover:shadow-green-100/50 transition-all group relative overflow-hidden">
          <div className="absolute -right-4 -top-4 w-24 h-24 bg-green-50 rounded-full group-hover:scale-150 transition-transform duration-700" />
          <div className="relative">
            <div className="w-12 h-12 bg-green-100 rounded-2xl flex items-center justify-center text-green-600 mb-4">
              <TrendingUp size={24} />
            </div>
            <p className="text-[10px] font-black text-gray-400 uppercase tracking-[2px]">Vendas no Dia (Líquido)</p>
            <h3 className="text-3xl font-black text-gray-900 mt-1">R$ {stats.dayNetSales.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</h3>
            <div className="mt-2 flex items-center justify-between">
               <span className="px-2 py-0.5 bg-green-50 text-green-600 text-[10px] font-black rounded-full ring-1 ring-green-100 uppercase">
                 {stats.daySalesCount} PEDIDOS
               </span>
               <span className={cn(
                 "text-[10px] font-black uppercase tracking-wider",
                 stats.dayNetProfit >= 0 ? "text-green-600" : "text-red-500"
               )}>LUCRO REAL: R$ {stats.dayNetProfit.toFixed(2)}</span>
            </div>
          </div>
        </div>

        {/* Mês Líquido */}
        <div className="bg-white p-6 rounded-[2rem] border border-gray-100 shadow-sm hover:shadow-xl hover:shadow-blue-100/50 transition-all group relative overflow-hidden">
          <div className="absolute -right-4 -top-4 w-24 h-24 bg-blue-50 rounded-full group-hover:scale-150 transition-transform duration-700" />
          <div className="relative">
            <div className="w-12 h-12 bg-blue-100 rounded-2xl flex items-center justify-center text-blue-600 mb-4">
              <TrendingUp size={24} />
            </div>
            <p className="text-[10px] font-black text-gray-400 uppercase tracking-[2px]">Faturamento Período</p>
            <h3 className="text-3xl font-black text-gray-900 mt-1">R$ {stats.monthNetSales.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</h3>
            <div className={cn(
              "mt-2 flex items-center gap-2 font-black text-[10px] uppercase tracking-widest",
              stats.monthNetProfit >= 0 ? "text-blue-600" : "text-red-500"
            )}>
              {stats.monthNetProfit >= 0 ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
              <span>LUCRO LÍQUIDO: R$ {stats.monthNetProfit.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
            </div>
          </div>
        </div>

        {/* Estoque Crítico */}
        <div className="bg-white p-6 rounded-[2rem] border border-gray-100 shadow-sm hover:shadow-xl hover:shadow-amber-100/50 transition-all group relative overflow-hidden">
          <div className="absolute -right-4 -top-4 w-24 h-24 bg-amber-50 rounded-full group-hover:scale-150 transition-transform duration-700" />
          <div className="relative">
            <div className="w-12 h-12 bg-amber-100 rounded-2xl flex items-center justify-center text-amber-600 mb-4">
              <AlertCircle size={24} />
            </div>
            <p className="text-[10px] font-black text-gray-400 uppercase tracking-[2px]">Doces Acabando</p>
            <h3 className={cn(
              "text-3xl font-black mt-1",
              stats.lowStockCount > 0 ? "text-red-500" : "text-gray-900"
            )}>
              {stats.lowStockCount} sabores
            </h3>
            <Link to="/inventory" className="mt-2 flex items-center gap-1 text-amber-600 font-bold text-[10px] hover:underline decoration-2 tracking-wider">
              <span>REPOR AGORA</span>
              <ChevronRight size={12} />
            </Link>
          </div>
        </div>

        {/* Valor em Estoque */}
        <div className="bg-white p-6 rounded-[2rem] border border-gray-100 shadow-sm hover:shadow-xl hover:shadow-pink-100/50 transition-all group relative overflow-hidden">
          <div className="absolute -right-4 -top-4 w-24 h-24 bg-pink-50 rounded-full group-hover:scale-150 transition-transform duration-700" />
          <div className="relative">
            <div className="w-12 h-12 bg-pink-100 rounded-2xl flex items-center justify-center text-pink-600 mb-4">
              <Package size={24} />
            </div>
            <p className="text-[10px] font-black text-gray-400 uppercase tracking-[2px]">Capital em Estoque</p>
            <h3 className="text-3xl font-black text-gray-900 mt-1">R$ {stats.totalInventoryValue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</h3>
            <p className="text-[10px] text-gray-500 mt-2 font-bold italic tracking-tight">Valor total investido em doces</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Chart Section */}
        <div className="lg:col-span-2 bg-white p-8 rounded-[2.5rem] border border-gray-100 shadow-xl overflow-hidden min-h-[400px]">
          <div className="flex flex-col md:flex-row md:items-center justify-between mb-10 gap-4">
            <div>
              <h3 className="text-2xl font-black text-gray-900 tracking-tight">Fluxo de Caixa</h3>
              <p className="text-sm text-gray-400 font-medium italic">
                {chartPeriod === '7d' ? 'Vendas líquidas dos últimos 7 dias' : 
                 chartPeriod === '30d' ? 'Vendas líquidas dos últimos 30 dias' : 
                 'Faturamento mensal do último ano'}
              </p>
            </div>
            <div className="flex items-center gap-3 bg-pink-50 px-4 py-2 rounded-xl text-[10px] font-black text-pink-600 ring-1 ring-pink-100">
              <TrendingUp size={16} />
              {chartPeriod === '12m' ? 'HISTÓRICO ANUAL' : 'TENDÊNCIA DE VENDAS'}
            </div>
          </div>
          
          <div className="h-[280px] sm:h-[320px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={salesData} margin={{ top: 10, right: 0, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#ec4899" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#ec4899" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="5 5" vertical={false} stroke="#f3f4f6" />
                <XAxis 
                  dataKey="date" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fontSize: 9, fontWeight: '800', fill: '#9ca3af' }}
                  dy={10}
                />
                <YAxis 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fontSize: 9, fontWeight: '800', fill: '#9ca3af' }}
                  tickFormatter={(val) => `R$${val}`}
                />
                <Tooltip 
                  cursor={{ stroke: '#ec4899', strokeWidth: 2, strokeDasharray: '5 5' }}
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      return (
                        <div className="bg-white p-4 rounded-2xl shadow-2xl border border-pink-50">
                          <p className="text-[10px] font-black text-gray-400 uppercase mb-1">{payload[0].payload.date}</p>
                          <p className="text-lg font-black text-pink-600">
                            R$ {Number(payload[0].value).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                          </p>
                          <p className="text-[9px] font-bold text-gray-400 italic">Líquido na conta</p>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Area 
                  type="monotone" 
                  dataKey="vendas" 
                  stroke="#ec4899" 
                  strokeWidth={5} 
                  fillOpacity={1} 
                  fill="url(#colorSales)" 
                  animationDuration={2000}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Recent Activity */}
        <div className="bg-white p-8 rounded-[2.5rem] border border-gray-100 shadow-xl flex flex-col min-h-[400px]">
          <div className="flex items-center justify-between mb-8">
            <h3 className="text-2xl font-black text-gray-900 tracking-tight">Últimas Vendas</h3>
          </div>
          
          <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar space-y-4">
            {sales.slice(0, 10).map((sale) => (
              <div key={sale.id} className="flex items-center gap-4 bg-gray-50/50 p-4 rounded-2xl border border-transparent hover:border-pink-200 hover:bg-white transition-all cursor-default group">
                <div className={cn(
                  "w-12 h-12 rounded-[1.25rem] flex items-center justify-center shrink-0 shadow-sm transition-transform group-hover:scale-110",
                  sale.paymentMethod === 'cash' ? "bg-green-100 text-green-600" : "bg-purple-100 text-purple-600"
                )}>
                  {sale.paymentMethod === 'cash' ? <Banknote size={24} /> : <CreditCard size={24} />}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-black text-sm text-gray-800 truncate uppercase tracking-tight">
                    {sale.items.length} {sale.items.length === 1 ? 'Delícia' : 'Delícias'}
                  </p>
                  <p className="text-[10px] text-gray-400 font-black uppercase tracking-wider">
                    {new Date(sale.date).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })} • {sale.paymentMethod === 'cash' ? 'DINHEIRO' : 'CARTÃO'}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-base font-black text-pink-600">
                    R$ {sale.netTotal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </p>
                  {sale.total !== sale.netTotal && (
                    <p className="text-[10px] text-gray-300 line-through font-bold">R$ {sale.total.toFixed(2)}</p>
                  )}
                </div>
              </div>
            ))}
            {sales.length === 0 && (
              <div className="h-full flex flex-col items-center justify-center text-gray-300 italic text-center py-20">
                <Package size={48} className="mb-4 opacity-20" />
                <p className="font-bold">Nenhuma venda nesta data.<br/>Bora adoçar o mundo!</p>
              </div>
            )}
          </div>
          
          <Link to="/pos" className="mt-6 w-full py-4 bg-pink-500 text-white rounded-2xl font-black text-sm shadow-lg shadow-pink-100 hover:bg-pink-600 hover:scale-[1.02] active:scale-95 transition-all text-center uppercase tracking-widest">
            Nova Venda
          </Link>
        </div>
      </div>

      {/* Manual Entry Modal */}
      <AnimatePresence>
        {showManualModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowManualModal(false)}
              className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="bg-white w-full max-w-md rounded-[2.5rem] shadow-2xl relative z-10 overflow-hidden border border-pink-50"
            >
              <div className="p-8">
                <div className="flex items-center justify-between mb-8">
                  <div>
                    <h2 className="text-2xl font-black text-gray-900 tracking-tight">Lançamento Rápido</h2>
                    <p className="text-xs text-gray-400 font-bold uppercase tracking-widest mt-1">Registrar valor manualmente</p>
                  </div>
                  <button 
                    onClick={() => setShowManualModal(false)}
                    className="w-10 h-10 bg-gray-50 rounded-xl flex items-center justify-center text-gray-400 hover:bg-pink-50 hover:text-pink-500 transition-all"
                  >
                    <X size={20} />
                  </button>
                </div>

                <form onSubmit={handleManualSubmit} className="space-y-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Valor Total (Bruto)</label>
                    <div className="relative">
                      <span className="absolute left-6 top-1/2 -translate-y-1/2 font-black text-pink-500">R$</span>
                      <input
                        autoFocus
                        type="text"
                        value={manualAmount}
                        onChange={(e) => setManualAmount(e.target.value.replace(/[^-0-9,.]/g, ''))}
                        className="w-full bg-gray-50 border-2 border-transparent focus:border-pink-500 focus:bg-white rounded-2xl py-4 pl-14 pr-6 text-xl font-black outline-none transition-all"
                        placeholder="0,00"
                        required
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Forma de Pagamento</label>
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { id: 'cash', label: 'DINHEIRO', icon: Banknote },
                        { id: 'debit', label: 'DÉBITO', icon: CreditCard },
                        { id: 'credit', label: 'CRÉDITO', icon: CreditCard }
                      ].map((method) => (
                        <button
                          key={method.id}
                          type="button"
                          onClick={() => setManualMethod(method.id as any)}
                          className={cn(
                            "flex flex-col items-center gap-2 p-4 rounded-2xl border-2 transition-all",
                            manualMethod === method.id
                              ? "border-pink-500 bg-pink-50 text-pink-600"
                              : "border-gray-50 bg-gray-50 text-gray-400 hover:border-gray-100"
                          )}
                        >
                          <method.icon size={20} />
                          <span className="text-[9px] font-black tracking-widest">{method.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {manualMethod !== 'cash' && (
                    <div className="space-y-2 animate-in slide-in-from-top-2 duration-300">
                      <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Escolher Maquininha</label>
                      <select
                        value={manualMachine}
                        onChange={(e) => setManualMachine(e.target.value)}
                        className="w-full bg-gray-50 border-2 border-transparent focus:border-pink-500 focus:bg-white rounded-2xl py-4 px-6 text-sm font-bold outline-none transition-all appearance-none"
                      >
                        {machines.map(m => (
                          <option key={m.id} value={m.id}>{m.name}</option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div className="pt-4">
                    <button
                      type="submit"
                      disabled={!manualAmount || isSaving}
                      className="w-full py-4 bg-pink-500 text-white rounded-2xl font-black text-sm uppercase tracking-widest shadow-lg shadow-pink-100 hover:bg-pink-600 disabled:opacity-50 disabled:grayscale transition-all flex items-center justify-center gap-2"
                    >
                      {isSaving ? (
                        <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      ) : (
                        <>
                          <CheckCircle2 size={20} />
                          Confirmar Lançamento
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
