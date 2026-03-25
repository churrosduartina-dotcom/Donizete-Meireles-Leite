import React from 'react';
import { FilterType } from '../types';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { MessageCircle } from 'lucide-react';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface SummaryProps {
  totalReceived: number;
  totalPaid: number;
  balance: number;
  previousBalance?: number;
  currentBalance?: number;
  onShareWhatsApp?: () => void;
}

export const Summary: React.FC<SummaryProps> = ({ totalReceived, totalPaid, balance, previousBalance, currentBalance, onShareWhatsApp }) => {
  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value);
  };

  return (
    <div className="bg-white shadow-sm border-t border-gray-200 fixed bottom-0 left-0 right-0 z-10">
      <div className="grid grid-cols-3 divide-x divide-gray-100 relative">
        <div className="p-3 text-center">
          <p className="text-[#4CAF50] text-xs font-bold uppercase mb-1">Total Recebido</p>
          <p className="text-[#4CAF50] text-lg font-bold">{formatCurrency(totalReceived)}</p>
        </div>
        <div className="p-3 text-center">
          <p className="text-[#F44336] text-xs font-bold uppercase mb-1">Total Pago</p>
          <p className="text-[#F44336] text-lg font-bold">{formatCurrency(totalPaid)}</p>
        </div>
        <div className="p-3 text-center flex flex-col items-center justify-center relative">
          <p className="text-gray-600 text-xs font-bold uppercase mb-1">Saldo</p>
          <p className={cn("text-lg font-bold", balance >= 0 ? "text-[#4CAF50]" : "text-[#F44336]")}>
            {formatCurrency(balance)}
          </p>
          {onShareWhatsApp && (
            <button 
              onClick={onShareWhatsApp}
              className="absolute -top-6 right-2 bg-[#25D366] text-white p-2 rounded-full shadow-lg hover:scale-110 transition-transform active:scale-95"
              title="Enviar Relatório via WhatsApp"
            >
              <MessageCircle size={20} />
            </button>
          )}
        </div>
      </div>
      {previousBalance !== undefined && currentBalance !== undefined && (
        <div className="bg-gray-50 border-t border-gray-200 px-4 py-2 flex justify-between text-xs font-medium text-gray-500">
          <div className="flex gap-4">
            <span>Saldo prévio</span>
            <span className="text-[#4CAF50]">{formatCurrency(previousBalance)}</span>
          </div>
          <div className="flex gap-4">
            <span>Saldo</span>
            <span className="text-[#4CAF50]">{formatCurrency(currentBalance)}</span>
          </div>
        </div>
      )}
    </div>
  );
};

interface FilterBarProps {
  activeFilter: FilterType;
  onFilterChange: (filter: FilterType) => void;
}

export const FilterBar: React.FC<FilterBarProps> = ({ activeFilter, onFilterChange }) => {
  const filters: FilterType[] = ['Todos', 'Diariamente', 'Semanal', 'Mensalmente', 'Anual'];

  return (
    <div className="bg-[#0091EA] px-2 py-2 flex gap-2 overflow-x-auto no-scrollbar shadow-inner">
      {filters.map((filter) => (
        <button
          key={filter}
          onClick={() => onFilterChange(filter)}
          className={cn(
            "px-4 py-1.5 rounded-full text-sm font-medium transition-colors whitespace-nowrap",
            activeFilter === filter 
              ? "bg-white text-[#0091EA] shadow-sm" 
              : "text-white hover:bg-white/10"
          )}
        >
          {filter}
        </button>
      ))}
    </div>
  );
};
