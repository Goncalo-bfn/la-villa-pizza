export function isAdminRoute(): boolean {
  return window.location.pathname.replace(/\/+$/, "") === "/admin";
}
