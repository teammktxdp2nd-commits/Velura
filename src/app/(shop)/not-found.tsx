import Link from "next/link";

export default function NotFound() {
  return (
    <div className="container-v py-24 text-center">
      <p className="font-display text-7xl text-taupe">404</p>
      <h1 className="h-display mt-4 text-3xl">Page not found</h1>
      <Link href="/" className="btn-primary mt-8">
        Home
      </Link>
    </div>
  );
}
