import Link from "next/link";

export default function NotFound() {
  return (
    <div className="py-24 text-center">
      <p className="text-6xl font-extrabold text-brand-500">404</p>
      <h1 className="mt-4 text-2xl font-bold">Такой страницы нет</h1>
      <Link href="/" className="mt-6 inline-block rounded-full bg-brand-500 px-6 py-2.5 font-semibold text-white">
        В меню
      </Link>
    </div>
  );
}
