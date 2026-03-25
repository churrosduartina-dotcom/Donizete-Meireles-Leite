import React, { useMemo, useState } from 'react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell 
} from 'recharts';
import { Transaction, Category } from '../types';
import { 
  format, 
  parseISO, 
  startOfDay, 
  subDays, 
  isSameDay, 
  eachDayOfInterval,
  startOfWeek,
  endOfWeek,
  eachWeekOfInterval,
  subWeeks,
  isWithinInterval,
  startOfMonth,
  endOfMonth,
  eachMonthOfInterval,
  subMonths,
  isSameMonth,
  isValid,
  endOfDay
} from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { ChevronLeft, BarChart3, PieChart as PieChartIcon, TrendingUp, Calendar, Filter, Download, Search, FileText } from 'lucide-react';

interface DetailedReportsProps {
  transactions: Transaction[];
  categories: Category[];
  onBack: () => void;
}

export const DetailedReports: React.FC<DetailedReportsProps> = ({ transactions, categories, onBack }) => {
  // Custom Report State
  const [startDate, setStartDate] = useState(format(subDays(new Date(), 30), 'yyyy-MM-dd'));
  const [endDate, setEndDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [reportCategory, setReportCategory] = useState<string>('all');
  const [reportType, setReportType] = useState<'all' | 'income' | 'expense'>('all');

  // Daily Data (Last 7 days)
  const dailyData = useMemo(() => {
    const end = new Date();
    const start = subDays(end, 6);
    const days = eachDayOfInterval({ start, end });

    return days.map(day => {
      const dayTransactions = transactions.filter(t => isSameDay(parseISO(t.date), day));
      const income = dayTransactions.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
      const expense = dayTransactions.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);

      return {
        name: format(day, 'dd/MM', { locale: ptBR }),
        receita: income,
        despesa: expense
      };
    });
  }, [transactions]);

  // Weekly Data (Last 4 weeks)
  const weeklyData = useMemo(() => {
    const end = new Date();
    const start = subWeeks(end, 3);
    const weeks = eachWeekOfInterval({ start, end });

    return weeks.map(weekStart => {
      const weekEnd = endOfWeek(weekStart);
      const weekTransactions = transactions.filter(t => 
        isWithinInterval(parseISO(t.date), { start: weekStart, end: weekEnd })
      );
      const income = weekTransactions.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
      const expense = weekTransactions.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);

      return {
        name: `Sem ${format(weekStart, 'dd/MM')}`,
        receita: income,
        despesa: expense
      };
    });
  }, [transactions]);

  // Monthly Data (Last 6 months)
  const monthlyData = useMemo(() => {
    const end = new Date();
    const start = subMonths(end, 5);
    const months = eachMonthOfInterval({ start, end });

    return months.map(month => {
      const monthTransactions = transactions.filter(t => isSameMonth(parseISO(t.date), month));
      const income = monthTransactions.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
      const expense = monthTransactions.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);

      return {
        name: format(month, 'MMM', { locale: ptBR }),
        receita: income,
        despesa: expense
      };
    });
  }, [transactions]);

  // Category Data (Expenses)
  const categoryData = useMemo(() => {
    const categories: Record<string, number> = {};
    transactions
      .filter(t => t.type === 'expense')
      .forEach(t => {
        categories[t.category] = (categories[t.category] || 0) + t.amount;
      });

    return Object.entries(categories)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [transactions]);

  // Custom Report Calculation
  const customReportData = useMemo(() => {
    const start = startOfDay(parseISO(startDate));
    const end = endOfDay(parseISO(endDate));

    if (!isValid(start) || !isValid(end)) return null;

    const filtered = transactions.filter(t => {
      const date = parseISO(t.date);
      const inRange = isWithinInterval(date, { start, end });
      const matchesCategory = reportCategory === 'all' || t.category === reportCategory;
      const matchesType = reportType === 'all' || t.type === reportType;
      return inRange && matchesCategory && matchesType;
    });

    const income = filtered.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
    const expense = filtered.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);

    return {
      transactions: filtered,
      income,
      expense,
      balance: income - expense
    };
  }, [transactions, startDate, endDate, reportCategory, reportType]);

  const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8', '#82ca9d', '#ffc658', '#8dd1e1'];

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white p-3 rounded-xl shadow-xl border border-gray-100">
          <p className="text-xs font-black text-gray-400 uppercase mb-2">{label}</p>
          {payload.map((entry: any, index: number) => (
            <div key={index} className="flex items-center justify-between gap-4 mb-1">
              <span className="text-xs font-bold text-gray-600 uppercase">{entry.name}:</span>
              <span className="text-xs font-black" style={{ color: entry.fill }}>
                R$ {entry.value.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </span>
            </div>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="min-h-screen bg-[#f8f9fa] flex flex-col">
      {/* Header */}
      <header className="bg-[#0091EA] text-white p-6 flex items-center gap-4 shadow-lg sticky top-0 z-50">
        <button 
          onClick={onBack}
          className="p-2 hover:bg-white/10 rounded-full transition-colors"
        >
          <ChevronLeft size={24} />
        </button>
        <div>
          <h1 className="text-xl font-black uppercase tracking-tighter">Relatórios Detalhados</h1>
          <p className="text-xs text-white/70 font-bold uppercase tracking-widest">Análise completa do seu negócio</p>
        </div>
      </header>

      <main className="flex-1 p-4 md:p-8 flex flex-col gap-8 max-w-7xl mx-auto w-full pb-24">
        
        {/* Custom Report Builder */}
        <section className="bg-white rounded-3xl shadow-sm border border-gray-100 p-6 overflow-hidden">
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-3">
              <div className="bg-blue-500 p-2 rounded-xl text-white">
                <Filter size={20} />
              </div>
              <h2 className="text-sm font-black text-gray-800 uppercase tracking-widest">Relatório Personalizado</h2>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Data Inicial</label>
              <input 
                type="date" 
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="bg-gray-50 border-none rounded-2xl px-4 py-3 text-sm font-bold text-gray-700 focus:ring-2 focus:ring-blue-500 transition-all"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Data Final</label>
              <input 
                type="date" 
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="bg-gray-50 border-none rounded-2xl px-4 py-3 text-sm font-bold text-gray-700 focus:ring-2 focus:ring-blue-500 transition-all"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Categoria</label>
              <select 
                value={reportCategory}
                onChange={(e) => setReportCategory(e.target.value)}
                className="bg-gray-50 border-none rounded-2xl px-4 py-3 text-sm font-bold text-gray-700 focus:ring-2 focus:ring-blue-500 transition-all appearance-none"
              >
                <option value="all">Todas as Categorias</option>
                {categories.map(cat => (
                  <option key={cat.id} value={cat.name}>{cat.name}</option>
                ))}
              </select>
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Tipo</label>
              <select 
                value={reportType}
                onChange={(e) => setReportType(e.target.value as any)}
                className="bg-gray-50 border-none rounded-2xl px-4 py-3 text-sm font-bold text-gray-700 focus:ring-2 focus:ring-blue-500 transition-all appearance-none"
              >
                <option value="all">Todos os Tipos</option>
                <option value="income">Receitas</option>
                <option value="expense">Despesas</option>
              </select>
            </div>
          </div>

          {customReportData && (
            <div className="flex flex-col gap-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-green-50 p-4 rounded-2xl border border-green-100">
                  <p className="text-[10px] font-black text-green-600 uppercase tracking-widest mb-1">Total Recebido</p>
                  <p className="text-xl font-black text-green-700">
                    R$ {customReportData.income.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </p>
                </div>
                <div className="bg-red-50 p-4 rounded-2xl border border-red-100">
                  <p className="text-[10px] font-black text-red-600 uppercase tracking-widest mb-1">Total Pago</p>
                  <p className="text-xl font-black text-red-700">
                    R$ {customReportData.expense.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </p>
                </div>
                <div className={`${customReportData.balance >= 0 ? 'bg-blue-50 border-blue-100' : 'bg-orange-50 border-orange-100'} p-4 rounded-2xl border`}>
                  <p className={`text-[10px] font-black ${customReportData.balance >= 0 ? 'text-blue-600' : 'text-orange-600'} uppercase tracking-widest mb-1`}>Saldo do Período</p>
                  <p className={`text-xl font-black ${customReportData.balance >= 0 ? 'text-blue-700' : 'text-orange-700'}`}>
                    R$ {customReportData.balance.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </p>
                </div>
              </div>

              <div className="mt-4">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Transações no Período ({customReportData.transactions.length})</h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-separate border-spacing-y-2">
                    <thead>
                      <tr className="text-[10px] font-black text-gray-400 uppercase tracking-widest">
                        <th className="px-4 py-2">Data</th>
                        <th className="px-4 py-2">Descrição</th>
                        <th className="px-4 py-2">Categoria</th>
                        <th className="px-4 py-2 text-right">Valor</th>
                      </tr>
                    </thead>
                    <tbody>
                      {customReportData.transactions.length > 0 ? (
                        customReportData.transactions.map((t) => (
                          <tr key={t.id} className="bg-gray-50/50 hover:bg-gray-50 transition-colors group">
                            <td className="px-4 py-3 rounded-l-2xl text-xs font-bold text-gray-500">
                              {format(parseISO(t.date), 'dd/MM/yy')}
                            </td>
                            <td className="px-4 py-3 text-xs font-black text-gray-800 uppercase tracking-tight">
                              {t.description}
                            </td>
                            <td className="px-4 py-3">
                              <span className="text-[10px] font-black text-gray-400 uppercase bg-gray-100 px-2 py-1 rounded-lg">
                                {t.category}
                              </span>
                            </td>
                            <td className={`px-4 py-3 rounded-r-2xl text-xs font-black text-right ${t.type === 'income' ? 'text-green-600' : 'text-red-600'}`}>
                              {t.type === 'income' ? '+' : '-'} R$ {t.amount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={4} className="px-4 py-12 text-center">
                            <div className="flex flex-col items-center gap-2 opacity-20">
                              <FileText size={48} />
                              <p className="text-xs font-black uppercase tracking-widest">Nenhuma transação encontrada</p>
                            </div>
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Daily Report */}
        <section className="bg-white rounded-3xl shadow-sm border border-gray-100 p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="bg-blue-50 p-2 rounded-xl text-blue-500">
              <Calendar size={20} />
            </div>
            <h2 className="text-sm font-black text-gray-800 uppercase tracking-widest">Fluxo Diário (7 Dias)</h2>
          </div>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dailyData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#999', fontWeight: 700 }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#999', fontWeight: 700 }} tickFormatter={(v) => `R$${v}`} />
                <Tooltip content={<CustomTooltip />} cursor={{ fill: '#f8f9fa' }} />
                <Legend iconType="circle" wrapperStyle={{ paddingTop: '20px', fontSize: '10px', fontWeight: 900, textTransform: 'uppercase' }} />
                <Bar dataKey="receita" name="Receita" fill="#4CAF50" radius={[4, 4, 0, 0]} barSize={20} />
                <Bar dataKey="despesa" name="Despesa" fill="#F44336" radius={[4, 4, 0, 0]} barSize={20} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Weekly Report */}
        <section className="bg-white rounded-3xl shadow-sm border border-gray-100 p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="bg-purple-50 p-2 rounded-xl text-purple-500">
              <TrendingUp size={20} />
            </div>
            <h2 className="text-sm font-black text-gray-800 uppercase tracking-widest">Fluxo Semanal (4 Semanas)</h2>
          </div>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#999', fontWeight: 700 }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#999', fontWeight: 700 }} tickFormatter={(v) => `R$${v}`} />
                <Tooltip content={<CustomTooltip />} cursor={{ fill: '#f8f9fa' }} />
                <Legend iconType="circle" wrapperStyle={{ paddingTop: '20px', fontSize: '10px', fontWeight: 900, textTransform: 'uppercase' }} />
                <Bar dataKey="receita" name="Receita" fill="#4CAF50" radius={[6, 6, 0, 0]} barSize={40} />
                <Bar dataKey="despesa" name="Despesa" fill="#F44336" radius={[6, 6, 0, 0]} barSize={40} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Monthly Report */}
        <section className="bg-white rounded-3xl shadow-sm border border-gray-100 p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="bg-orange-50 p-2 rounded-xl text-orange-500">
              <BarChart3 size={20} />
            </div>
            <h2 className="text-sm font-black text-gray-800 uppercase tracking-widest">Fluxo Mensal (6 Meses)</h2>
          </div>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#999', fontWeight: 700 }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#999', fontWeight: 700 }} tickFormatter={(v) => `R$${v}`} />
                <Tooltip content={<CustomTooltip />} cursor={{ fill: '#f8f9fa' }} />
                <Legend iconType="circle" wrapperStyle={{ paddingTop: '20px', fontSize: '10px', fontWeight: 900, textTransform: 'uppercase' }} />
                <Bar dataKey="receita" name="Receita" fill="#4CAF50" radius={[8, 8, 0, 0]} barSize={60} />
                <Bar dataKey="despesa" name="Despesa" fill="#F44336" radius={[8, 8, 0, 0]} barSize={60} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Category Distribution */}
        <section className="bg-white rounded-3xl shadow-sm border border-gray-100 p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="bg-green-50 p-2 rounded-xl text-green-500">
              <PieChartIcon size={20} />
            </div>
            <h2 className="text-sm font-black text-gray-800 uppercase tracking-widest">Despesas por Categoria</h2>
          </div>
          <div className="h-[400px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categoryData}
                  cx="50%"
                  cy="50%"
                  innerRadius={80}
                  outerRadius={120}
                  paddingAngle={8}
                  dataKey="value"
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                >
                  {categoryData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} stroke="none" />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
                <Legend layout="horizontal" verticalAlign="bottom" align="center" iconType="circle" wrapperStyle={{ paddingTop: '40px', fontSize: '10px', fontWeight: 900, textTransform: 'uppercase' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </section>

      </main>
    </div>
  );
};
