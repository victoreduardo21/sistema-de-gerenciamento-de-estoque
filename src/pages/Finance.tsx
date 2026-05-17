import React, { useMemo, useState } from 'react';
import { useData } from '../hooks/useData';
import { 
  Wallet, 
  TrendingUp, 
  TrendingDown, 
  Plus, 
  Minus,
  X,
  CheckCircle2,
  Calendar,
  Search,
  Trash2,
  DollarSign,
  ArrowUpRight,
  ArrowDownRight
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';
import { Expense } from '../types';

export default function Finance() {
  const { sales, expenses, addExpense, deleteExpense, loading } = useData();
  const [showExpenseModal, setShowExpenseModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Expense Form State
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('Geral');
  const [date, setDate] = useState(new Date().toLocaleDateString('en-CA'));
  const [isSaving, setIsSaving] = useState(false);

  const categories = ['Geral', 'Ingredientes', 'Embalagens', 'Limpeza', 'Marketing', 'Infraestrutura', 'Outros'];

  const combinedTransactions = useMemo(() => {
    const saleTransactions = sales.map(s => ({
      id: s.id,
      description: `Venda - ${s.items.length} ${s.items.length === 1 ? 'item' : 'itens'}`,
      amount: s.netTotal,
      date: s.date,
      type: 'income' as const,
      paymentMethod: s.paymentMethod
    }));

    const expenseTransactions = expenses.map(e => ({
      id: e.id,
      description: e.description,
      amount: e.amount,
      date: e.date,
      type: 'expense' as const,
      category: e.category
    }));

    return [...saleTransactions, ...expenseTransactions].sort((a, b) => 
      new Date(b.date).getTime() - new Date(a.date).getTime()
    );
  }, [sales, expenses]);

  const filteredTransactions = useMemo(() => {
    return combinedTransactions.filter(t => 
      t.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (t.category && t.category.toLowerCase().includes(searchTerm.toLowerCase()))
    );
  }, [combinedTransactions, searchTerm]);

  const stats = useMemo(() => {
    const totalIncome = sales.reduce((acc, s) => acc + s.netTotal, 0);
    const totalExpenses = expenses.reduce((acc, e) => acc + e.amount, 0);
    const balance = totalIncome - totalExpenses;

    return { totalIncome, totalExpenses, balance };
  }, [sales, expenses]);

  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!description || !amount || isSaving) return;

    setIsSaving(true);
    try {
      const expenseAmount = parseFloat(amount.replace(',', '.'));
      const [year, month, day] = date.split('-').map(Number);
      const now = new Date();
      const expenseDate = new Date(year, month - 1, day, now.getHours(), now.getMinutes(), now.getSeconds());
      
      const newExpense: Expense = {
        id: Math.random().toString(36).substr(2, 9),
        description,
        amount: expenseAmount,
        category,
        date: expenseDate.toISOString()
      };

      await addExpense(newExpense);
      setShowExpenseModal(false);
      resetForm();
    } catch (error) {
      console.error(error);
      alert('Erro ao salvar despesa.');
    } finally {
      setIsSaving(false);
    }
  };

  const resetForm = () => {
    setDescription('');
    setAmount('');
    setCategory('Geral');
    setDate(new Date().toLocaleDateString('en-CA'));
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-pink-50">
        <div className="w-12 h-12 border-4 border-pink-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      <header className="flex flex-col xl:flex-row justify-between items-start xl:items-end gap-6">
        <div>
          <h1 className="text-4xl font-black text-gray-900 tracking-tight flex items-center gap-4">
            Financeiro <Wallet className="text-pink-500" size={32} />
          </h1>
          <p className="text-gray-500 mt-1 font-medium italic">Gestão completa de entradas e saídas.</p>
        </div>
        
        <button
          onClick={() => setShowExpenseModal(true)}
          className="px-8 py-4 bg-red-500 text-white rounded-2xl font-black text-sm tracking-widest uppercase hover:bg-red-600 transition-all shadow-xl shadow-red-100 flex items-center justify-center gap-3 group active:scale-95"
        >
          <Minus size={20} className="group-hover:scale-125 transition-transform" />
          Registrar Despesa
        </button>
      </header>

      {/* Financial Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-8 rounded-[2.5rem] border border-gray-100 shadow-xl overflow-hidden relative group">
          <div className="absolute -right-4 -top-4 w-24 h-24 bg-green-50 rounded-full group-hover:scale-110 transition-transform" />
          <div className="relative">
            <div className="w-12 h-12 bg-green-100 rounded-2xl flex items-center justify-center text-green-600 mb-6">
              <TrendingUp size={24} />
            </div>
            <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Total de Entradas</p>
            <h3 className="text-3xl font-black text-green-600 mt-2">R$ {stats.totalIncome.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</h3>
          </div>
        </div>

        <div className="bg-white p-8 rounded-[2.5rem] border border-gray-100 shadow-xl overflow-hidden relative group">
          <div className="absolute -right-4 -top-4 w-24 h-24 bg-red-50 rounded-full group-hover:scale-110 transition-transform" />
          <div className="relative">
            <div className="w-12 h-12 bg-red-100 rounded-2xl flex items-center justify-center text-red-600 mb-6">
              <TrendingDown size={24} />
            </div>
            <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Total de Saídas</p>
            <h3 className="text-3xl font-black text-red-600 mt-2">R$ {stats.totalExpenses.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</h3>
          </div>
        </div>

        <div className={cn(
          "p-8 rounded-[2.5rem] border shadow-2xl overflow-hidden relative group transition-all",
          stats.balance >= 0 ? "bg-white border-pink-100" : "bg-red-50 border-red-100"
        )}>
           <div className="absolute -right-4 -top-4 w-24 h-24 bg-pink-50 rounded-full group-hover:scale-110 transition-transform opacity-50" />
           <div className="relative">
            <div className={cn(
              "w-12 h-12 rounded-2xl flex items-center justify-center mb-6 shadow-sm",
              stats.balance >= 0 ? "bg-pink-500 text-white" : "bg-red-600 text-white"
            )}>
              <DollarSign size={24} />
            </div>
            <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Saldo Atual</p>
            <h3 className={cn(
              "text-3xl font-black mt-2",
              stats.balance >= 0 ? "text-gray-900" : "text-red-600"
            )}>R$ {stats.balance.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</h3>
          </div>
        </div>
      </div>

      {/* Search and List */}
      <div className="bg-white rounded-[2.5rem] border border-gray-100 shadow-xl overflow-hidden flex flex-col">
        <div className="p-8 border-b border-gray-50 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <h3 className="text-2xl font-black text-gray-900 tracking-tight">Movimentações</h3>
          <div className="relative w-full md:w-80">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input
              type="text"
              placeholder="Buscar histórico..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-12 pr-6 py-4 bg-gray-50 border-2 border-transparent focus:border-pink-500 focus:bg-white rounded-2xl outline-none font-medium transition-all"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50/50">
                <th className="px-8 py-5 text-[10px] font-black text-gray-400 uppercase tracking-[2px]">Data/Hora</th>
                <th className="px-8 py-5 text-[10px] font-black text-gray-400 uppercase tracking-[2px]">Descrição</th>
                <th className="px-8 py-5 text-[10px] font-black text-gray-400 uppercase tracking-[2px]">Categoria</th>
                <th className="px-8 py-5 text-[10px] font-black text-gray-400 uppercase tracking-[2px]">Valor</th>
                <th className="px-8 py-5 text-[10px] font-black text-gray-400 uppercase tracking-[2px]">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {filteredTransactions.map((tx) => (
                <tr key={tx.id} className="hover:bg-pink-50/10 transition-colors group">
                  <td className="px-8 py-6">
                    <p className="font-black text-sm text-gray-800">
                      {new Date(tx.date).toLocaleDateString('pt-BR')}
                    </p>
                    <p className="text-[10px] text-gray-400 font-bold uppercase">
                      {new Date(tx.date).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </td>
                  <td className="px-8 py-6">
                    <div className="flex items-center gap-3">
                      <div className={cn(
                        "w-8 h-8 rounded-lg flex items-center justify-center shrink-0 shadow-sm",
                        tx.type === 'income' ? "bg-green-100 text-green-600" : "bg-red-100 text-red-600"
                      )}>
                        {tx.type === 'income' ? <ArrowUpRight size={16} /> : <ArrowDownRight size={16} />}
                      </div>
                      <p className="font-bold text-gray-700">{tx.description}</p>
                    </div>
                  </td>
                  <td className="px-8 py-6">
                    <span className={cn(
                      "px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider",
                      tx.type === 'income' ? "bg-green-50 text-green-600" : "bg-gray-100 text-gray-600"
                    )}>
                      {tx.type === 'income' ? (tx as any).paymentMethod : (tx as any).category || 'Geral'}
                    </span>
                  </td>
                  <td className="px-8 py-6">
                    <p className={cn(
                      "text-base font-black",
                      tx.type === 'income' ? "text-green-600" : "text-red-600"
                    )}>
                      {tx.type === 'income' ? '+' : '-'} R$ {tx.amount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </p>
                  </td>
                  <td className="px-8 py-6">
                    {tx.type === 'expense' && (
                      <button
                        onClick={() => {
                          if (confirm('Deseja realmente excluir esta despesa?')) {
                            deleteExpense(tx.id);
                          }
                        }}
                        className="w-10 h-10 bg-gray-50 rounded-xl flex items-center justify-center text-gray-400 hover:bg-red-50 hover:text-red-500 transition-all opacity-0 group-hover:opacity-100 shadow-sm"
                      >
                        <Trash2 size={18} />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filteredTransactions.length === 0 && (
            <div className="py-20 flex flex-col items-center justify-center text-gray-300 italic">
              <Wallet size={64} className="mb-4 opacity-10" />
              <p className="font-bold text-lg">Nenhum registro financeiro encontrado.</p>
            </div>
          )}
        </div>
      </div>

      {/* Add Expense Modal */}
      <AnimatePresence>
        {showExpenseModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowExpenseModal(false)}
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
                    <h2 className="text-2xl font-black text-gray-900 tracking-tight">Nova Despesa</h2>
                    <p className="text-xs text-gray-400 font-bold uppercase tracking-widest mt-1">Registre uma saída financeira</p>
                  </div>
                  <button 
                    onClick={() => setShowExpenseModal(false)}
                    className="w-10 h-10 bg-gray-50 rounded-xl flex items-center justify-center text-gray-400 hover:bg-pink-50 hover:text-pink-500 transition-all"
                  >
                    <X size={20} />
                  </button>
                </div>

                <form onSubmit={handleAddExpense} className="space-y-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Descrição</label>
                    <input
                      required
                      autoFocus
                      type="text"
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      className="w-full bg-gray-50 border-2 border-transparent focus:border-red-500 focus:bg-white rounded-2xl py-4 px-6 text-sm font-bold outline-none transition-all"
                      placeholder="Ex: Compra de Chocolate"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Valor (R$)</label>
                      <input
                        required
                        type="text"
                        value={amount}
                        onChange={(e) => setAmount(e.target.value.replace(/[^-0-9,.]/g, ''))}
                        className="w-full bg-gray-50 border-2 border-transparent focus:border-red-500 focus:bg-white rounded-2xl py-4 px-6 text-sm font-black outline-none transition-all"
                        placeholder="0,00"
                      />
                    </div>
                    <div className="space-y-2">
                       <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Data</label>
                       <input
                        required
                        type="date"
                        value={date}
                        onChange={(e) => setDate(e.target.value)}
                        className="w-full bg-gray-50 border-2 border-transparent focus:border-red-500 focus:bg-white rounded-2xl py-4 px-6 text-sm font-bold outline-none transition-all"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Categoria</label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-full bg-gray-50 border-2 border-transparent focus:border-red-500 focus:bg-white rounded-2xl py-4 px-6 text-sm font-bold outline-none transition-all appearance-none"
                    >
                      {categories.map(c => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>

                  <div className="pt-4">
                    <button
                      type="submit"
                      disabled={isSaving}
                      className="w-full py-5 bg-red-500 text-white rounded-2xl font-black text-sm uppercase tracking-widest shadow-lg shadow-red-100 hover:bg-red-600 disabled:opacity-50 disabled:grayscale transition-all flex items-center justify-center gap-3"
                    >
                      {isSaving ? (
                        <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      ) : (
                        <>
                          <CheckCircle2 size={20} />
                          Confirmar Pagamento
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
