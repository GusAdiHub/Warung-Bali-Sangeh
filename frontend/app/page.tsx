import { Suspense } from "react";
import Image from "next/image";
import {
  ArrowDown,
  ArrowUpRight,
  Fish,
  Landmark,
  Handshake,
  Utensils,
  MessageCircle,
} from "lucide-react";
import type { components } from "@/lib/schema";
import { Brand, Dish, Pavilion } from "./illustrations";
import { Drawer } from "./drawer";
import { ReloadCatalog } from "./reload-catalog";
import "./public.css";

type Catalog = components["schemas"]["PublicCatalog"];
type Entry = Catalog["content"][number];

const sections = [
  "Beranda",
  "Menu",
  "Aula",
  "Bazar",
  "Rayunan",
  "Tentang",
  "Kontak",
];
const navigation = sections.map((label) => (
  <a key={label} href={"#" + label.toLowerCase()}>
    {label}
  </a>
));
const services = [
  { title: "Menu", link: "menu", Icon: Fish },
  { title: "Aula", link: "aula", Icon: Landmark },
  { title: "Bazar", link: "bazar", Icon: Handshake },
  { title: "Rayunan", link: "rayunan", Icon: Utensils },
];
const rupiah = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

async function loadCatalog(): Promise<Catalog | null> {
  try {
    const origin = process.env.API_ORIGIN ?? "http://127.0.0.1:8000";
    const response = await fetch(origin + "/api/v1/public/catalog", {
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    return response.ok ? await response.json() : null;
  } catch {
    return null;
  }
}

function PublicPhoto({
  media,
  sizes,
}: {
  media: Catalog["media"][number];
  sizes: string;
}) {
  return (
    <div className="catalog-photo">
      <Image
        src={"/api/v1/public/media/" + media.id}
        alt={media.alt_text ?? ""}
        fill
        sizes={sizes}
        unoptimized
      />
    </div>
  );
}

async function PublicHome() {
  const catalog = await loadCatalog();
  const entries = catalog?.content ?? [];
  const content = (section: Entry["section"]) =>
    entries.filter((entry) => entry.section === section);
  const profile = content("profile");
  const contacts = content("contact");
  const hours = content("hours");
  const gallery = content("gallery");
  const publishedServices = content("service");
  const whatsapp = contacts.find((entry) => entry.whatsapp)?.whatsapp;
  const mediaById = new Map(catalog?.media.map((media) => [media.id, media]));
  const mediaFor = (id: string | null) => (id ? mediaById.get(id) : undefined);
  const heroPhoto = mediaFor(profile[0]?.media_id ?? null);
  const empty = catalog
    ? "Informasi belum tersedia."
    : "Informasi sedang tidak tersedia.";
  function articles(items: Entry[], skipPhotoId?: string) {
    return items.map((item) => {
      const media = mediaFor(item.media_id);
      return (
        <article key={item.id} className="catalog-copy">
          {media && media.id !== skipPhotoId && (
            <PublicPhoto media={media} sizes="(max-width: 800px) 88vw, 38vw" />
          )}
          <h3>{item.title}</h3>
          {item.body && <p>{item.body}</p>}
          {item.whatsapp && (
            <a className="contact-link" href={"https://wa.me/" + item.whatsapp}>
              WhatsApp +{item.whatsapp}
            </a>
          )}
          {item.phone && (
            <a className="contact-link" href={"tel:+" + item.phone}>
              Telepon +{item.phone}
            </a>
          )}
        </article>
      );
    });
  }
  const aula = publishedServices.filter((item) => item.service === "aula");
  const venuePhoto = mediaFor(aula[0]?.media_id ?? null);

  return (
    <div className="public" id="beranda">
      <a href="#utama" className="skip">
        Lewati navigasi
      </a>
      <header>
        <div className="wrap">
          <a href="#beranda">
            <Brand />
          </a>
          <nav aria-label="Utama">{navigation}</nav>
          {whatsapp && (
            <a className="cta bordered" href={"https://wa.me/" + whatsapp}>
              <MessageCircle />
              WhatsApp
            </a>
          )}
          <Drawer>{navigation}</Drawer>
        </div>
      </header>
      <main id="utama" tabIndex={-1}>
        <section className="hero">
          <div className="wrap">
            <div className="intro">
              <h1>Warung Bali Sangeh</h1>
              <div className="actions">
                <a className="cta" href="#menu">
                  Lihat menu <ArrowDown />
                </a>
                <a className="cta bordered" href="#kontak">
                  Hubungi kami <ArrowUpRight />
                </a>
              </div>
            </div>
            <figure>
              {heroPhoto ? (
                <PublicPhoto
                  media={heroPhoto}
                  sizes="(max-width: 800px) 88vw, 49vw"
                />
              ) : (
                <>
                  <Dish />
                  <figcaption>Ilustrasi sementara</figcaption>
                </>
              )}
            </figure>
          </div>
        </section>
        <div className="services">
          <div className="wrap">
            {services.map(({ title, link, Icon }) => (
              <a key={link} href={"#" + link}>
                <Icon />
                {title === "Menu" ? "Katalog menu" : title}
              </a>
            ))}
          </div>
        </div>
        <section id="menu" className="wrap block-section">
          <div className="center">
            <h2>Menu</h2>
            <div className="rule" aria-hidden="true">
              ◆
            </div>
          </div>
          {!catalog ? (
            <p role="status">
              Menu sedang tidak tersedia. <ReloadCatalog />
            </p>
          ) : catalog.menus.length === 0 ? (
            <p>Menu belum tersedia.</p>
          ) : (
            catalog.categories.map((category) => {
              const items = catalog.menus.filter(
                (item) => item.category_id === category.id,
              );
              if (!items.length) return null;
              return (
                <section key={category.id} className="catalog-group">
                  <h3>{category.name}</h3>
                  <div className="dishes">
                    {items.map((item) => {
                      const media = mediaFor(item.media_id);
                      return (
                        <article key={item.id} className="catalog-copy">
                          {media && (
                            <PublicPhoto
                              media={media}
                              sizes="(max-width: 800px) 44vw, 22vw"
                            />
                          )}
                          <h4>{item.name}</h4>
                          <p>
                            {item.is_package ? "Paket" : "Satuan"}
                            {!item.available && " · Tidak tersedia"}
                          </p>
                          {item.price !== null && (
                            <p>{rupiah.format(item.price)}</p>
                          )}
                          {item.description && <p>{item.description}</p>}
                        </article>
                      );
                    })}
                  </div>
                </section>
              );
            })
          )}
        </section>
        <section id="aula" className="venue">
          <div className="wrap">
            {venuePhoto ? (
              <PublicPhoto
                media={venuePhoto}
                sizes="(max-width: 800px) 88vw, 46vw"
              />
            ) : (
              <figure>
                <Pavilion />
                <figcaption>Ilustrasi sementara</figcaption>
              </figure>
            )}
            <div>
              <h2>Aula</h2>
              {aula.length ? articles(aula, venuePhoto?.id) : <p>{empty}</p>}
            </div>
          </div>
        </section>
        <div className="wrap pair block-section">
          {(["bazar", "rayunan"] as const).map((service) => {
            const items = publishedServices.filter(
              (item) => item.service === service,
            );
            return (
              <section key={service} id={service}>
                <h2>{service === "bazar" ? "Bazar" : "Rayunan"}</h2>
                {items.length ? articles(items) : <p>{empty}</p>}
              </section>
            );
          })}
        </div>
        {publishedServices.some((item) => !item.service) && (
          <section className="wrap block-section">
            <h2>Layanan lainnya</h2>
            {articles(publishedServices.filter((item) => !item.service))}
          </section>
        )}
        <section className="wrap block-section gallery" id="tentang">
          <h2>Tentang warung</h2>
          {profile.length ? articles(profile, heroPhoto?.id) : <p>{empty}</p>}
          <h2>Galeri</h2>
          {gallery.length ? (
            <div className="gallery-grid">{articles(gallery)}</div>
          ) : (
            <p>Foto {catalog ? "belum" : "sedang tidak"} tersedia.</p>
          )}
        </section>
      </main>
      <footer id="kontak">
        <div className="wrap">
          <Brand />
          <div>
            <h2>Jam buka</h2>
            {hours.length ? (
              articles(hours)
            ) : (
              <p>
                Setiap hari, 08.00–21.00 WITA
                <br />
                Tutup saat Nyepi
              </p>
            )}
          </div>
          <div>
            <h2>Kontak &amp; lokasi</h2>
            {contacts.length ? articles(contacts) : <p>{empty}</p>}
          </div>
        </div>
      </footer>
    </div>
  );
}

export default function Home() {
  return (
    <Suspense
      fallback={
        <main className="public">
          <div className="wrap block-section">
            <Brand />
            <p role="status">Memuat informasi warung…</p>
          </div>
        </main>
      }
    >
      <PublicHome />
    </Suspense>
  );
}
