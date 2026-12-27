import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || '页面渲染出现意外错误',
    };
  }

  componentDidCatch(error: Error): void {
    console.error('Application ErrorBoundary caught:', error);
  }

  handleReset = (): void => {
    this.setState({ hasError: false, message: '' });
  };

  render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FAFAFB] text-[#111318] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-white border border-[#E4E6EB] rounded-2xl p-8">
            <h1 className="text-xl font-semibold tracking-tight text-[#111318]">
              画廊加载遇到问题
            </h1>
            <p className="mt-3 text-sm text-[#525866] leading-relaxed">
              请重试刷新当前视图。如果这是云端权限或网络波动导致的问题，重新登录后通常可恢复正常。
            </p>
            <p className="mt-4 text-xs font-mono text-[#6B7280] bg-[#F4F5F7] p-3 rounded-lg break-all">
              {this.state.message}
            </p>
            <div className="mt-6 flex items-center gap-3">
              <button
                type="button"
                onClick={this.handleReset}
                className="px-4 py-2 text-sm font-medium bg-[#111318] text-white rounded-lg hover:bg-[#272B36] transition-colors whitespace-nowrap shrink-0"
              >
                重试加载
              </button>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="px-4 py-2 text-sm font-medium text-[#111318] border border-[#E4E6EB] rounded-lg hover:bg-[#F4F5F7] transition-colors whitespace-nowrap shrink-0"
              >
                刷新页面
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
