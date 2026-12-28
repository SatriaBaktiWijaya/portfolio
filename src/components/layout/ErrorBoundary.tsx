import { Component, type ErrorInfo, type ReactNode } from 'react';
import { RefreshCw, Home } from 'lucide-react';
import { reportRuntimeError } from '@/utils/errorReporter';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {
    hasError: false,
    errorMessage: '',
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'Unexpected rendering error',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    reportRuntimeError(error, 'boundary', info.componentStack ?? undefined);
  }

  handleReload = () => {
    window.location.reload();
  };

  handleGoHome = () => {
    window.location.assign('/');
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="min-h-screen flex items-center justify-center bg-white px-4 py-16 text-[#0b0d10]">
        <div className="w-full max-w-[440px] overflow-hidden rounded-[24px] border border-[rgba(11,13,16,0.1)] bg-[#f6f8fb] shadow-[0_18px_48px_rgba(11,13,16,0.08)]">
          <div className="h-4 w-full" aria-hidden="true">
            <svg
              viewBox="0 0 160 8"
              preserveAspectRatio="none"
              shapeRendering="crispEdges"
              className="block h-full w-full"
            >
              <rect width="160" height="8" fill="#bce6ff" />
              <rect width="160" height="4" fill="#57c1ff" />
              <rect width="160" height="2" fill="#0099ff" />
              <rect x="24" y="3" width="20" height="3" fill="#ffffff" />
              <rect x="102" y="4" width="26" height="3" fill="#ffffff" />
            </svg>
          </div>

          <div className="p-6 sm:p-7 text-center">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#0077d4]">
              Unexpected glitch
            </p>
            <h1 className="mt-2 font-display italic text-4xl leading-tight text-[#0b0d10]">
              Something went off-course.
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-[#4b5563]">
              A quick refresh usually puts the clouds back in place.
            </p>

            {import.meta.env.DEV && this.state.errorMessage && (
              <p className="mt-3 rounded-xl border border-[rgba(11,13,16,0.08)] bg-white px-3 py-2 text-left text-xs text-[#526071] break-words">
                {this.state.errorMessage}
              </p>
            )}

            <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={this.handleReload}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-[#0b0d10] px-5 text-sm font-medium text-white hover:bg-neutral-800 transition-colors"
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                <span>Reload page</span>
              </button>
              <button
                type="button"
                onClick={this.handleGoHome}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-full border border-[rgba(11,13,16,0.14)] bg-white px-5 text-sm font-medium text-[#0b0d10] hover:bg-slate-50 transition-colors"
              >
                <Home className="h-4 w-4" aria-hidden="true" />
                <span>Return home</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }
}
