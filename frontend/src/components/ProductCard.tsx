import { Link } from "react-router-dom";
import type { Product } from "../api/types.js";

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  return (
    <article className="product-card">
      <Link
        aria-label={`View ${product.title}`}
        className="product-card__link"
        to={`/products/${product.id}`}
      >
        <div className="product-card__image-wrap">
          <img
            alt={product.title}
            className="product-card__image"
            loading="lazy"
            src={product.image}
          />
        </div>
        <div className="product-card__content">
          <p className="product-card__category">{product.category}</p>
          <h3 className="product-card__title">{product.title}</h3>
          <div className="product-card__meta">
            <span className="product-card__price">${product.price.toFixed(2)}</span>
            <span aria-label={`${product.rating.rate} out of 5 stars`}>
              <span aria-hidden="true">★</span> {product.rating.rate}
            </span>
          </div>
        </div>
      </Link>
    </article>
  );
}
