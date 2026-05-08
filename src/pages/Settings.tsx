import React from 'react';
import { 
  User, 
  Mail, 
  ShieldCheck, 
  Bell, 
  Moon, 
  LogOut,
  ChevronRight,
  Store
} from 'lucide-react';
import { motion } from 'motion/react';
import { auth, signOut } from '../lib/firebase';
import { cn } from '../lib/utils';

export default function Settings() {
  const user = auth.currentUser;

  const sections = [
    {
      title: 'Minha Conta',
      items: [
        { icon: User, label: 'Perfil', description: 'Editar nome e foto', value: 'Gih Cake' },
        { icon: Mail, label: 'E-mail', description: 'Alterar e-mail de acesso', value: user?.email || 'Desconectado' },
        { icon: ShieldCheck, label: 'Segurança', description: 'Alterar senha e 2FA', value: 'Ativo' },
      ]
    },
    {
      title: 'Preferências',
      items: [
        { icon: Bell, label: 'Notificações', description: 'Alertas de estoque baixo', toggle: true, checked: true },
        { icon: Moon, label: 'Modo Escuro', description: 'Visual mais escuro para a noite', toggle: true, checked: false },
        { icon: Store, label: 'Minha Loja', description: 'Configurações do PDV', badge: 'Ativo' },
      ]
    }
  ];

  return (
    <div className="max-w-4xl mx-auto animate-in fade-in slide-in-from-bottom-4 duration-700">
      <header className="mb-10">
        <h1 className="text-4xl font-black text-gray-900 tracking-tight">Configurações</h1>
        <p className="text-gray-500 mt-1 font-medium italic">Gerencie sua conta e preferências do sistema.</p>
      </header>

      <div className="space-y-8">
        {sections.map((section) => (
          <div key={section.title} className="space-y-4">
            <h3 className="text-xs font-black text-gray-400 uppercase tracking-[2px] ml-1">{section.title}</h3>
            <div className="bg-white rounded-[2rem] border border-gray-100 shadow-xl shadow-gray-100/50 overflow-hidden">
              {section.items.map((item, idx) => (
                <div 
                  key={item.label}
                  className={cn(
                    "p-6 flex items-center justify-between hover:bg-gray-50/50 transition-colors cursor-pointer",
                    idx !== section.items.length - 1 && "border-b border-gray-50"
                  )}
                >
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-pink-50 rounded-2xl flex items-center justify-center text-pink-500">
                      <item.icon size={24} />
                    </div>
                    <div>
                      <h4 className="font-bold text-gray-900">{item.label}</h4>
                      <p className="text-xs text-gray-400 font-medium">{item.description}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    {item.value && (
                      <span className="text-sm font-bold text-gray-500 mr-2">{item.value}</span>
                    )}
                    {item.badge && (
                      <span className="px-3 py-1 bg-green-50 text-green-600 text-[10px] font-black rounded-full ring-1 ring-green-100 uppercase tracking-wider">
                        {item.badge}
                      </span>
                    )}
                    {item.toggle ? (
                      <div className={cn(
                        "w-12 h-6 rounded-full transition-all relative",
                        item.checked ? "bg-pink-500" : "bg-gray-200"
                      )}>
                        <div className={cn(
                          "absolute top-1 w-4 h-4 bg-white rounded-full transition-all",
                          item.checked ? "left-7" : "left-1"
                        )} />
                      </div>
                    ) : (
                      <ChevronRight size={20} className="text-gray-300" />
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}

        <div className="pt-4">
          <button
            onClick={() => signOut()}
            className="w-full sm:w-auto px-8 py-4 bg-red-50 hover:bg-red-100 text-red-600 rounded-2xl font-black text-sm uppercase tracking-widest transition-all flex items-center justify-center gap-3 shadow-sm hover:shadow-md active:scale-95"
          >
            <LogOut size={20} />
            Sair do Sistema
          </button>
        </div>
      </div>
    </div>
  );
}
