import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import type { CategoryProducts } from "../api/types.js";
import { apiClient } from "../api/client.js";
import { ProductGrid } from "../components/ProductGrid.js";
import { ViewState } from "../components/ViewState.js";

export function CategoryPage() {
  const { name } = useParams();
  const category = name ?? "Category";
  const [products, setProducts] = useState<CategoryProducts>({ topRated: [], more: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    void apiClient.getCategoryProducts(category)
      .then((result) => {
        if (active) {
          setProducts(result);
        }
      })
      .catch((reason: unknown) => {
        if (active) {
          setError(reason instanceof Error ? reason.message : "Could not load this category.");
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
  }, [category, reload]);

  const hasProducts = products.topRated.length + products.more.length > 0;

  return (
    <>
      <p className="page-eyebrow">Browse the collection</p>
      <h1 className="page-title">{category}</h1>
      <ViewState
        empty={!loading && !error && !hasProducts}
        emptyMessage={`No products are available in ${category} right now.`}
        error={error}
        loading={loading}
        onRetry={() => setReload((value) => value + 1)}
      />
      {!loading && !error && hasProducts && (
        <>
          <section aria-labelledby="category-top-rated" className="catalogue-section">
            <h2 className="section-title" id="category-top-rated">Top rated</h2>
            {products.topRated.length > 0
              ? <ProductGrid products={products.topRated} />
              : <p className="view-state" role="status">No top-rated products in this category.</p>}
          </section>
          <section aria-labelledby="category-more" className="catalogue-section">
            <h2 className="section-title" id="category-more">More in {category}</h2>
            {products.more.length > 0
              ? <ProductGrid products={products.more} />
              : <p className="view-state" role="status">No additional products in this category.</p>}
          </section>
        </>
      )}
    </>
  );
}
