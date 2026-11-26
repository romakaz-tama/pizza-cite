import { getMenu } from "@/server/catalog";
import { MenuView } from "@/components/MenuView";
import { site } from "@/config/site";
import { formatPrice } from "@/lib/money";

// Rendered per request (no DB needed at build time); the menu itself is cached for 60 s in getMenu().
export const dynamic = "force-dynamic";

export default async function HomePage() {
  const menu = await getMenu();
  return (
    <>
      <section className="mt-6 grid gap-4 overflow-hidden rounded-3xl bg-gradient-to-br from-brand-500 to-brand-700 p-8 text-white md:grid-cols-[2fr_1fr] md:p-12">
        <div>
          <h1 className="text-3xl font-extrabold leading-tight md:text-5xl">
            Горячая пицца
            <br />
            за {site.delivery.etaMinutes} минут
          </h1>
          <p className="mt-4 max-w-md text-white/85">
            Готовим из свежих продуктов и привозим по всему городу. Бесплатная доставка от {formatPrice(site.delivery.freeFrom)}.
          </p>
          <a href="#pizza" className="mt-6 inline-block rounded-full bg-white px-6 py-3 font-semibold text-brand-700 hover:bg-brand-50">
            Смотреть меню
          </a>
        </div>
        <dl className="grid grid-cols-2 gap-3 self-end text-sm md:grid-cols-1">
          <div className="rounded-2xl bg-white/15 p-4">
            <dt className="text-white/75">Доставка</dt>
            <dd className="text-lg font-bold">от {formatPrice(site.delivery.fee)}</dd>
          </div>
          <div className="rounded-2xl bg-white/15 p-4">
            <dt className="text-white/75">Работаем</dt>
            <dd className="text-lg font-bold">
              {site.hours.open}–{site.hours.close}
            </dd>
          </div>
        </dl>
      </section>
      <MenuView menu={menu} />
    </>
  );
}
