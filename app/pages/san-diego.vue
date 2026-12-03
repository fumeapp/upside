<script setup lang="ts">
import type { AccordionItem, ButtonProps } from "@nuxt/ui";
import { buildFaqSchema } from "~/utils/schema";

const { openConsultation } = useConsultationModal();

useSeoMeta({
  title: "Stiltz Home Elevators in San Diego, CA | Authorized Dealer",
  ogTitle: "San Diego Stiltz Home Elevator Dealer & Installer | Upside Home Lifts",
  description:
    "Authorized Stiltz Homelifts dealer serving La Jolla, Del Mar, Rancho Santa Fe, Carlsbad, Encinitas, Coronado, and Greater San Diego. Shaftless, three-story travel, 1–2 day installation.",
});

const heroLinks: ButtonProps[] = [
  {
    label: "Get Free San Diego Estimate",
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

const sdRegions = [
  {
    region: "Coastal North County",
    badge: "Ocean-View & Multi-Story",
    badgeColor: "primary" as const,
    description:
      "Clear panoramic Stiltz cabins keep coastal natural light flowing while connecting 2-story and 3-story beach homes with zero concrete pit or bulky shaft.",
    cities: [
      "Del Mar",
      "Solana Beach",
      "Encinitas",
      "Cardiff-by-the-Sea",
      "Carlsbad",
      "Oceanside",
    ],
  },
  {
    region: "La Jolla, Rancho Santa Fe & Estates",
    badge: "Three-Story & Thru-Car",
    badgeColor: "secondary" as const,
    description:
      "Spacious Trio Alta wheelchair-accessible lifts with optional dual-side Thru-Car entry and three-story travel for custom hillside and estate residences.",
    cities: [
      "La Jolla",
      "Rancho Santa Fe",
      "Carmel Valley",
      "Torrey Pines",
      "Santana / Fairbanks Ranch",
      "Poway",
    ],
  },
  {
    region: "Central San Diego & Coronado",
    badge: "Fast 1–2 Day Install",
    badgeColor: "primary" as const,
    description:
      "Upgrade your existing family home to a forever home in a fraction of the time and cost of relocating—without months of invasive construction.",
    cities: [
      "Coronado",
      "Point Loma",
      "Mission Hills",
      "Kensington",
      "Pacific Beach",
      "San Diego",
    ],
  },
  {
    region: "Inland North County & 55+ Homes",
    badge: "Aging in Place",
    badgeColor: "secondary" as const,
    description:
      "Stay comfortably in your San Diego neighborhood with a quiet, battery-backed Stiltz lift installed by factory-trained local technicians.",
    cities: [
      "Rancho Bernardo",
      "San Marcos",
      "Vista",
      "Escondido",
      "Scripps Ranch",
      "Fallbrook",
    ],
  },
];

const sdFaq: AccordionItem[] = [
  {
    label: "Does Upside Home Lifts travel to San Diego County for free home surveys?",
    icon: "i-lucide-compass",
    content:
      "Yes. Owner Jeff Cullen regularly serves homeowners across North County and Greater San Diego—from Carlsbad, Encinitas, and Del Mar to La Jolla, Rancho Santa Fe, and Coronado—for complimentary in-home fit assessments and turnkey quotes.",
  },
  {
    label: "How does a Stiltz Homelift compare to moving to a single-story home in San Diego?",
    icon: "i-lucide-home",
    content:
      "In La Jolla, Del Mar, Carlsbad, and coastal San Diego, realtor fees, closing costs, moving expenses, and California property tax reassessment frequently exceed the entire installed cost of a Stiltz Homelift.",
  },
  {
    label: "Are Stiltz lifts backed by warranty and local San Diego service?",
    icon: "i-lucide-shield-check",
    content:
      "Yes—every installation carries full Stiltz factory warranty coverage and ongoing local support directly through Upside Home Lifts (CA License #1164819), never a national call center.",
  },
];

useHead({
  script: [
    {
      type: "application/ld+json",
      innerHTML: JSON.stringify(buildFaqSchema(sdFaq)),
    },
  ],
});
</script>

<template>
  <UPage>
    <UPageHero
      headline="San Diego County Stiltz Dealer · CA License #1164819"
      title="Stiltz Home Elevators Installed Across San Diego"
      description="Stay in the San Diego home and view you love. Upside Home Lifts provides free in-home surveys, full permit coordination, and authorized Stiltz Duo Alta and three-story Trio Alta installation throughout San Diego County."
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
      headline="San Diego Communities We Serve"
      title="Local service from Carlsbad & Rancho Santa Fe to La Jolla & Coronado"
      description="Speak directly with owner Jeff Cullen—plus visit our working Stiltz showroom just up I-5 in Irvine."
    >
      <div class="grid gap-6 md:grid-cols-2">
        <UPageCard
          v-for="area in sdRegions"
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

    <UPageSection headline="San Diego FAQ" title="Common questions from San Diego homeowners">
      <div class="mx-auto w-full max-w-3xl">
        <UAccordion :items="sdFaq" />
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
              label="San Diego Free Home Survey"
              color="primary"
              variant="subtle"
              size="md"
              icon="i-lucide-map-pin"
            />
            <h2 class="text-highlighted text-2xl font-bold tracking-tight sm:text-3xl">
              Get Your Free San Diego Quote
            </h2>
            <p class="text-muted text-sm leading-relaxed sm:text-base">
              Enter your San Diego ZIP code for a complimentary home survey, or text Jeff a photo
              of your staircase or hallway for fast fit advice.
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
                href="sms:+19494189517?&body=Hi%20Jeff%2C%20I%27m%20in%20the%20San%20Diego%20area%20and%20interested%20in%20a%20Stiltz%20home%20elevator."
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
          <ConsultationForm submit-label="Get My Free San Diego Estimate" />
        </div>
      </div>
    </UPageSection>
  </UPage>
</template>
