import type { Category, MenuProduct } from "../../core/types";
import { ProductCard } from "./ProductCard";

interface ProductGridProps {
  products: MenuProduct[];
  categories: Category[];
  beverage?: boolean;
  onAdd: (product: MenuProduct) => void;
  onAddHalf: (product: MenuProduct) => void;
}

export function ProductGrid({
  products,
  categories,
  beverage = false,
  onAdd,
  onAddHalf,
}: ProductGridProps) {
  return (
    <div className={beverage ? "product-grid beverages-grid" : "product-grid"}>
      {products.map((product) => (
        <ProductCard
          key={product.id}
          product={product}
          categories={categories}
          beverage={beverage}
          onAdd={onAdd}
          onAddHalf={onAddHalf}
        />
      ))}
    </div>
  );
}
