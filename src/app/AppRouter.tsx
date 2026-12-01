import AdminPage from "../features/admin/AdminPage";
import { MenuPage } from "../features/cardapio/MenuPage";
import { isAdminRoute } from "./routes";

export function AppRouter() {
  return isAdminRoute() ? <AdminPage /> : <MenuPage />;
}
