import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../src/App.js";
import { apiClient } from "../src/api/client.js";

vi.mock("../src/api/client.js", () => ({
  apiClient: {
    getCategories: vi.fn(),
    getFeatured: vi.fn(),
    getCategoryProducts: vi.fn(),
    searchProducts: vi.fn(),
    getProduct: vi.fn(),
    submitEnquiry: vi.fn()
  }
}));

const products = Array.from({ length: 5 }, (_, index) => ({
  id: index + 1,
  title: `Product ${index + 1}`,
  price: 12 + index,
  description: "A useful product",
  category: "home",
  image: `https://example.test/${index + 1}.jpg`,
  rating: { rate: 4.5, count: 10 + index }
}));

describe("application shell", () => {
  beforeEach(() => {
    vi.mocked(apiClient.getCategories).mockResolvedValue(["home", "clothing"]);
    vi.mocked(apiClient.getFeatured).mockResolvedValue(products);
    vi.mocked(apiClient.getCategoryProducts).mockResolvedValue({
      topRated: products.slice(0, 3),
      more: products.slice(3)
    });
    vi.mocked(apiClient.searchProducts).mockResolvedValue([products[0]!]);
    vi.mocked(apiClient.getProduct).mockResolvedValue(products[0]!);
    vi.mocked(apiClient.submitEnquiry).mockResolvedValue({ ok: true });
  });

  it("shows categories returned by the API in the navigation", async () => {
    render(
      <MemoryRouter initialEntries={["/"]}>
        <App />
      </MemoryRouter>
    );

    expect(await screen.findByRole("link", { name: "home" })).toHaveAttribute(
      "href",
      "/categories/home"
    );
    expect(screen.getByRole("link", { name: "Let's Commerce home" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Discover something well made." }))
      .toBeInTheDocument();
  });

  it("shows a shimmer skeleton while featured products load", () => {
    vi.mocked(apiClient.getFeatured).mockReturnValue(new Promise(() => {}));
    render(
      <MemoryRouter initialEntries={["/"]}>
        <App />
      </MemoryRouter>
    );

    expect(screen.getByRole("status", { name: "Loading products" })).toHaveAttribute(
      "aria-busy",
      "true"
    );
  });

  it("keeps blank search disabled and navigates with a trimmed search term", async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={["/"]}>
        <App />
      </MemoryRouter>
    );

    const input = screen.getByRole("searchbox", { name: "Search products" });
    const button = screen.getByRole("button", { name: "Submit search" });
    expect(button).toBeDisabled();

    await user.type(input, "   ");
    expect(button).toBeDisabled();
    await user.clear(input);
    await user.type(input, "  mug  ");
    await user.click(button);

    expect(await screen.findByRole("heading", { name: "Results for “mug”" }))
      .toBeInTheDocument();
    expect(apiClient.searchProducts).toHaveBeenCalledWith("mug");
    expect(await screen.findByRole("link", { name: "View Product 1" })).toHaveAttribute(
      "href",
      "/products/1"
    );
  });

  it("renders all featured products with their rating and price", async () => {
    render(
      <MemoryRouter initialEntries={["/"]}>
        <App />
      </MemoryRouter>
    );

    expect(await screen.findAllByRole("article")).toHaveLength(5);
    expect(screen.getByText("$12.00")).toBeInTheDocument();
    expect(screen.getAllByLabelText("4.5 out of 5 stars")).toHaveLength(5);
  });

  it("shows category top-rated and additional product groups", async () => {
    render(
      <MemoryRouter initialEntries={["/categories/home"]}>
        <App />
      </MemoryRouter>
    );

    expect(await screen.findByRole("heading", { name: "Top rated" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "More in home" })).toBeInTheDocument();
    expect(screen.getAllByRole("article")).toHaveLength(5);
  });

  it("renders product detail data", async () => {
    render(
      <MemoryRouter initialEntries={["/products/1"]}>
        <App />
      </MemoryRouter>
    );

    expect(await screen.findByRole("heading", { name: "Product 1" })).toBeInTheDocument();
    expect(screen.getByText("A useful product")).toBeInTheDocument();
  });

  it("shows a product-detail skeleton while the product loads", () => {
    vi.mocked(apiClient.getProduct).mockReturnValue(new Promise(() => {}));
    render(
      <MemoryRouter initialEntries={["/products/1"]}>
        <App />
      </MemoryRouter>
    );

    expect(screen.getByRole("status", { name: "Loading product details" }))
      .toHaveAttribute("aria-busy", "true");
  });

  it("opens an enquiry form from the product details", async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={["/products/1"]}>
        <App />
      </MemoryRouter>
    );

    await user.click(await screen.findByRole("button", { name: "Enquire" }));
    const dialog = screen.getByRole("dialog", { name: "Ask us about this product" });
    expect(dialog).toHaveAttribute("open");
    expect(screen.getByLabelText("Name")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Close enquiry form" }));
    expect(dialog).not.toHaveAttribute("open");
  });

  it("shows an empty state when search returns no matches", async () => {
    vi.mocked(apiClient.searchProducts).mockResolvedValue([]);
    render(
      <MemoryRouter initialEntries={["/search?q=missing"]}>
        <App />
      </MemoryRouter>
    );

    expect(await screen.findByText('No products found for “missing”.'))
      .toBeInTheDocument();
  });
});
