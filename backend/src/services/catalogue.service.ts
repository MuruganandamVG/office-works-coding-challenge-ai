import type { Product } from "../models/product.js";
import type { ProductProvider } from "../providers/product/ProductProvider.js";

export interface CategoryProducts {
  topRated: Product[];
  more: Product[];
}

export class CatalogueService {
  constructor(
    private readonly products: ProductProvider,
    private readonly featuredProductIds: string[],
    private readonly topRatedPerCategory: number
  ) {
    if (!Number.isInteger(topRatedPerCategory) || topRatedPerCategory < 0) {
      throw new RangeError("Top-rated product count must be a non-negative integer");
    }
  }

  async getFeatured(): Promise<Product[]> {
    const products = await this.products.listProducts();
    const byId = new Map(products.map((product) => [String(product.id), product]));
    return this.featuredProductIds.flatMap((id) => {
      const product = byId.get(id);
      return product ? [product] : [];
    });
  }

  listCategories(): Promise<string[]> {
    return this.products.listCategories();
  }

  async getCategoryProducts(name: string): Promise<CategoryProducts | null> {
    const categories = await this.products.listCategories();
    if (!categories.includes(name)) {
      return null;
    }

    const products = await this.products.listProducts();
    const ranked = products
      .filter((product) => product.category === name)
      .sort((left, right) => (
        right.rating.rate - left.rating.rate
        || right.rating.count - left.rating.count
      ));

    return {
      topRated: ranked.slice(0, this.topRatedPerCategory),
      more: ranked.slice(this.topRatedPerCategory)
    };
  }

  async searchProducts(term: string): Promise<Product[]> {
    const normalizedTerm = term.toLowerCase();
    const products = await this.products.listProducts();
    return products.filter((product) => (
      product.title.toLowerCase().includes(normalizedTerm)
      || product.description.toLowerCase().includes(normalizedTerm)
      || product.category.toLowerCase().includes(normalizedTerm)
    ));
  }

  getProduct(id: string): Promise<Product | null> {
    return this.products.getProduct(id);
  }
}
