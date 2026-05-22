import React, { Component, ReactNode } from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
  showConfirm: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null, showConfirm: false };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error("ErrorBoundary caught an error", error, errorInfo);
  }

  performHardReset = () => {
    try {
      localStorage.clear();
      sessionStorage.clear();
      window.location.reload();
    } catch (e) {
      console.error("Failed to clear storage", e);
      window.location.href = window.location.origin;
    }
  };

  render() {
    if (this.state.hasError) {
      const errorMsg = this.state.error instanceof Error ? this.state.error.message : String(this.state.error);
      const errorStack = this.state.error instanceof Error ? this.state.error.stack : 'No stack trace';

      return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
          <div className="bg-white p-8 rounded-[2.5rem] shadow-xl max-w-md w-full border border-red-100">
            <div className="text-center mb-6">
              <div className="bg-red-100 w-20 h-20 rounded-[2rem] flex items-center justify-center text-red-600 mx-auto mb-6 shadow-Inner">
                <AlertCircle size={40} />
              </div>
              <h2 className="text-3xl font-black text-slate-900 mb-2 tracking-tighter">APP RECOVERY</h2>
              <p className="text-sm text-slate-500 font-medium">
                The application encountered an unexpected issue.
              </p>
            </div>

            <div className="bg-slate-50 p-4 rounded-2xl mb-8 overflow-hidden">
              <p className="text-[10px] font-mono text-slate-400 uppercase mb-2 tracking-widest">Error Details</p>
              <p className="text-xs font-mono text-rose-600 break-words mb-2 font-bold">{errorMsg}</p>
              <details className="mt-2">
                <summary className="text-[10px] text-slate-400 cursor-pointer hover:text-slate-600">View Stack Trace</summary>
                <pre className="text-[8px] text-slate-400 mt-2 overflow-auto max-h-32 whitespace-pre-wrap">
                  {errorStack}
                </pre>
              </details>
            </div>
            
            <div className="space-y-3">
              {!this.state.showConfirm ? (
                <>
                  <button 
                    onClick={() => window.location.reload()}
                    className="w-full bg-slate-900 text-white font-bold py-4 rounded-2xl hover:bg-slate-800 transition-all flex items-center justify-center gap-2"
                  >
                    <RefreshCw size={18} />
                    Try Reloading
                  </button>
                  <button 
                    onClick={() => this.setState({ showConfirm: true })}
                    className="w-full bg-white text-rose-600 border border-rose-100 font-bold py-4 rounded-2xl hover:bg-rose-50 transition-all"
                  >
                    Hard Reset (Fix Permanently)
                  </button>
                </>
              ) : (
                <div className="bg-rose-50 p-6 rounded-3xl border border-rose-100 animate-in fade-in zoom-in duration-300">
                  <p className="text-sm font-bold text-rose-900 mb-4">Are you sure? This will delete all local logs.</p>
                  <div className="flex gap-2">
                    <button 
                      onClick={this.performHardReset}
                      className="flex-1 bg-rose-600 text-white font-bold py-3 rounded-xl hover:bg-rose-700 transition-all"
                    >
                      Yes, Reset
                    </button>
                    <button 
                      onClick={() => this.setState({ showConfirm: false })}
                      className="flex-1 bg-white text-slate-600 border border-slate-200 font-bold py-3 rounded-xl hover:bg-slate-50 transition-all"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      );
    }

    return this.props.children; 
  }
}
