import { Component, type ErrorInfo, type ReactNode } from "react";
import { useLocation } from "react-router-dom";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

class AdminErrorBoundaryInner extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("[AdminErrorBoundary]", error, info.componentStack);
  }

  private handleReset = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex flex-col items-center justify-center min-h-[40vh] text-center px-4 gap-4">
          <AlertTriangle size={40} className="text-destructive" />
          <div>
            <h2 className="text-lg font-semibold text-foreground mb-1">Đã xảy ra lỗi</h2>
            <p className="text-sm text-muted-foreground max-w-sm">
              {this.state.error?.message ?? "Đã xảy ra lỗi không mong muốn trên trang này."}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Button variant="outline" size="sm" onClick={this.handleReset}>
              Thử lại
            </Button>
            <a
              href="/quan-tri"
              className="text-sm font-medium underline text-[hsl(var(--brand))] hover:opacity-80 transition-opacity"
            >
              Quay về Bảng Điều Khiển
            </a>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

// Keying the class boundary by pathname forces React to remount it on every
// route change, which clears any latched error state. This is why clicking
// another sidebar link after an error now recovers without a full page reload.
export function AdminErrorBoundary({ children }: Props) {
  const { pathname } = useLocation();
  return (
    <AdminErrorBoundaryInner key={pathname}>{children}</AdminErrorBoundaryInner>
  );
}
