import type { ButtonHTMLAttributes } from "react";

const styles = {
  primary: "bg-red text-white hover:bg-red-dark",
  secondary: "border border-navy text-navy hover:bg-gray",
};

export function Button({ variant = "primary", className = "", type = "button", ...props }:
  ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof styles }) {
  return <button type={type} className={`min-h-11 rounded-sm px-5 font-semibold disabled:opacity-50 ${styles[variant]} ${className}`} {...props} />;
}
