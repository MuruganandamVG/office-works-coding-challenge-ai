import { Link, Outlet } from "react-router-dom";
import { SiteHeader } from "./SiteHeader.js";

export function SiteLayout() {
  return (
    <>
      <SiteHeader />
      <main className="page-shell page-content">
        <Outlet />
      </main>
      <footer className="site-footer">
        <div className="site-footer__inner page-shell">
          <Link className="brand" to="/">Let's Commerce</Link>
          <span>Thoughtful finds for everyday living.</span>
        </div>
      </footer>
    </>
  );
}
