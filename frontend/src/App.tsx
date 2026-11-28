import { Route, Routes } from "react-router-dom";
import { SiteLayout } from "./components/SiteLayout.js";
import { CategoryPage } from "./pages/CategoryPage.js";
import { HomePage } from "./pages/HomePage.js";
import { ProductPage } from "./pages/ProductPage.js";
import { SearchPage } from "./pages/SearchPage.js";

export function App() {
  return (
    <Routes>
      <Route element={<SiteLayout />} path="/">
        <Route element={<HomePage />} index />
        <Route element={<CategoryPage />} path="categories/:name" />
        <Route element={<SearchPage />} path="search" />
        <Route element={<ProductPage />} path="products/:id" />
      </Route>
      <Route
        element={(
          <main className="page-shell page-content">
            <h1 className="page-title">Page not found</h1>
            <p className="page-description">The page you’re looking for doesn’t exist.</p>
          </main>
        )}
        path="*"
      />
    </Routes>
  );
}
