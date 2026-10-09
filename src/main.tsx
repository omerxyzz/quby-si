import { Component, StrictMode, type ErrorInfo, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { initAnalytics } from "./lib/analytics";
import "@fontsource/inter/400.css";
import "@fontsource/inter/500.css";
import "@fontsource/inter/600.css";
import "@fontsource/inter/700.css";
import "@fontsource/quicksand/600.css";
import "@fontsource/quicksand/700.css";
import App from "./App";
import "./index.css";

/** Render çöküşlerinde boş beyaz sayfa yerine net bir kurtarma ekranı gösterir. */
class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("[Quby.si] render hatası:", error, info.componentStack);
  }

  render() {
    if (this.state.error) {
      return (
        <div className="grid min-h-screen place-items-center bg-[#f8f9fc] px-4">
          <div className="w-full max-w-sm rounded-2xl border border-[#e9ebf2] bg-white p-6 text-center shadow-lg">
            <p className="text-lg font-semibold text-[#202333]">Bir şeyler ters gitti</p>
            <p className="mt-2 text-[13px] leading-relaxed text-[#7b8194]">
              Sayfa yüklenirken bir hata oluştu. Yenilemek genellikle sorunu çözer.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 inline-flex h-10 items-center justify-center rounded-xl bg-[#7567f8] px-5 text-sm font-medium text-white transition-colors hover:bg-[#6556e8]"
            >
              Sayfayı yenile
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

initAnalytics();
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>,
);
