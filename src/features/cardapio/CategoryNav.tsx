import type { Category } from "../../core/types";

interface CategoryNavProps {
  activeCategory: string;
  foodCategories: Category[];
  beverageCategories: Category[];
  hasBeverages: boolean;
  onSelect: (id: string) => void;
  onBeverageClick: () => void;
}

export function CategoryNav({
  activeCategory,
  foodCategories,
  beverageCategories,
  hasBeverages,
  onSelect,
  onBeverageClick,
}: CategoryNavProps) {
  return (
    <nav className="category-nav" aria-label="Categorias do cardápio">
      <button
        className={activeCategory === "todos" ? "category-chip selected" : "category-chip"}
        type="button"
        aria-pressed={activeCategory === "todos"}
        onClick={() => onSelect("todos")}
      >
        Todos
      </button>
      {foodCategories.map((category) => (
        <button
          className={activeCategory === category.id ? "category-chip selected" : "category-chip"}
          key={category.id}
          type="button"
          aria-pressed={activeCategory === category.id}
          onClick={() => onSelect(category.id)}
        >
          {category.name}
        </button>
      ))}
      {hasBeverages
        ? beverageCategories.map((category) => (
            <button
              className="category-chip category-chip-beverage"
              key={category.id}
              type="button"
              onClick={onBeverageClick}
            >
              {category.name}
            </button>
          ))
        : null}
    </nav>
  );
}
