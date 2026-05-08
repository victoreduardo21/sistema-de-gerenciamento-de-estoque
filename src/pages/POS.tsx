import React, { useState, useMemo, useEffect } from 'react';
import { useData } from '../hooks/useData';
import { 
  ShoppingCart, 
  Search, 
  Plus, 
  Minus, 
  Trash2, 
  CreditCard, 
  Banknote,
  CheckCircle2,
  Candy
} from 'lucide-react';
import { Product, PaymentMethod, SaleItem, Sale } from '../types';
import { cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';

export default function POS() {
  const { products, machines, addSale, loading } = useData();
  const [searchTerm, setSearchTerm] = useState('');
  const [cart, setCart] = useState<SaleItem[]>(() => {
    const saved = localStorage.getItem('gihcake_cart');
    return saved ? JSON.parse(saved) : [];
  });
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [selectedMachineId, setSelectedMachineId] = useState<string>('');
  const [activeTab, setActiveTab] = useState<'products' | 'cart'>('products');
  const [showSuccess, setShowSuccess] = useState(false);

  useEffect(() => {
    localStorage.setItem('gihcake_cart', JSON.stringify(cart));
  }, [cart]);

  const total = useMemo(() => {
    if (!cart || cart.length === 0) return 0;
    return cart.reduce((acc, item) => {
      const product = products.find(p => p.id === item.productId);
      const currentPrice = product?.price ?? item.price ?? 0;
      return acc + (currentPrice * item.quantity);
    }, 0);
  }, [cart, products]);

  const selectedMachine = useMemo(() => 
    machines.find(m => m.id === selectedMachineId), 
  [machines, selectedMachineId]);

  const netTotal = useMemo(() => {
    if (!total) return 0;
    if (paymentMethod === 'cash') return total;
    if (!selectedMachine) return total;
    const fee = paymentMethod === 'credit' ? selectedMachine.creditFee : selectedMachine.debitFee;
    return total * (1 - fee / 100);
  }, [total, paymentMethod, selectedMachine]);

  useEffect(() => {
    if (!selectedMachineId && machines.length > 0) {
      setSelectedMachineId(machines[0].id);
    }
  }, [machines, selectedMachineId]);

  const cartItemCount = useMemo(() => cart.reduce((acc, item) => acc + item.quantity, 0), [cart]);

  if (loading) {
     return <div className="flex items-center justify-center h-64 text-pink-500 font-bold">Iniciando sistema de vendas...</div>;
  }

  const filteredProducts = products.filter(p => 
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) && p.stock > 0
  );

  const addToCart = (product: Product) => {
    setCart(prev => {
      const existing = prev.find(item => item.productId === product.id);
      if (existing) {
        return prev.map(item => 
          item.productId === product.id 
            ? { ...item, quantity: Math.min(item.quantity + 1, product.stock) } 
            : item
        );
      }
      return [...prev, { 
        productId: product.id, 
        name: product.name, 
        price: Number(product.price) || 0, 
        quantity: 1 
      }];
    });
  };

  const updateQuantity = (productId: string, delta: number) => {
    setCart(prev => prev.map(item => {
      if (item.productId === productId) {
        const product = products.find(p => p.id === productId);
        const maxStock = product?.stock || 0;
        const newQty = Math.max(1, Math.min(item.quantity + delta, maxStock));
        return { ...item, quantity: newQty };
      }
      return item;
    }));
  };

  const removeFromCart = (productId: string) => {
    setCart(prev => prev.filter(item => item.productId !== productId));
  };

  const handleFinalize = async () => {
    if (cart.length === 0) return;
    
    try {
      const sale: Sale = {
        id: Math.random().toString(36).substr(2, 9),
        date: new Date().toISOString(),
        items: [...cart],
        total,
        paymentMethod,
        machineId: paymentMethod !== 'cash' ? selectedMachineId : undefined,
        netTotal
      };

      await addSale(sale);
      setCart([]);
      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 3000);
    } catch (error) {
      console.error("Erro ao finalizar venda:", error);
      alert("Houve um erro ao salvar a venda. Por favor, tente novamente.");
    }
  };

  return (
    <div className="flex flex-col lg:flex-row h-[calc(100vh-180px)] lg:h-full gap-8 animate-in fade-in duration-500 overflow-hidden">
      {/* Mobile Tabs */}
      <div className="lg:hidden flex bg-white p-1 rounded-2xl border border-gray-100 shadow-sm mb-4 shrink-0">
        <button
          onClick={() => setActiveTab('products')}
          className={cn(
            "flex-1 flex items-center justify-center gap-2 py-3 rounded-xl font-bold transition-all",
            activeTab === 'products' ? "bg-pink-500 text-white shadow-lg shadow-pink-100" : "text-gray-400"
          )}
        >
          <Candy size={20} />
          Produtos
        </button>
        <button
          onClick={() => setActiveTab('cart')}
          className={cn(
            "flex-1 flex items-center justify-center gap-2 py-3 rounded-xl font-bold transition-all relative overflow-hidden",
            activeTab === 'cart' ? "bg-pink-500 text-white shadow-lg shadow-pink-100" : "text-gray-400"
          )}
        >
          <ShoppingCart size={20} />
          Carrinho
          {cartItemCount > 0 && (
            <span className={cn(
              "absolute top-2 right-2 w-5 h-5 rounded-full text-[10px] flex items-center justify-center font-black",
              activeTab === 'cart' ? "bg-white text-pink-500" : "bg-pink-500 text-white"
            )}>
              {cartItemCount}
            </span>
          )}
        </button>
      </div>

      {/* Product Selection */}
      <div className={cn(
        "flex-1 flex flex-col gap-6 overflow-hidden transition-all duration-300",
        activeTab === 'cart' && "hidden lg:flex"
      )}>
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <h1 className="text-2xl font-bold text-gray-900 hidden sm:block">Nova Venda</h1>
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input
              type="text"
              placeholder="Buscar doce..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-12 pr-4 py-3 sm:py-2 bg-white border border-gray-200 rounded-2xl focus:ring-2 focus:ring-pink-500 outline-none transition-all"
            />
          </div>
        </header>

        <div className="flex-1 overflow-y-auto pr-2 grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4 content-start pb-20 lg:pb-0">
          {filteredProducts.map((p) => (
            <motion.button
              key={p.id}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => addToCart(p)}
              className="bg-white p-3 sm:p-4 rounded-2xl border border-pink-50 shadow-sm hover:shadow-md hover:border-pink-200 transition-all flex flex-col text-left group relative overflow-hidden"
            >
              <div className="absolute top-0 right-0 w-10 h-10 sm:w-12 sm:h-12 bg-pink-50 rounded-bl-2xl sm:rounded-bl-3xl flex items-center justify-center text-pink-500 group-hover:bg-pink-500 group-hover:text-white transition-colors">
                <Plus size={18} className="sm:hidden" />
                <Plus size={20} className="hidden sm:block" />
              </div>
              <div className="w-10 h-10 sm:w-12 sm:h-12 bg-pink-100 rounded-xl flex items-center justify-center text-pink-600 font-bold mb-2 sm:mb-3">
                <Candy size={20} className="sm:hidden" />
                <Candy size={24} className="hidden sm:block" />
              </div>
              <h3 className="font-bold text-gray-900 line-clamp-2 mb-1 text-sm sm:text-base leading-tight">{p.name}</h3>
              <p className="text-[10px] sm:text-xs text-gray-400 mb-2">{p.category}</p>
              <div className="mt-auto flex justify-between items-end">
                <span className="text-pink-600 font-bold text-sm sm:text-base">R$ {p.price.toFixed(2)}</span>
                <span className="text-[9px] sm:text-[10px] text-gray-400 bg-gray-50 px-2 py-0.5 rounded-full uppercase tracking-wider font-bold">
                  {p.stock} un
                </span>
              </div>
            </motion.button>
          ))}
        </div>
      </div>

      {/* Cart and Checkout */}
      <div className={cn(
        "w-full lg:w-96 flex flex-col bg-white rounded-3xl border border-gray-100 shadow-xl overflow-hidden relative transition-all duration-300",
        activeTab === 'products' && "hidden lg:flex"
      )}>
        <div className="p-4 sm:p-6 bg-pink-500 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <ShoppingCart size={24} />
            <h2 className="text-xl font-bold">Carrinho</h2>
          </div>
          <span className="bg-white text-pink-600 px-3 py-1 rounded-full text-xs font-bold shadow-sm">
            {cartItemCount} {cartItemCount === 1 ? 'item' : 'itens'}
          </span>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3 min-h-[150px]">
          <AnimatePresence mode="popLayout">
            {cart.map((item) => (
              <motion.div
                key={item.productId}
                layout
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="flex items-center gap-3 sm:gap-4 bg-gray-50 p-2 sm:p-3 rounded-2xl border border-gray-100 hover:bg-white hover:border-pink-50 transition-all"
              >
                <div className="flex-1 min-w-0">
                  <h4 className="font-bold text-xs sm:text-sm text-gray-900 truncate leading-tight">{item.name}</h4>
                  <p className="text-[10px] sm:text-xs text-pink-500 font-black uppercase mt-0.5">R$ {item.price.toFixed(2)}</p>
                </div>
                <div className="flex items-center gap-1.5 sm:gap-2">
                  <button 
                    onClick={() => updateQuantity(item.productId, -1)}
                    className="p-1.5 hover:bg-pink-100 rounded-lg text-pink-500 transition-colors bg-white shadow-sm"
                  >
                    <Minus size={14} />
                  </button>
                  <span className="text-sm font-black w-6 text-center">{item.quantity}</span>
                  <button 
                    onClick={() => updateQuantity(item.productId, 1)}
                    className="p-1.5 hover:bg-pink-100 rounded-lg text-pink-500 transition-colors bg-white shadow-sm"
                  >
                    <Plus size={14} />
                  </button>
                </div>
                <button 
                  onClick={() => removeFromCart(item.productId)}
                  className="p-2 text-gray-300 hover:text-red-500 transition-colors"
                >
                  <Trash2 size={16} />
                </button>
              </motion.div>
            ))}
          </AnimatePresence>
          {cart.length === 0 && (
            <div className="h-full flex flex-col items-center justify-center text-gray-300 gap-4 mt-12 py-10">
              <ShoppingCart size={48} className="opacity-20" />
              <p className="italic text-sm font-medium">O carrinho está vazio</p>
            </div>
          )}
        </div>

        <div className="p-4 sm:p-6 bg-gray-50 border-t border-gray-100 space-y-6 shrink-0">
          <div className="space-y-4">
            <h3 className="text-[10px] font-black text-gray-400 uppercase tracking-[2px] text-center">Pagamento</h3>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'cash', icon: Banknote, label: 'Dinheiro' },
                { id: 'debit', icon: CreditCard, label: 'Débito' },
                { id: 'credit', icon: CreditCard, label: 'Crédito' }
              ].map(method => (
                <button
                  key={method.id}
                  onClick={() => setPaymentMethod(method.id as PaymentMethod)}
                  className={cn(
                    "flex flex-col items-center gap-2 p-3 rounded-xl border text-[10px] font-black transition-all uppercase tracking-tighter",
                    paymentMethod === method.id 
                      ? "bg-pink-500 border-pink-500 text-white shadow-lg shadow-pink-100 scale-105" 
                      : "bg-white border-gray-100 text-gray-400 hover:border-pink-200"
                  )}
                >
                  <method.icon size={18} />
                  {method.label}
                </button>
              ))}
            </div>

            {paymentMethod !== 'cash' && (
              <select
                value={selectedMachineId}
                onChange={(e) => setSelectedMachineId(e.target.value)}
                className="w-full bg-white border border-gray-200 rounded-xl px-4 py-3 sm:py-2 text-sm font-bold focus:ring-2 focus:ring-pink-500 outline-none text-gray-700"
              >
                {machines.map(m => (
                  <option key={m.id} value={m.id}>{m.name}</option>
                ))}
              </select>
            )}
          </div>

          <div className="space-y-2 pt-4 border-t border-gray-200">
            <div className="flex justify-between items-center text-gray-500">
              <span className="text-xs font-bold uppercase tracking-wider">Subtotal</span>
              <span className="font-black text-sm">R$ {total.toFixed(2)}</span>
            </div>
            {paymentMethod !== 'cash' && selectedMachine && (
              <div className="flex justify-between items-center text-pink-500 text-[10px] font-black uppercase tracking-wider">
                <span>Taxa da Máquina ({paymentMethod === 'credit' ? selectedMachine.creditFee : selectedMachine.debitFee}%)</span>
                <span>- R$ {(total - netTotal).toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between items-center pt-2">
              <span className="text-lg font-black text-gray-900 tracking-tight">TOTAL LÍQUIDO</span>
              <span className="text-2xl font-black text-green-600">R$ {netTotal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
            </div>
          </div>

          <button
            disabled={cart.length === 0}
            onClick={handleFinalize}
            className="w-full bg-pink-500 disabled:bg-gray-200 disabled:cursor-not-allowed hover:bg-pink-600 text-white py-4 rounded-2xl font-black text-lg shadow-xl shadow-pink-100 transition-all hover:scale-[1.02] active:scale-95 flex items-center justify-center gap-3"
          >
            Finalizar Venda
            <CheckCircle2 size={24} />
          </button>
        </div>
      </div>

      {/* Success Overlay */}
      <AnimatePresence>
        {showSuccess && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-pink-500/95 backdrop-blur-sm z-[100] flex flex-col items-center justify-center text-white p-8 text-center"
          >
            <motion.div
              initial={{ scale: 0.5, rotate: -20 }}
              animate={{ scale: 1, rotate: 0 }}
              className="w-24 h-24 bg-white rounded-full flex items-center justify-center text-pink-500 mb-6 shadow-2xl"
            >
              <CheckCircle2 size={64} strokeWidth={3} />
            </motion.div>
            <h2 className="text-3xl font-bold mb-2">Venda Concluída!</h2>
            <p className="text-pink-100 font-medium">O estoque foi atualizado automaticamente.</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
