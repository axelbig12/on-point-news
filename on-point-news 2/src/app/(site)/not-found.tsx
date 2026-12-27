import Link from "next/link";

export default function NotFound() {
  return <p className="py-12">We couldn’t find that page. <Link href="/" className="underline">Go to the homepage</Link>.</p>;
}
