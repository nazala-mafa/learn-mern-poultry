import { BrandLogo } from "@/components/brand-logo";
import { ModeToggle } from "@/components/mode-toggle";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { t } from "@/lib/i18n";

const FEATURES = ["kandang", "populasi", "telur", "pakan", "sampling", "treatment"] as const;

const loginButton = (
  <Button asChild>
    <a href="#/login">{t.auth.login}</a>
  </Button>
);

export function LandingPage() {
  return (
    <div className="flex min-h-svh flex-col">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between gap-2 p-4">
        <BrandLogo variant="horizontal" className="h-16 w-auto" />
        <div className="flex items-center gap-2">
          <ModeToggle />
          {loginButton}
        </div>
      </header>

      <main className="mx-auto grid w-full max-w-6xl gap-16 p-4">
        <section className="grid items-center gap-8 md:grid-cols-2">
          <div className="grid justify-items-start gap-4">
            <h1 className="text-4xl font-semibold tracking-tight text-balance md:text-5xl">{t.landing.title}</h1>
            <p className="text-muted-foreground text-lg">{t.landing.subtitle}</p>
            {loginButton}
          </div>
          <img src="/brand/hero.webp" alt="" width={1200} height={896} className="h-auto w-full rounded-2xl" />
        </section>

        <section className="grid gap-6">
          <h2 className="text-center text-2xl font-semibold">{t.landing.featuresTitle}</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((key) => (
              <Card key={key}>
                <CardHeader className="justify-items-center gap-2 text-center">
                  {/* A light tile keeps the dark outlines readable in the dark theme. */}
                  <img src={`/brand/icon-${key}.webp`} alt="" loading="lazy" className="size-24 rounded-xl dark:bg-[#FFF6E5] dark:p-2" />
                  <CardTitle>{t.landing.features[key].title}</CardTitle>
                  <CardDescription>{t.landing.features[key].text}</CardDescription>
                </CardHeader>
              </Card>
            ))}
          </div>
        </section>

        <section className="grid justify-items-center gap-4 pb-12 text-center">
          <img src="/brand/pose-wave.webp" alt="" loading="lazy" className="size-40" />
          <h2 className="text-2xl font-semibold">{t.landing.ctaTitle}</h2>
          {loginButton}
        </section>
      </main>

      <footer className="text-muted-foreground mt-auto border-t p-4 text-center text-sm">MERN Poultry</footer>
    </div>
  );
}
