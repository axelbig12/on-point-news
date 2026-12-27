export function Logo({ inverse = false }: { inverse?: boolean }) {
  return (
    <span role="img" aria-label="On Point News"
      className={`inline-flex items-baseline font-sans text-2xl font-black tracking-tight ${inverse ? "text-white" : "text-navy"}`}>
      <span aria-hidden>ON POINT</span>
      <span aria-hidden className="mx-1.5 size-2.5 rounded-full bg-red" />
      <span aria-hidden className="font-medium">NEWS</span>
    </span>
  );
}
