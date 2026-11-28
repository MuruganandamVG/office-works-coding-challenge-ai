interface ViewStateProps {
  loading: boolean;
  error: string | null;
  empty: boolean;
  emptyMessage: string;
  onRetry: () => void;
  loadingKind?: "grid" | "detail";
}

function ProductGridSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading products" className="skeleton-grid" role="status">
      <span className="visually-hidden">Loading products</span>
      {Array.from({ length: 5 }, (_, index) => (
        <div aria-hidden="true" className="product-skeleton" key={index}>
          <div className="skeleton-block product-skeleton__image" />
          <div className="product-skeleton__content">
            <div className="skeleton-block skeleton-line skeleton-line--short" />
            <div className="skeleton-block skeleton-line" />
            <div className="skeleton-block skeleton-line skeleton-line--medium" />
          </div>
        </div>
      ))}
    </div>
  );
}

function ProductDetailSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading product details"
      className="product-detail-skeleton"
      role="status"
    >
      <span className="visually-hidden">Loading product details</span>
      <div aria-hidden="true" className="skeleton-block product-detail-skeleton__image" />
      <div aria-hidden="true" className="product-detail-skeleton__content">
        <div className="skeleton-block skeleton-line skeleton-line--short" />
        <div className="skeleton-block skeleton-line skeleton-line--heading" />
        <div className="skeleton-block skeleton-line skeleton-line--medium" />
        <div className="skeleton-block skeleton-line skeleton-line--price" />
        <div className="skeleton-block skeleton-line" />
        <div className="skeleton-block skeleton-line" />
      </div>
    </div>
  );
}

export function ViewState({
  loading,
  error,
  empty,
  emptyMessage,
  onRetry,
  loadingKind = "grid"
}: ViewStateProps) {
  if (loading) {
    return loadingKind === "detail" ? <ProductDetailSkeleton /> : <ProductGridSkeleton />;
  }

  if (error) {
    return (
      <div className="view-state view-state--error" role="alert">
        <p>{error}</p>
        <button className="button button--secondary" onClick={onRetry} type="button">
          Try again
        </button>
      </div>
    );
  }

  if (empty) {
    return <p className="view-state" role="status">{emptyMessage}</p>;
  }

  return null;
}
