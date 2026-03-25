import React, { useState } from 'react';
import { Menu, Search, FileText, Plus, LogOut, Settings, User, Wallet, BarChart2, Calendar, Calculator, Trash2, HelpCircle, Star, Share2, X, ShoppingCart, Tag, TrendingUp } from 'lucide-react';
import { auth, logout } from '../firebase';
import { useAuthState } from 'react-firebase-hooks/auth';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface LayoutProps {
  children: React.ReactNode;
  title: string;
  onOpenSidebar: () => void;
  onOpenAddTransaction: (type: 'income' | 'expense') => void;
  onOpenAdmin?: () => void;
  onOpenUsers: () => void;
  onOpenCategories: () => void;
  onOpenOrders: () => void;
  onOpenShare: () => void;
  isAdmin: boolean;
  canAdd: boolean;
}

export const Layout: React.FC<LayoutProps> = ({ children, title, onOpenSidebar, onOpenAddTransaction, onOpenAdmin, onOpenUsers, onOpenCategories, onOpenOrders, onOpenShare, isAdmin, canAdd }) => {
  const [user] = useAuthState(auth);

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col">
      {/* Header */}
      <header className="bg-[#0091EA] text-white p-4 flex items-center justify-between shadow-md">
        <div className="flex items-center gap-4">
          <button onClick={onOpenSidebar} className="p-1 hover:bg-white/10 rounded-full transition-colors">
            <Menu size={24} />
          </button>
          <button 
            onClick={onOpenAdmin}
            className={cn(
              "p-1 rounded-full transition-colors",
              isAdmin ? "text-yellow-300 hover:bg-white/10" : "text-white hover:bg-white/10"
            )}
            title={isAdmin ? "Configurações de Administrador" : "Acesso Restrito"}
          >
            <Settings size={24} />
          </button>
          <h1 className="text-xl font-medium uppercase tracking-wide">{title}</h1>
        </div>
        <div className="flex items-center gap-4">
          <button className="p-1 hover:bg-white/10 rounded-full transition-colors">
            <Search size={24} />
          </button>
          <button className="p-1 hover:bg-white/10 rounded-full transition-colors">
            <FileText size={24} />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto pb-24">
        {children}
      </main>

      {/* Bottom Actions - Only for Admins or Adders */}
      {canAdd && (
        <div className="fixed bottom-20 left-0 right-0 px-4 flex gap-4 z-20">
          <button 
            onClick={() => onOpenAddTransaction('income')}
            className="flex-1 bg-[#4CAF50] text-white py-3 rounded-md font-bold text-lg shadow-lg hover:bg-[#43A047] transition-all active:scale-95"
          >
            Recebido
          </button>
          <button 
            onClick={() => onOpenAddTransaction('expense')}
            className="flex-1 bg-[#F44336] text-white py-3 rounded-md font-bold text-lg shadow-lg hover:bg-[#E53935] transition-all active:scale-95"
          >
            Pago
          </button>
        </div>
      )}
    </div>
  );
};

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  onAdminClick: () => void;
  onOpenProducts: () => void;
  onOpenCategories: () => void;
  onOpenOrders: () => void;
  onOpenStore: () => void;
  onOpenDashboard: () => void;
  onOpenReports: () => void;
  onOpenShare: () => void;
  onOpenSettings: () => void;
  onOpenUsers: () => void;
  isAdmin: boolean;
}

export const Sidebar: React.FC<SidebarProps> = ({ isOpen, onClose, onAdminClick, onOpenProducts, onOpenCategories, onOpenOrders, onOpenStore, onOpenDashboard, onOpenReports, onOpenShare, onOpenSettings, onOpenUsers, isAdmin }) => {
  const [user] = useAuthState(auth);

  const menuItems = [
    { icon: <FileText size={20} />, label: 'Resumo', onClick: () => onOpenDashboard() },
    { icon: <BarChart2 size={20} />, label: 'Gráficos e Estatísticas', onClick: () => onOpenDashboard() },
    { icon: <TrendingUp size={20} />, label: 'Relatórios Detalhados', onClick: () => onOpenReports() },
    { icon: <Menu size={20} />, label: 'Transações-Todas as contas' },
    { icon: <User size={20} />, label: 'Contas' },
    { icon: <Tag size={20} />, label: 'Categorias', onClick: () => onOpenCategories() },
    { icon: <ShoppingCart size={20} />, label: 'Pedidos (WhatsApp)', onClick: () => onOpenOrders() },
    { icon: <Plus size={20} />, label: 'Produtos', onClick: () => onOpenProducts() },
    { icon: <ShoppingCart size={20} />, label: 'Ver Loja (Cliente)', onClick: () => onOpenStore() },
    { 
      icon: <Share2 size={20} />, 
      label: 'Compartilhar Link da Loja', 
      onClick: () => onOpenShare()
    },
    { icon: <Share2 size={20} />, label: 'Transferir' },
    { icon: <FileText size={20} />, label: 'Relatórios-Todas as contas' },
    { icon: <Share2 size={20} />, label: 'Mudar para Receita Despesa' },
    { icon: <FileText size={20} />, label: 'Caderno' },
    { icon: <Calendar size={20} />, label: 'Calendário' },
    { icon: <Calculator size={20} />, label: 'Calculadora de dinheiro' },
    { icon: <Settings size={20} />, label: 'Backup e Restauração' },
    { icon: <Settings size={20} />, label: 'Configurações da Loja', onClick: onOpenSettings, hidden: !isAdmin },
    { icon: <User size={20} />, label: 'Gestão de Usuários', onClick: onOpenUsers, hidden: !isAdmin },
    { icon: <Settings size={20} />, label: 'Acesso ADM', onClick: onAdminClick, hidden: isAdmin },
    { icon: <Trash2 size={20} />, label: 'Transações excluídas' },
    { icon: <HelpCircle size={20} />, label: 'Ajuda' },
    { icon: <Star size={20} />, label: 'Classifique-nos' },
    { icon: <Share2 size={20} />, label: 'Recomendar' },
  ];

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="relative w-72 bg-white h-full shadow-2xl flex flex-col">
        <div className="bg-[#0091EA] p-6 text-white flex flex-col items-center gap-2">
          <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center text-[#0091EA]">
            <Wallet size={32} />
          </div>
          <h2 className="text-xl font-bold">Livro Caixa</h2>
          {user && <p className="text-sm opacity-80">{user.email}</p>}
        </div>
        <div className="flex-1 overflow-y-auto py-2">
          {menuItems.filter(item => !item.hidden).map((item, index) => (
            <button
              key={index}
              onClick={() => {
                if (item.onClick) item.onClick();
                onClose();
              }}
              className="w-full flex items-center gap-4 px-6 py-3 hover:bg-gray-100 transition-colors text-gray-700"
            >
              <span className="text-gray-500">{item.icon}</span>
              <span className="text-sm font-medium">{item.label}</span>
            </button>
          ))}
        </div>
        <div className="p-4 border-t">
          <button 
            onClick={() => { logout(); onClose(); }}
            className="w-full flex items-center gap-4 px-6 py-3 hover:bg-red-50 text-red-600 transition-colors rounded-md"
          >
            <LogOut size={20} />
            <span className="text-sm font-bold">Sair</span>
          </button>
        </div>
      </div>
    </div>
  );
};
