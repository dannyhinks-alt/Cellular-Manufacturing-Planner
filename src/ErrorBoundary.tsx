import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  error: Error | null;
}

/**
 * Last-resort guard around the whole app: if mounting or rendering throws
 * (a corrupted offline bundle, a browser lacking some feature, a genuine
 * bug), this shows a clean message instead of a blank page, and logs the
 * real error to the console for diagnosis.
 */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    // eslint-disable-next-line no-console
    console.error('Cellular-Manufacturing-Planner failed to start:', error, info.componentStack);
  }

  private reload = () => window.location.reload();

  render(): ReactNode {
    const { error } = this.state;
    if (!error) return this.props.children;
    return (
      <div className="flex h-full min-h-screen items-center justify-center bg-white px-6">
        <div className="max-w-md rounded-2xl border border-slate-200 p-6 text-center shadow-pop">
          <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-red-50 text-red-600">!</div>
          <h1 className="text-[15px] font-semibold text-slate-900">Cellular-Manufacturing-Planner couldn't start</h1>
          <p className="mt-2 text-[12.5px] leading-relaxed text-slate-600">
            Something went wrong while loading the application. Your saved cell study is untouched. Try reloading the page.
          </p>
          <p className="mt-2 break-words rounded-lg bg-slate-50 p-2 text-left font-mono text-[11px] text-slate-500">{error.message}</p>
          <button
            type="button"
            onClick={this.reload}
            className="mt-4 inline-flex h-9 items-center justify-center rounded-lg bg-slate-900 px-4 text-[12.5px] font-medium text-white hover:bg-slate-800"
          >
            Reload
          </button>
        </div>
      </div>
    );
  }
}
