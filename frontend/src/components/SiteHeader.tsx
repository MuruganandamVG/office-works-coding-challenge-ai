import { useEffect, useState, type FormEvent } from "react";
import { NavLink, Link, useNavigate } from "react-router-dom";
import { apiClient } from "../api/client.js";

export function SiteHeader() {
  const navigate = useNavigate();
  const [categories, setCategories] = useState<string[]>([]);
  const [categoryError, setCategoryError] = useState(false);
  const [query, setQuery] = useState("");

  useEffect(() => {
    let active = true;
    void apiClient.getCategories()
      .then((result) => {
        if (active) {
          setCategories(result);
        }
      })
      .catch(() => {
        if (active) {
          setCategoryError(true);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const term = query.trim();
    if (!term) {
      return;
    }
    navigate(`/search?q=${encodeURIComponent(term)}`);
  }

  return (
    <header className="site-header">
      <div className="site-header__inner page-shell">
        <Link aria-label="Let's Commerce home" className="brand" to="/">
          <span aria-hidden="true" className="brand__mark">L</span>
          <span>Let's Commerce</span>
        </Link>

        <nav aria-label="Product categories" className="primary-nav category-nav">
          <NavLink
            className={({ isActive }) => (
              isActive ? "primary-nav__link primary-nav__link--active" : "primary-nav__link"
            )}
            end
            to="/"
          >
            Discover
          </NavLink>
          {categories.map((category) => (
            <NavLink
              className={({ isActive }) => (
                isActive ? "primary-nav__link primary-nav__link--active" : "primary-nav__link"
              )}
              key={category}
              to={`/categories/${encodeURIComponent(category)}`}
            >
              {category}
            </NavLink>
          ))}
          {categoryError && (
            <p className="category-nav__status category-nav__status--error" role="status">
              Categories unavailable
            </p>
          )}
        </nav>

        <form className="search-form" onSubmit={submitSearch} role="search">
          <label className="visually-hidden" htmlFor="site-search">Search products</label>
          <input
            autoComplete="off"
            className="search-form__input"
            id="site-search"
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search the catalogue"
            type="search"
            value={query}
          />
          <button
            aria-label="Submit search"
            className="search-form__button"
            disabled={!query.trim()}
            type="submit"
          >
            <span aria-hidden="true">⌕</span>
          </button>
        </form>
      </div>
    </header>
  );
}
