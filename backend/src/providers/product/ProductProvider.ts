import type { Product } from "../../models/product.js";

export interface ProductProvider {
  listProducts(): Promise<Product[]>;
  getProduct(id: string): Promise<Product | null>;
  listCategories(): Promise<string[]>;
}
