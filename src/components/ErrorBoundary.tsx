import * as React from 'react';
import { AlertTriangle, RefreshCw, Home, Terminal } from 'lucide-react';

interface Props {
  children: React.ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: React.ErrorInfo | null;
}

class ErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null
    };
  }

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error, errorInfo: null };
  }

  public componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('Uncaught error:', error, errorInfo);
    this.setState({ errorInfo });
  }

  private handleReset = () => {
    window.location.reload();
  };

  private handleGoHome = () => {
    window.location.href = '/';
  };

  public render() {
    const { hasError, error, errorInfo } = this.state;
    if (hasError) {
      return (
        <div className="min-h-screen bg-[#0a0a1a] flex items-center justify-center p-6 text-white font-sans">
          <div className="max-w-2xl w-full bg-[#16213e] border-2 border-red-500/30 rounded-[2.5rem] p-10 shadow-[0_0_100px_rgba(239,68,68,0.2)] relative overflow-hidden">
            {/* Background Glow */}
            <div className="absolute -top-24 -right-24 w-64 h-64 bg-red-500/10 blur-[80px] rounded-full" />
            
            <div className="relative z-10">
              <div className="flex items-center gap-4 mb-8">
                <div className="p-4 bg-red-500/20 rounded-2xl border border-red-500/30">
                  <AlertTriangle size={40} className="text-red-500" />
                </div>
                <div>
                  <h1 className="text-3xl font-black tracking-tighter uppercase">Program Error</h1>
                  <p className="text-red-400/60 text-xs font-bold uppercase tracking-widest">System Exception Detected</p>
                </div>
              </div>

              <div className="bg-black/40 rounded-3xl p-6 mb-8 border border-white/5 font-mono text-sm overflow-hidden">
                <div className="flex items-center gap-2 mb-4 text-gray-500 border-b border-white/5 pb-2">
                  <Terminal size={14} />
                  <span className="text-[10px] uppercase font-bold tracking-widest">Error Stack Trace</span>
                </div>
                <div className="max-h-[200px] overflow-y-auto text-red-400/80 leading-relaxed scrollbar-thin scrollbar-thumb-white/10">
                  <p className="font-bold mb-2 text-red-500">{error?.toString()}</p>
                  <pre className="text-[10px] whitespace-pre-wrap">
                    {errorInfo?.componentStack}
                  </pre>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <button 
                  onClick={this.handleReset}
                  className="flex items-center justify-center gap-3 py-4 bg-white/5 hover:bg-white/10 border border-white/10 rounded-2xl font-black text-sm tracking-widest transition-all active:scale-95"
                >
                  <RefreshCw size={18} /> RESTART APP
                </button>
                <button 
                  onClick={this.handleGoHome}
                  className="flex items-center justify-center gap-3 py-4 bg-red-600 hover:bg-red-700 rounded-2xl font-black text-sm tracking-widest transition-all active:scale-95 shadow-lg shadow-red-600/20"
                >
                  <Home size={18} /> GO TO HOME
                </button>
              </div>

              <p className="mt-8 text-center text-[10px] text-gray-600 uppercase tracking-[0.3em] font-bold">
                If the error persists, please contact the administrator.
              </p>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
