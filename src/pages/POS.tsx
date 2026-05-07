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
  const [cart, setCart] = useState<SaleItem[]>([]);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [selectedMachineId, setSelectedMachineId] = useState<string>(machines[0]?.id || '');
  const [showSuccess, setShowSuccess] = useState(false);

  const total = useMemo(() => cart.reduce((acc, item) => acc + (item.price * item.quantity), 0), [cart]);

  const selectedMachine = machines.find(m => m.id === selectedMachineId);
  const netTotal = useMemo(() => {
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
      return [...prev, { productId: product.id, name: product.name, price: product.price, quantity: 1 }];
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

  const handleFinalize = () => {
    if (cart.length === 0) return;
    
    const sale: Sale = {
      id: Math.random().toString(36).substr(2, 9),
      date: new Date().toISOString(),
      items: [...cart],
      total,
      paymentMethod,
      machineId: paymentMethod !== 'cash' ? selectedMachineId : undefined,
      netTotal
    };

    addSale(sale);
    setCart([]);
    setShowSuccess(true);
    setTimeout(() => setShowSuccess(false), 3000);
  };

  return (
    <div className="h-[calc(100vh-140px)] flex gap-8 animate-in fade-in duration-500">
      {/* Product Selection */}
      <div className="flex-1 flex flex-col gap-6">
        <header className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-gray-900">Nova Venda</h1>
          <div className="relative w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input
              type="text"
              placeholder="Buscar doce..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-pink-500 outline-none transition-all"
            />
          </div>
        </header>

        <div className="flex-1 overflow-y-auto pr-2 grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4 content-start">
          {filteredProducts.map((p) => (
            <motion.button
              key={p.id}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => addToCart(p)}
              className="bg-white p-4 rounded-2xl border border-pink-50 shadow-sm hover:shadow-md hover:border-pink-200 transition-all flex flex-col text-left group relative overflow-hidden"
            >
              <div className="absolute top-0 right-0 w-12 h-12 bg-pink-50 rounded-bl-3xl flex items-center justify-center text-pink-500 group-hover:bg-pink-500 group-hover:text-white transition-colors">
                <Plus size={20} />
              </div>
              <div className="w-12 h-12 bg-pink-100 rounded-xl flex items-center justify-center text-pink-600 font-bold mb-3">
                <Candy size={24} />
              </div>
              <h3 className="font-bold text-gray-900 line-clamp-2 mb-1">{p.name}</h3>
              <p className="text-sm text-gray-400 mb-2">{p.category}</p>
              <div className="mt-auto flex justify-between items-end">
                <span className="text-pink-600 font-bold">R$ {p.price.toFixed(2)}</span>
                <span className="text-[10px] text-gray-400 bg-gray-50 px-2 py-0.5 rounded-full uppercase tracking-wider font-bold">
                  {p.stock} un
                </span>
              </div>
            </motion.button>
          ))}
        </div>
      </div>

      {/* Cart and Checkout */}
      <div className="w-96 flex flex-col bg-white rounded-3xl border border-gray-100 shadow-xl overflow-hidden relative">
        <div className="p-6 bg-pink-500 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <ShoppingCart size={24} />
            <h2 className="text-xl font-bold">Carrinho</h2>
          </div>
          <span className="bg-white text-pink-600 px-3 py-1 rounded-full text-xs font-bold">
            {cart.length} itens
          </span>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          <AnimatePresence mode="popLayout">
            {cart.map((item) => (
              <motion.div
                key={item.productId}
                layout
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="flex items-center gap-4 bg-gray-50 p-3 rounded-2xl border border-gray-100"
              >
                <div className="flex-1 min-w-0">
                  <h4 className="font-bold text-sm text-gray-900 truncate">{item.name}</h4>
                  <p className="text-xs text-pink-500 font-bold">R$ {item.price.toFixed(2)}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button 
                    onClick={() => updateQuantity(item.productId, -1)}
                    className="p-1 hover:bg-pink-100 rounded-md text-pink-500 transition-colors"
                  >
                    <Minus size={16} />
                  </button>
                  <span className="text-sm font-bold w-6 text-center">{item.quantity}</span>
                  <button 
                    onClick={() => updateQuantity(item.productId, 1)}
                    className="p-1 hover:bg-pink-100 rounded-md text-pink-500 transition-colors"
                  >
                    <Plus size={16} />
                  </button>
                </div>
                <button 
                  onClick={() => removeFromCart(item.productId)}
                  className="p-1 text-gray-300 hover:text-red-500 transition-colors"
                >
                  <Trash2 size={16} />
                </button>
              </motion.div>
            ))}
          </AnimatePresence>
          {cart.length === 0 && (
            <div className="h-full flex flex-col items-center justify-center text-gray-300 gap-4 mt-20">
              <ShoppingCart size={48} className="opacity-20" />
              <p className="italic text-sm">O carrinho está vazio</p>
            </div>
          )}
        </div>

        <div className="p-6 bg-gray-50 border-t border-gray-100 space-y-6">
          <div className="space-y-4">
            <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest text-center">Pagamento</h3>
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
                    "flex flex-col items-center gap-2 p-3 rounded-xl border text-xs font-bold transition-all",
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
                className="w-full bg-white border border-gray-200 rounded-xl px-4 py-2 text-sm focus:ring-2 focus:ring-pink-500 outline-none"
              >
                {machines.map(m => (
                  <option key={m.id} value={m.id}>{m.name}</option>
                ))}
              </select>
            )}
          </div>

          <div className="space-y-2 pt-4 border-t border-gray-200">
            <div className="flex justify-between items-center text-gray-500">
              <span className="text-sm font-medium">Subtotal</span>
              <span className="font-bold">R$ {total.toFixed(2)}</span>
            </div>
            {paymentMethod !== 'cash' && selectedMachine && (
              <div className="flex justify-between items-center text-pink-500 text-xs font-bold">
                <span>Taxa da Máquina ({paymentMethod === 'credit' ? selectedMachine.creditFee : selectedMachine.debitFee}%)</span>
                <span>- R$ {(total - netTotal).toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between items-center pt-2">
              <span className="text-xl font-bold text-gray-900">Total Líquido</span>
              <span className="text-2xl font-bold text-green-600">R$ {netTotal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
            </div>
          </div>

          <button
            disabled={cart.length === 0}
            onClick={handleFinalize}
            className="w-full bg-pink-500 disabled:bg-gray-200 disabled:cursor-not-allowed hover:bg-pink-600 text-white py-4 rounded-2xl font-bold text-lg shadow-lg shadow-pink-100 transition-all hover:scale-[1.02] active:scale-95 flex items-center justify-center gap-3"
          >
            Finalizar Venda
            <CheckCircle2 size={24} />
          </button>
        </div>

        {/* Success Overlay */}
        <AnimatePresence>
          {showSuccess && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-pink-500/95 backdrop-blur-sm z-50 flex flex-col items-center justify-center text-white p-8 text-center"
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
    </div>
  );
}
