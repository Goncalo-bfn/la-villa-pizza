import type { ButtonHTMLAttributes } from "react";

export function IconButton({
  className = "",
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      className={`icon-button ${className}`.trim()}
      type={type}
      {...props}
    />
  );
}
