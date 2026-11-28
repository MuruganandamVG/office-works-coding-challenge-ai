import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import type { Product } from "../api/types.js";
import { apiClient } from "../api/client.js";
import { ProductGrid } from "../components/ProductGrid.js";
import { ViewState } from "../components/ViewState.js";

export function SearchPage() {
  const [searchParams] = useSearchParams();
  const query = (searchParams.get("q") ?? "").trim();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(Boolean(query));
  const [error, setError] = useState<string | null>(null);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let active = true;
    if (!query) {
      setProducts([]);
      setError(null);
      setLoading(false);
      return () => {
        active = false;
      };
    }

    setLoading(true);
    setError(null);
    void apiClient.searchProducts(query)
      .then((result) => {
        if (active) {
          setProducts(result);
        }
      })
      .catch((reason: unknown) => {
        if (active) {
          setError(reason instanceof Error ? reason.message : "Could not search products.");
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [query, reload]);

  return (
    <>
      <p className="page-eyebrow">Search the collection</p>
      <h1 className="page-title">
        {query ? `Results for “${query}”` : "Search the collection"}
      </h1>
      {!query && (
        <p className="view-state" role="status">Enter a search term to find products.</p>
      )}
      {query && (
        <>
          <ViewState
            empty={!loading && !error && products.length === 0}
            emptyMessage={`No products found for “${query}”.`}
            error={error}
            loading={loading}
            onRetry={() => setReload((value) => value + 1)}
          />
          {!loading && !error && products.length > 0 && <ProductGrid products={products} />}
        </>
      )}
    </>
  );
}
