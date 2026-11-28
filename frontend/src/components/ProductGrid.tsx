import type { Product } from "../api/types.js";
import { ProductCard } from "./ProductCard.js";

interface ProductGridProps {
  products: Product[];
}

export function ProductGrid({ products }: ProductGridProps) {
  return (
    <ul className="product-grid">
      {products.map((product) => (
        <li className="product-grid__item" key={product.id}>
          <ProductCard product={product} />
        </li>
      ))}
    </ul>
  );
}
