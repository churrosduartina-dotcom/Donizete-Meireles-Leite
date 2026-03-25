import React from 'react';
import { Transaction, Account } from '../types';
import { format, parseISO, isSameDay } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { Trash2 } from 'lucide-react';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface TransactionListProps {
  transactions: Transaction[];
  accounts: Account[];
  onDeleteTransaction?: (id: string) => void;
  isAdmin?: boolean;
}

export const TransactionList: React.FC<TransactionListProps> = ({ transactions, accounts, onDeleteTransaction, isAdmin }) => {
  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value);
  };

  const getAccountName = (accountId: string) => {
    return accounts.find(a => a.id === accountId)?.name || 'Desconhecida';
  };

  // Group transactions by date
  const groupedTransactions: { [date: string]: Transaction[] } = {};
  transactions.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).forEach(t => {
    const dateStr = format(parseISO(t.date), 'yyyy-MM-dd');
    if (!groupedTransactions[dateStr]) {
      groupedTransactions[dateStr] = [];
    }
    groupedTransactions[dateStr].push(t);
  });

  return (
    <div className="flex flex-col">
      {Object.entries(groupedTransactions).map(([dateStr, dayTransactions]) => (
        <div key={dateStr} className="flex flex-col">
          <div className="bg-gray-100 px-4 py-2 border-b border-gray-200 text-xs font-bold text-gray-600 uppercase tracking-wider flex justify-between items-center">
            <span>{format(parseISO(dateStr), "eee., dd 'de' MMMM 'de' yyyy", { locale: ptBR })}</span>
          </div>
          {dayTransactions.map((t) => (
            <div key={t.id} className="bg-white px-4 py-3 border-b border-gray-100 flex justify-between items-center hover:bg-gray-50 transition-colors group">
              <div className="flex flex-col gap-1">
                <span className="text-sm font-bold text-gray-800 uppercase leading-tight">{t.description}</span>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-gray-500 font-medium">{format(parseISO(t.date), 'hh:mm a')}</span>
                  {t.notes && (
                    <span className="text-[10px] text-gray-400 italic bg-gray-50 px-1.5 py-0.5 rounded border border-gray-100">
                      {t.notes}
                    </span>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-4">
                <div className="flex flex-col items-end gap-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold text-gray-400 uppercase tracking-tighter bg-gray-50 px-1.5 py-0.5 rounded border border-gray-100">
                      {t.category}
                    </span>
                    <span className="text-[10px] font-bold text-gray-400 uppercase tracking-tighter">{getAccountName(t.accountId)}</span>
                  </div>
                  <span className={cn(
                    "text-sm font-bold",
                    t.type === 'income' ? "text-[#4CAF50]" : "text-[#F44336]"
                  )}>
                    {t.type === 'income' ? '+' : '-'} {formatCurrency(t.amount)}
                  </span>
                </div>
                {isAdmin && onDeleteTransaction && (
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteTransaction(t.id);
                    }}
                    className="p-2 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-full transition-all opacity-0 group-hover:opacity-100"
                  >
                    <Trash2 size={16} />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      ))}
      {transactions.length === 0 && (
        <div className="flex flex-col items-center justify-center py-20 text-gray-400 gap-4">
          <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center">
            <span className="text-4xl">📭</span>
          </div>
          <p className="text-sm font-medium">Nenhuma transação encontrada</p>
        </div>
      )}
    </div>
  );
};
