import { useEffect, useState } from "react";
import type { Product } from "../api/types.js";
import { apiClient } from "../api/client.js";
import { ProductGrid } from "../components/ProductGrid.js";
import { ViewState } from "../components/ViewState.js";

export function HomePage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    void apiClient.getFeatured()
      .then((result) => {
        if (active) {
          setProducts(result);
        }
      })
      .catch((reason: unknown) => {
        if (active) {
          setError(reason instanceof Error ? reason.message : "Could not load featured products.");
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
  }, [reload]);

  return (
    <>
      <p className="page-eyebrow">The collection</p>
      <h1 className="page-title home-title">Discover something well made.</h1>
      <p className="page-description">
        Explore considered finds for home, style, and everyday living.
      </p>
      <section aria-labelledby="featured-title" className="catalogue-section">
        <div className="section-heading">
          <div>
            <p className="page-eyebrow">Curated for you</p>
            <h2 className="section-title" id="featured-title">Top rated</h2>
          </div>
        </div>
        <ViewState
          empty={!loading && !error && products.length === 0}
          emptyMessage="No featured products are available right now."
          error={error}
          loading={loading}
          onRetry={() => setReload((value) => value + 1)}
        />
        {!loading && !error && products.length > 0 && <ProductGrid products={products} />}
      </section>
    </>
  );
}
