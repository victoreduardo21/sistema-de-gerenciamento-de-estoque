import React, { useState } from 'react';
import { useData } from '../hooks/useData';
import { CreditCard, Plus, Trash2, Calculator, Info } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { MachineConfig } from '../types';
import { cn } from '../lib/utils';

export default function MachineConfigPage() {
  const { machines, updateMachines, deleteMachine, loading } = useData();
  const [isAdding, setIsAdding] = useState(false);
  const [newMachine, setNewMachine] = useState<Partial<MachineConfig>>({
    name: '',
    debitFee: 0,
    creditFee: 0,
    creditInstallmentFee: 0
  });

  // Calculator state
  const [calcAmount, setCalcAmount] = useState<number>(100);
  const [activeTab, setActiveTab] = useState<'debit' | 'credit'>('credit');

  const handleAdd = async () => {
    if (!newMachine.name) return;
    const machine: MachineConfig = {
      id: Math.random().toString(36).substr(2, 9),
      name: newMachine.name || '',
      debitFee: Number(newMachine.debitFee) || 0,
      creditFee: Number(newMachine.creditFee) || 0,
      creditInstallmentFee: Number(newMachine.creditInstallmentFee) || 0
    };
    await updateMachines([...machines, machine]);
    setIsAdding(false);
    setNewMachine({ name: '', debitFee: 0, creditFee: 0, creditInstallmentFee: 0 });
  };

  const removeMachine = async (id: string) => {
    if (confirm('Excluir esta máquina?')) {
      await deleteMachine(id);
    }
  };

  if (loading) {
     return <div className="flex items-center justify-center h-64 text-pink-500 font-bold">Carregando máquinas...</div>;
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <header>
        <h1 className="text-3xl font-bold text-gray-900">Configuração de Maquininha</h1>
        <p className="text-gray-500 mt-1">Configure as taxas das suas máquinas de cartão para saber o lucro real.</p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Machine List */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-semibold text-gray-800 flex items-center gap-2">
              <CreditCard className="text-pink-500" />
              Minhas Máquinas
            </h2>
            <button
              onClick={() => setIsAdding(true)}
              className="flex items-center gap-2 bg-pink-500 hover:bg-pink-600 text-white px-4 py-2 rounded-lg transition-colors shadow-sm"
            >
              <Plus size={20} />
              Adicionar Máquina
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <AnimatePresence mode="popLayout">
              {machines.map((machine) => (
                <motion.div
                  key={machine.id}
                  layout
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="bg-white p-6 rounded-2xl border border-pink-100 shadow-sm hover:shadow-md transition-shadow relative group"
                >
                  <button
                    onClick={() => removeMachine(machine.id)}
                    className="absolute top-4 right-4 text-gray-300 hover:text-red-500 transition-colors"
                  >
                    <Trash2 size={18} />
                  </button>
                  
                  <h3 className="text-lg font-bold text-gray-900 border-b border-pink-50 pb-2 mb-4">
                    {machine.name}
                  </h3>
                  
                  <div className="space-y-3">
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-gray-500">Débito:</span>
                      <span className="font-semibold text-gray-900 px-2 py-1 bg-green-50 text-green-700 rounded-md">
                        {machine.debitFee}%
                      </span>
                    </div>
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-gray-500">Crédito à Vista:</span>
                      <span className="font-semibold text-gray-900 px-2 py-1 bg-blue-50 text-blue-700 rounded-md">
                        {machine.creditFee}%
                      </span>
                    </div>
                    {machine.creditInstallmentFee !== undefined && (
                      <div className="flex justify-between items-center text-sm">
                        <span className="text-gray-500">Crédito Parcelado:</span>
                        <span className="font-semibold text-gray-900 px-2 py-1 bg-purple-50 text-purple-700 rounded-md">
                          ~{machine.creditInstallmentFee}%
                        </span>
                      </div>
                    )}
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </div>

        {/* Real Value Calculator */}
        <div className="bg-gradient-to-br from-pink-50 to-purple-50 p-8 rounded-3xl border border-pink-100 h-fit sticky top-24">
          <div className="flex items-center gap-2 mb-6">
            <Calculator className="text-pink-600" />
            <h2 className="text-xl font-bold text-gray-900">Simulador de Recebimento</h2>
          </div>

          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Valor da Venda (R$)</label>
              <input
                type="number"
                value={calcAmount}
                onChange={(e) => setCalcAmount(Number(e.target.value))}
                className="w-full text-2xl font-bold bg-white border border-pink-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-pink-500 focus:border-transparent transition-all outline-none"
              />
            </div>

            <div className="flex bg-white/50 p-1 rounded-xl">
              <button
                onClick={() => setActiveTab('credit')}
                className={cn(
                  "flex-1 py-2 text-sm font-medium rounded-lg transition-all",
                  activeTab === 'credit' ? "bg-white shadow-sm text-pink-600" : "text-gray-500"
                )}
              >
                Crédito
              </button>
              <button
                onClick={() => setActiveTab('debit')}
                className={cn(
                  "flex-1 py-2 text-sm font-medium rounded-lg transition-all",
                  activeTab === 'debit' ? "bg-white shadow-sm text-pink-600" : "text-gray-500"
                )}
              >
                Débito
              </button>
            </div>

            <div className="space-y-4">
              <span className="text-xs uppercase tracking-wider font-bold text-gray-400">Quanto cairá na conta?</span>
              
              {machines.map(machine => {
                const fee = activeTab === 'credit' ? machine.creditFee : machine.debitFee;
                const netAmount = calcAmount * (1 - fee / 100);
                return (
                  <div key={machine.id} className="bg-white p-4 rounded-xl shadow-sm border border-pink-50 flex justify-between items-center group hover:border-pink-300 transition-colors">
                    <div>
                      <p className="text-xs text-gray-500 font-medium">{machine.name}</p>
                      <p className="text-lg font-bold text-gray-900">R$ {netAmount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] text-gray-400 uppercase font-bold">Taxa</p>
                      <p className="text-sm font-bold text-pink-500">-{fee}%</p>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="bg-white/40 p-4 rounded-xl border border-dashed border-pink-200 flex gap-3">
              <Info className="text-pink-400 shrink-0" size={18} />
              <p className="text-[10px] text-gray-500 leading-relaxed">
                Valores baseados nas taxas configuradas. O valor real pode variar dependendo da quantidade de parcelas e do prazo de recebimento.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Add Modal */}
      {isAdding && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white w-full max-w-md rounded-3xl p-8 shadow-2xl"
          >
            <h2 className="text-2xl font-bold mb-6">Nova Maquininha</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nome da Máquina</label>
                <input
                  type="text"
                  placeholder="Ex: Infinite Pay, Ton, Stone"
                  value={newMachine.name}
                  onChange={(e) => setNewMachine({ ...newMachine, name: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-pink-500 outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Taxa Débito (%)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={newMachine.debitFee}
                    onChange={(e) => setNewMachine({ ...newMachine, debitFee: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-pink-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Taxa Crédito (%)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={newMachine.creditFee}
                    onChange={(e) => setNewMachine({ ...newMachine, creditFee: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-pink-500 outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Taxa Crédito Parcelado (%)</label>
                <input
                  type="number"
                  step="0.01"
                  value={newMachine.creditInstallmentFee}
                  onChange={(e) => setNewMachine({ ...newMachine, creditInstallmentFee: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-pink-500 outline-none"
                />
              </div>
            </div>
            <div className="flex gap-4 mt-8">
              <button
                onClick={() => setIsAdding(false)}
                className="flex-1 py-3 px-4 border border-gray-200 rounded-xl hover:bg-gray-50 font-medium transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={handleAdd}
                className="flex-1 py-3 px-4 bg-pink-500 text-white rounded-xl hover:bg-pink-600 font-bold shadow-lg shadow-pink-100 transition-all active:scale-95"
              >
                Salvar
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}
