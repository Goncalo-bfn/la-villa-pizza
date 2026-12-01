import { Button } from "../../components/Button";
import { formatCurrency, getProductPrice, toCents } from "../../core/pricing";
import type { Category, MenuProduct } from "../../core/types";
import { ASSETS } from "../../data/config";

interface ProductCardProps {
  product: MenuProduct;
  categories: Category[];
  beverage?: boolean;
  onAdd: (product: MenuProduct) => void;
  onAddHalf: (product: MenuProduct) => void;
}

export function ProductCard({
  product,
  categories,
  beverage = false,
  onAdd,
  onAddHalf,
}: ProductCardProps) {
  const price = getProductPrice(product);
  const isPizza = categories.find((category) => category.id === product.categoryId)?.kind === "pizza";
  const disabled = price === undefined || price <= 0;

  return (
    <article className={beverage ? "product-card beverage-card" : "product-card"}>
      <div className="product-media">
        {product.image ? (
          <img
            className="product-image"
            src={product.image}
            alt={product.name}
            loading="lazy"
            decoding="async"
          />
        ) : beverage ? (
          <img
            className="product-image"
            src={ASSETS.beverage}
            alt=""
            loading="lazy"
            decoding="async"
          />
        ) : (
          <div className="product-image image-empty" aria-hidden="true">
            La Villa
          </div>
        )}
      </div>
      <div className="product-content">
        <h3>{product.name}</h3>
        {product.description ? <p>{product.description}</p> : null}
        <div className="product-footer">
          <strong className="product-price">
            {price === undefined ? "Preço sob consulta" : formatCurrency(toCents(price))}
          </strong>
          <div className={isPizza ? "product-actions product-actions-pizza" : "product-actions"}>
            <Button
              className="add-button"
              disabled={disabled}
              aria-label={`Adicionar ${product.name}`}
              onClick={() => onAdd(product)}
            >
              <span className="add-icon" aria-hidden="true">
                +
              </span>
              <span className="add-label">Adicionar</span>
            </Button>
            {isPizza && !beverage ? (
              <Button
                variant="secondary"
                className="half-button"
                disabled={disabled}
                aria-label={`Adicionar meia pizza de ${product.name}`}
                onClick={() => onAddHalf(product)}
              >
                <span aria-hidden="true">½</span>
                <span className="half-label">sabor</span>
              </Button>
            ) : null}
          </div>
        </div>
      </div>
    </article>
  );
}
