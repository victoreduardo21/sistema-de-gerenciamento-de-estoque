import React, { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Link, useLocation, Navigate } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Package, 
  ShoppingCart, 
  CreditCard, 
  Settings, 
  Menu,
  X,
  Candy,
  LogOut,
  LogIn,
  Wallet
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from './lib/utils';
import Dashboard from './pages/Dashboard';
import Inventory from './pages/Inventory';
import POS from './pages/POS';
import MachineConfig from './pages/MachineConfig';
import SettingsPage from './pages/Settings';
import Finance from './pages/Finance';
import { auth, login, signOut } from './lib/firebase';
import { onAuthStateChanged, User } from 'firebase/auth';

function AuthForm() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsSubmitting(true);
    try {
      await login(email, password);
    } catch (err: any) {
      console.error(err);
      setError('E-mail ou senha incorretos. Verifique suas credenciais.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-pink-50 to-purple-50 flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white p-8 md:p-10 rounded-[2.5rem] shadow-2xl shadow-pink-100 max-w-md w-full text-center border border-white"
      >
        <div className="w-20 h-20 bg-pink-500 rounded-[1.5rem] flex items-center justify-center text-white shadow-xl shadow-pink-200 mx-auto mb-8">
          <Candy size={40} />
        </div>
        <h1 className="text-4xl font-black text-gray-900 mb-2 tracking-tight">GihCake</h1>
        <p className="text-gray-500 mb-8 font-medium italic">Gestão de Doçura</p>
        
        <form onSubmit={handleSubmit} className="space-y-4 text-left">
          {error && (
            <div className="p-4 bg-red-50 text-red-600 text-sm font-bold rounded-xl border border-red-100 animate-in fade-in slide-in-from-top-1">
              {error}
            </div>
          )}
          
          <div>
            <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-2 ml-1">E-mail</label>
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-5 py-4 bg-gray-50 border border-gray-100 rounded-2xl focus:ring-2 focus:ring-pink-500 outline-none transition-all font-medium"
              placeholder="seu@email.com"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-2 ml-1">Senha</label>
            <input
              required
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-5 py-4 bg-gray-50 border border-gray-100 rounded-2xl focus:ring-2 focus:ring-pink-500 outline-none transition-all font-medium"
              placeholder="••••••••"
            />
          </div>

          <button
            disabled={isSubmitting}
            type="submit"
            className="group w-full bg-pink-500 hover:bg-pink-600 disabled:bg-gray-200 text-white py-5 rounded-2xl font-bold text-lg shadow-lg shadow-pink-100 transition-all hover:scale-[1.02] active:scale-95 flex items-center justify-center gap-4 mt-8"
          >
            {isSubmitting ? 'Acessando...' : 'Entrar no Sistema'}
            {!isSubmitting && <LogIn size={24} />}
          </button>
        </form>

        <p className="mt-8 text-[10px] text-gray-400 font-bold uppercase tracking-widest leading-relaxed">
          Acesso restrito à administração GihCake
        </p>
      </motion.div>
    </div>
  );
}

function Sidebar() {
  const [isOpen, setIsOpen] = useState(false);
  const location = useLocation();

  const navItems = [
    { name: 'Dashboard', path: '/', icon: LayoutDashboard },
    { name: 'PDV', path: '/pos', icon: ShoppingCart },
    { name: 'Financeiro', path: '/finance', icon: Wallet },
    { name: 'Estoque', path: '/inventory', icon: Package },
    { name: 'Maquininha', path: '/machine', icon: CreditCard },
    { name: 'Configurações', path: '/settings', icon: Settings },
  ];

  return (
    <>
      {/* Mobile Top Bar */}
      <div className="lg:hidden bg-white border-b border-gray-100 px-4 h-16 flex items-center justify-between sticky top-0 z-[60]">
        <Link to="/" className="flex items-center gap-2">
          <div className="w-8 h-8 bg-pink-500 rounded-lg flex items-center justify-center text-white shadow-lg shadow-pink-200">
            <Candy size={20} />
          </div>
          <span className="text-lg font-black text-gray-900 tracking-tight">GihCake</span>
        </Link>
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="p-2 text-gray-500 hover:text-pink-500 transition-colors"
        >
          {isOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {/* Sidebar Overlay */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsOpen(false)}
            className="fixed inset-0 bg-black/20 backdrop-blur-sm z-[70] lg:hidden"
          />
        )}
      </AnimatePresence>

      {/* Sidebar Content */}
      <aside className={cn(
        "fixed inset-y-0 left-0 w-72 bg-white border-r border-gray-100 z-[80] transition-transform duration-300 lg:translate-x-0 lg:static lg:h-screen lg:flex lg:flex-col",
        isOpen ? "translate-x-0" : "-translate-x-full"
      )}>
        <div className="p-8 hidden lg:block">
          <Link to="/" className="flex items-center gap-3">
            <div className="w-12 h-12 bg-pink-500 rounded-2xl flex items-center justify-center text-white shadow-xl shadow-pink-200">
              <Candy size={28} />
            </div>
            <div>
              <h1 className="text-xl font-black text-gray-900 tracking-tight">GihCake</h1>
              <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">Painel Administrativo</p>
            </div>
          </Link>
        </div>

        <nav className="flex-1 px-4 py-4 lg:py-0 space-y-2 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setIsOpen(false)}
                className={cn(
                  "flex items-center gap-3 px-4 py-3.5 rounded-2xl font-bold transition-all group relative",
                  isActive 
                    ? "bg-pink-500 text-white shadow-lg shadow-pink-100" 
                    : "text-gray-400 hover:text-pink-500 hover:bg-pink-50/50"
                )}
              >
                <Icon size={20} className={cn(isActive ? "scale-110" : "group-hover:scale-110 transition-transform")} />
                <span className="text-sm">{item.name}</span>
                {isActive && (
                  <motion.div 
                    layoutId="activeNav"
                    className="absolute inset-0 bg-pink-500 rounded-2xl -z-10"
                  />
                )}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-gray-50 bg-gray-50/50">
          <button
            onClick={() => signOut()}
            className="w-full flex items-center gap-3 px-4 py-3.5 text-gray-400 hover:text-red-500 font-bold transition-all group"
          >
            <div className="w-10 h-10 bg-white border border-gray-100 rounded-xl flex items-center justify-center group-hover:bg-red-50 group-hover:border-red-100 transition-colors">
              <LogOut size={20} />
            </div>
            <span className="text-sm">Sair</span>
          </button>
        </div>
      </aside>
    </>
  );
}

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setLoading(false);
    });
    return unsub;
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-pink-50 flex flex-col items-center justify-center p-4">
        <motion.div
          animate={{ scale: [1, 1.1, 1], rotate: [0, 5, -5, 0] }}
          transition={{ repeat: Infinity, duration: 2 }}
          className="w-20 h-20 bg-pink-500 rounded-3xl flex items-center justify-center text-white shadow-2xl shadow-pink-200 mb-8"
        >
          <Candy size={40} />
        </motion.div>
        <div className="w-48 h-1 bg-pink-100 rounded-full overflow-hidden">
          <motion.div
            initial={{ x: '-100%' }}
            animate={{ x: '100%' }}
            transition={{ repeat: Infinity, duration: 1.5, ease: 'linear' }}
            className="w-full h-full bg-pink-500"
          />
        </div>
      </div>
    );
  }

  if (!user) {
    return <AuthForm />;
  }

  return (
    <BrowserRouter>
      <div className="min-h-screen bg-[#fafafa] flex flex-col lg:flex-row font-sans overflow-x-hidden">
        <Sidebar />
        <main className="flex-1 w-full p-4 sm:p-6 lg:p-10 lg:h-screen lg:overflow-y-auto">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/pos" element={<POS />} />
            <Route path="/finance" element={<Finance />} />
            <Route path="/inventory" element={<Inventory />} />
            <Route path="/machine" element={<MachineConfig />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}
