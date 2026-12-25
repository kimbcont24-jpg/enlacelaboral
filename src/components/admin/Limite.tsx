/** Si una sección falla, falla ella sola: el menú y el resto del panel siguen funcionando. */
import { Component, type ReactNode } from "react";
import { RefreshCw } from "lucide-react";

export class Limite extends Component<{ children: ReactNode }, { fallo: boolean }> {
  override state = { fallo: false };
  static getDerivedStateFromError() { return { fallo: true }; }
  override componentDidCatch(e: unknown) { console.error("Sección del panel:", e); }
  override render() {
    if (!this.state.fallo) return this.props.children;
    return (
      <div role="alert" className="rounded-3xl bg-surface px-6 py-14 text-center">
        <h2 className="text-xl font-extrabold">Esta sección no abrió bien</h2>
        <p className="mt-1.5 text-muted-foreground">El resto del panel sigue funcionando. Inténtalo otra vez.</p>
        <button type="button" onClick={() => this.setState({ fallo: false })} className="mt-5 inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-5 text-sm font-bold text-primary-foreground"><RefreshCw className="size-4" aria-hidden="true" />Intentar de nuevo</button>
      </div>
    );
  }
}
