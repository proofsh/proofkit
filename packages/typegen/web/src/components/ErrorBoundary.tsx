import { AlertTriangle } from "lucide-react";
import type { ErrorInfo, ReactNode } from "react";
import { Component } from "react";
import { Button } from "./ui/button";

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  error: Error | null;
  errorInfo: ErrorInfo | null;
  hasError: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
    };
  }

  static getDerivedStateFromError(error: Error): Partial<State> {
    return {
      hasError: true,
      error,
    };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("ErrorBoundary caught an error:", error, errorInfo);
    this.setState({
      error,
      errorInfo,
    });
  }

  handleReset = () => {
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null,
    });
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <div className="bg-background flex min-h-screen items-center justify-center p-4">
          <div className="border-destructive/50 bg-destructive/10 w-full max-w-2xl rounded-lg border p-6">
            <div className="mb-4 flex items-center gap-3">
              <AlertTriangle className="text-destructive h-6 w-6" />
              <h2 className="text-destructive text-2xl font-semibold">Something went wrong</h2>
            </div>
            <p className="text-destructive/90 mb-4">
              An unexpected error occurred. Please try refreshing the page or contact support if the problem persists.
            </p>
            {this.state.error && (
              <details className="mb-4">
                <summary className="text-muted-foreground hover:text-foreground mb-2 cursor-pointer text-sm">
                  Error details
                </summary>
                <div className="bg-muted max-h-64 overflow-auto rounded-md p-4 font-mono text-sm">
                  <div className="text-destructive mb-2 font-semibold">
                    {this.state.error.name}: {this.state.error.message}
                  </div>
                  {this.state.error.stack && (
                    <pre className="text-xs whitespace-pre-wrap">{this.state.error.stack}</pre>
                  )}
                  {this.state.errorInfo && (
                    <div className="border-border mt-4 border-t pt-4">
                      <div className="text-muted-foreground mb-2 font-semibold">Component Stack:</div>
                      <pre className="text-xs whitespace-pre-wrap">{this.state.errorInfo.componentStack}</pre>
                    </div>
                  )}
                </div>
              </details>
            )}
            <div className="flex gap-2">
              <Button onClick={this.handleReset} variant="primary">
                Try again
              </Button>
              <Button onClick={() => window.location.reload()} variant="outline">
                Reload page
              </Button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
