import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-6 text-center">
          <div className="w-20 h-20 bg-red-100 text-red-600 rounded-full flex items-center justify-center mb-6">
            <AlertTriangle size={40} />
          </div>
          <h1 className="text-2xl font-black text-gray-800 uppercase tracking-tight mb-2">Ops! Algo deu errado</h1>
          <p className="text-gray-500 max-w-md mb-8">
            Ocorreu um erro inesperado. Tente recarregar a página para continuar.
          </p>
          <button
            onClick={() => window.location.reload()}
            className="bg-[#0091EA] text-white px-8 py-4 rounded-2xl font-black shadow-xl hover:bg-[#00b0ff] transition-all active:scale-95 flex items-center gap-3"
          >
            <RefreshCw size={20} />
            RECARREGAR PÁGINA
          </button>
          {process.env.NODE_ENV === 'development' && (
            <pre className="mt-8 p-4 bg-gray-100 rounded-lg text-left text-xs text-red-500 overflow-auto max-w-full">
              {this.state.error?.message}
            </pre>
          )}
        </div>
      );
    }

    return this.props.children;
  }
}
