import { Component } from 'react';
import type { ReactNode } from 'react';
import { Button } from '../components/ui/button';

/** What React's hooks throw when the app's React isn't the copy that renders it. */
const TWO_REACTS = /Invalid hook call|of null \(reading 'use/;

interface AppErrorBoundaryProps {
  readonly appName: string;
  readonly onRetry: () => void;
  readonly children: ReactNode;
}

interface AppErrorBoundaryState {
  readonly message: string | undefined;
}

/** Shows an error card in place of an app that throws, so Offtab keeps working. */
export class AppErrorBoundary extends Component<AppErrorBoundaryProps, AppErrorBoundaryState> {
  override state: AppErrorBoundaryState = { message: undefined };

  static getDerivedStateFromError(error: unknown): AppErrorBoundaryState {
    return { message: error instanceof Error ? error.message : String(error) };
  }

  private readonly retry = (): void => {
    this.props.onRetry();
    this.setState({ message: undefined });
  };

  override render(): ReactNode {
    const { message } = this.state;
    if (message === undefined) return this.props.children;
    return (
      <div className="px-7 py-6">
        <div
          role="alert"
          className="flex max-w-140 flex-col items-start gap-3 rounded-lg border border-line bg-panel p-5"
        >
          <h1 className="m-0 text-[15px] font-semibold">{this.props.appName} stopped working</h1>
          <p className="m-0 font-mono text-xs text-muted wrap-anywhere">{message}</p>
          {TWO_REACTS.test(message) && (
            <p className="m-0">Leave react and react-dom out of the app's bundle.</p>
          )}
          <Button onClick={this.retry}>Try again</Button>
        </div>
      </div>
    );
  }
}
