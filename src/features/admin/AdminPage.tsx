import { isSupabaseConfigured } from "../../data/supabase";
import { useCatalog } from "../cardapio/useMenu";
import { AdminPanel } from "./AdminPanel";

export default function AdminPage() {
  const { catalog, loading, loadError, retry, refreshCatalog } = useCatalog();

  if (!isSupabaseConfigured) {
    return (
      <main className="status-screen">
        <section className="status-card">
          <p className="eyebrow">Configuração necessária</p>
          <h1>Supabase não configurado</h1>
          <p>
            Defina <code>VITE_SUPABASE_URL</code> e <code>VITE_SUPABASE_ANON_KEY</code> nas
            variáveis de ambiente e execute os arquivos de <code>supabase/</code> no Supabase.
          </p>
        </section>
      </main>
    );
  }

  if (loading) {
    return (
      <main className="status-screen">
        <p className="status-text" role="status">
          Carregando painel…
        </p>
      </main>
    );
  }

  if (loadError || !catalog) {
    return (
      <main className="status-screen">
        <section className="status-card">
          <p className="eyebrow">Não foi possível carregar</p>
          <h1>Painel indisponível</h1>
          <p role="alert">{loadError || "Catálogo não encontrado."}</p>
          <button className="button button-primary" type="button" onClick={retry}>
            Tentar novamente
          </button>
        </section>
      </main>
    );
  }

  return <AdminPanel catalog={catalog} onRefresh={refreshCatalog} />;
}
