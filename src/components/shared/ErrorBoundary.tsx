import React from 'react';
import { AlertTriangle, Home, RotateCw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'An unexpected rendering error occurred.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('CareerConnect runtime boundary caught an error:', error, info);
  }

  handleReload = (): void => {
    window.location.reload();
  };

  handleGoHome = (): void => {
    this.setState({ hasError: false, message: '' });
    window.location.assign('/');
  };

  render(): React.ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="min-h-screen bg-warm dark:bg-[#111513] flex items-center justify-center p-6">
        <div className="cc-card max-w-md w-full p-7 text-center space-y-4">
          <div className="w-12 h-12 rounded-xl bg-terracotta-50 dark:bg-terracotta/20 text-terracotta flex items-center justify-center mx-auto">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-lg font-extrabold text-charcoal dark:text-[#F4F2EC]">
              Something went wrong
            </h1>
            <p className="text-xs sm:text-sm text-charcoal-600 dark:text-[#B5BFB9] mt-1.5 leading-relaxed">
              CareerConnect hit an unexpected error while displaying this screen. Your saved data in
              this browser has not been removed.
            </p>
          </div>
          {this.state.message && (
            <details className="text-left text-[11px] bg-warm-100 dark:bg-[#141916] border border-[#E4DFD4] dark:border-[#2C3530] rounded-lg p-3">
              <summary className="cursor-pointer font-bold text-charcoal-600 dark:text-[#C8CFCB]">
                Technical details
              </summary>
              <p className="mt-2 font-mono text-[#8F302B] dark:text-[#E8918C] break-words">
                {this.state.message}
              </p>
            </details>
          )}
          <div className="flex items-center justify-center gap-2.5 pt-1">
            <button type="button" onClick={this.handleReload} className="cc-btn-primary">
              <RotateCw className="w-4 h-4" />
              Reload Page
            </button>
            <button type="button" onClick={this.handleGoHome} className="cc-btn-secondary">
              <Home className="w-4 h-4" />
              Return Home
            </button>
          </div>
        </div>
      </div>
    );
  }
}
