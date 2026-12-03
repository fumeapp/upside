<script setup lang="ts">
import type { AccordionItem, ButtonProps } from "@nuxt/ui";
import { buildFaqSchema } from "~/utils/schema";

const { openConsultation } = useConsultationModal();

useSeoMeta({
  title: "Stiltz Home Elevators in Los Angeles, CA | Authorized Dealer",
  ogTitle: "Los Angeles Stiltz Home Elevator Dealer & Installer | Upside Home Lifts",
  description:
    "Authorized Stiltz Homelifts dealer serving Los Angeles, Beverly Hills, Santa Monica, Pasadena, Palos Verdes, Manhattan Beach, and Long Beach. Shaftless, three-story travel, 1–2 day installation.",
});

const heroLinks: ButtonProps[] = [
  {
    label: "Get Free LA Home Estimate",
    size: "xl",
    color: "primary",
    trailingIcon: "i-lucide-arrow-right",
    onClick: () => openConsultation(),
  },
  {
    label: "Book 15-Min Irvine Showroom Ride",
    size: "xl",
    color: "neutral",
    variant: "subtle",
    icon: "i-lucide-building-2",
    to: "/irvine-showroom",
  },
];

const laRegions = [
  {
    region: "Westside & Coastal LA",
    badge: "Hillside & Multi-Level Homes",
    badgeColor: "primary" as const,
    description:
      "Whisper-quiet, panoramic shaftless lifts that fit neatly into architectural remodels, townhomes, and multi-story coastal residences without sacrificing living space.",
    cities: [
      "Santa Monica",
      "Beverly Hills",
      "Brentwood",
      "Pacific Palisades",
      "Westwood",
      "Culver City",
    ],
  },
  {
    region: "South Bay & Beach Cities",
    badge: "Three-Story Travel Ready",
    badgeColor: "secondary" as const,
    description:
      "Ideal for 2-story and 3-story beach homes—with Trio Alta offering three-story travel and no concrete pit or masonry shaft.",
    cities: [
      "Manhattan Beach",
      "Hermosa Beach",
      "Redondo Beach",
      "Palos Verdes Estates",
      "Rancho Palos Verdes",
      "Torrance",
    ],
  },
  {
    region: "Pasadena, San Gabriel & Foothills",
    badge: "Historic & Classic Retrofits",
    badgeColor: "primary" as const,
    description:
      "Preserve original floor plans and woodwork in Pasadena and foothill homes—Stiltz dual self-supporting rails require only a neat ceiling aperture.",
    cities: [
      "Pasadena",
      "San Marino",
      "La Cañada Flintridge",
      "South Pasadena",
      "Arcadia",
      "Glendale",
    ],
  },
  {
    region: "Long Beach & Gateway Cities",
    badge: "Quick Drive to Irvine Showroom",
    badgeColor: "secondary" as const,
    description:
      "Just up the 405 from our Irvine showroom HQ—test-ride a working Stiltz lift in person and get direct service from local owner Jeff Cullen.",
    cities: [
      "Long Beach",
      "Belmont Shore",
      "Naples",
      "Lakewood",
      "Cerritos",
      "Downey",
    ],
  },
];

const laFaq: AccordionItem[] = [
  {
    label: "Do you handle Los Angeles and local city building permits?",
    icon: "i-lucide-file-check",
    content:
      "Yes. Upside Home Lifts (CA License #1164819) coordinates structural drawings, local building permit paperwork, and inspection requirements across Los Angeles County cities—whether you're in LADBS jurisdiction, Beverly Hills, Santa Monica, Pasadena, or Long Beach.",
  },
  {
    label: "Will a Stiltz Homelift fit in a narrow Los Angeles townhome or 3-story beach house?",
    icon: "i-lucide-maximize-2",
    content:
      "Yes. Because Stiltz uses twin self-supporting rails with no shaft or machine room, the Duo Alta requires just 8.5 sq ft and the Trio Alta offers three-story travel in a compact 15 sq ft footprint—often tucked beside a staircase, in a hallway, or inside stacked closets.",
  },
  {
    label: "Can I try a real Stiltz lift before ordering for my LA home?",
    icon: "i-lucide-building-2",
    content:
      "Absolutely. Our private showroom at 17155 Von Karman Ave #101 in Irvine is an easy drive down the 405 or I-5—book a zero-pressure 15-minute test ride directly with owner Jeff Cullen.",
  },
];

useHead({
  script: [
    {
      type: "application/ld+json",
      innerHTML: JSON.stringify(buildFaqSchema(laFaq)),
    },
  ],
});
</script>

<template>
  <UPage>
    <UPageHero
      headline="Los Angeles County Stiltz Dealer · CA License #1164819"
      title="Stiltz Home Elevators Installed Across Los Angeles"
      description="Skip the concrete pit, shaft construction, and 3-month remodel. Upside Home Lifts delivers turnkey Stiltz Duo Alta and three-story Trio Alta installations from Beverly Hills and Santa Monica to Pasadena, Palos Verdes, and Long Beach."
      :links="heroLinks"
      :ui="{
        container: 'min-w-0 py-12 sm:py-16 lg:py-20',
      }"
    >
      <template #top>
        <HeroBackground />
      </template>
    </UPageHero>

    <UPageSection
      headline="LA Communities We Serve"
      title="Built for Los Angeles multi-story homes, retrofits & remodels"
      description="Work directly with local owner Jeff Cullen and our factory-trained Southern California installation team."
    >
      <div class="grid gap-6 md:grid-cols-2">
        <UPageCard
          v-for="area in laRegions"
          :key="area.region"
          variant="subtle"
          :ui="{ container: 'h-full', wrapper: 'h-full items-stretch' }"
        >
          <div class="flex h-full flex-col justify-between space-y-4">
            <div class="space-y-3">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <h3 class="text-highlighted text-lg font-bold tracking-tight">{{ area.region }}</h3>
                <UBadge :label="area.badge" :color="area.badgeColor" variant="subtle" size="sm" />
              </div>
              <p class="text-muted text-sm leading-relaxed">{{ area.description }}</p>
            </div>

            <div class="flex flex-wrap gap-1.5 pt-2">
              <UBadge
                v-for="city in area.cities"
                :key="city"
                :label="city"
                color="neutral"
                variant="outline"
                size="sm"
                icon="i-lucide-map-pin"
              />
            </div>
          </div>
        </UPageCard>
      </div>
    </UPageSection>

    <section class="pb-12 sm:pb-16">
      <UContainer>
        <SpecGuideCard />
      </UContainer>
    </section>

    <USeparator />

    <UPageSection headline="Los Angeles FAQ" title="Common questions from LA homeowners">
      <div class="mx-auto w-full max-w-3xl">
        <UAccordion :items="laFaq" />
      </div>
    </UPageSection>

    <USeparator />

    <UPageSection id="consultation">
      <div
        class="border-default bg-default grid overflow-hidden rounded-2xl border shadow-xl lg:grid-cols-12"
      >
        <div
          class="bg-neutral-100/90 dark:bg-neutral-900/90 flex flex-col justify-between space-y-6 p-5 sm:p-8 lg:col-span-5 lg:p-10"
        >
          <div class="space-y-4">
            <UBadge
              label="Los Angeles Free Home Survey"
              color="primary"
              variant="subtle"
              size="md"
              icon="i-lucide-map-pin"
            />
            <h2 class="text-highlighted text-2xl font-bold tracking-tight sm:text-3xl">
              Get Your Free Los Angeles Quote
            </h2>
            <p class="text-muted text-sm leading-relaxed sm:text-base">
              Share your LA ZIP code for a complimentary home fit assessment, or text Jeff a quick
              photo of your hallway or staircase for instant feedback.
            </p>
            <div class="flex flex-wrap gap-2 pt-1">
              <UButton label="Stiltz Duo Alta" to="/duo-alta" color="neutral" variant="outline" size="sm" />
              <UButton label="Stiltz Trio Alta" to="/trio-alta" color="neutral" variant="outline" size="sm" />
              <UButton label="Pricing Guide" to="/cost" color="neutral" variant="outline" size="sm" />
            </div>
          </div>
          <div class="border-default space-y-2 border-t pt-5 text-sm">
            <div class="flex flex-wrap items-center gap-x-4 gap-y-2">
              <a
                href="tel:+19494189517"
                class="text-primary inline-flex items-center gap-1.5 font-semibold hover:underline"
              >
                <UIcon name="i-lucide-phone" class="size-4" />
                949.418.9517
              </a>
              <a
                href="sms:+19494189517?&body=Hi%20Jeff%2C%20I%27m%20in%20the%20Los%20Angeles%20area%20and%20interested%20in%20a%20Stiltz%20home%20elevator."
                class="text-primary inline-flex items-center gap-1.5 font-semibold hover:underline"
              >
                <UIcon name="i-lucide-message-square" class="size-4" />
                Text Jeff
              </a>
            </div>
            <p class="text-muted text-xs">
              SoCal Showroom: 17155 Von Karman Ave #101, Irvine, CA 92614 · License #1164819
            </p>
          </div>
        </div>

        <div class="p-5 sm:p-8 lg:col-span-7 lg:p-10">
          <ConsultationForm submit-label="Get My Free LA Estimate" />
        </div>
      </div>
    </UPageSection>
  </UPage>
</template>
