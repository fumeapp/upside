<script setup lang="ts">
import type { FooterColumn, NavigationMenuItem } from "@nuxt/ui";

const route = useRoute();
const open = ref(false);
const { openConsultation } = useConsultationModal();

watch(
  () => route.fullPath,
  () => {
    open.value = false;
  },
);

function handleMobileConsultation() {
  open.value = false;
  openConsultation();
}

function handleStickyQuote() {
  if (import.meta.client) {
    const estimator = document.getElementById("price-estimator");
    if (estimator) {
      estimator.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
  }
  openConsultation();
}

const smsHref =
  "sms:+19494189517?&body=Hi%20Jeff%2C%20I%27m%20interested%20in%20a%20Stiltz%20home%20elevator%20and%20have%20a%20quick%20question.";

const navItems = computed<NavigationMenuItem[]>(() => [
  {
    label: "Models",
    icon: "i-lucide-layers",
    to: "/#models",
    active:
      route.path === "/duo-alta" ||
      route.path === "/trio-alta" ||
      route.path === "/duo-alta-vs-trio-alta" ||
      route.path === "/stiltz-vs-stairlift",
    children: [
      {
        label: "Stiltz Duo Alta",
        description: "Compact 2-person lift · 8.5 sq ft · up to 14 ft travel.",
        icon: "i-lucide-minimize-2",
        to: "/duo-alta",
        active: route.path === "/duo-alta",
      },
      {
        label: "Stiltz Trio Alta",
        description: "Wheelchair-accessible & Thru-Car · 15 sq ft · three-story travel.",
        icon: "i-lucide-accessibility",
        to: "/trio-alta",
        active: route.path === "/trio-alta",
      },
      {
        label: "Duo Alta vs. Trio Alta",
        description: "Side-by-side footprints, dimensions, and ceiling guide.",
        icon: "i-lucide-arrow-left-right",
        to: "/duo-alta-vs-trio-alta",
        active: route.path === "/duo-alta-vs-trio-alta",
      },
      {
        label: "Stiltz vs. Stairlift",
        description: "Compare home value, aesthetics, and wheelchair comfort.",
        icon: "i-lucide-scale",
        to: "/stiltz-vs-stairlift",
        active: route.path === "/stiltz-vs-stairlift",
      },
    ],
  },
  {
    label: "Pricing",
    icon: "i-lucide-dollar-sign",
    to: "/cost",
    active: route.path === "/cost",
  },
  {
    label: "Service Areas",
    icon: "i-lucide-map-pin",
    to: "/orange-county",
    active:
      route.path === "/orange-county" ||
      route.path === "/los-angeles" ||
      route.path === "/san-diego",
    children: [
      {
        label: "Orange County",
        description: "Irvine, Newport Beach, Laguna Woods, Mission Viejo & all OC.",
        icon: "i-lucide-map-pin",
        to: "/orange-county",
        active: route.path === "/orange-county",
      },
      {
        label: "Los Angeles",
        description: "Beverly Hills, Santa Monica, Pasadena, Palos Verdes & South Bay.",
        icon: "i-lucide-map-pin",
        to: "/los-angeles",
        active: route.path === "/los-angeles",
      },
      {
        label: "San Diego",
        description: "La Jolla, Del Mar, Rancho Santa Fe, Carlsbad & North County.",
        icon: "i-lucide-map-pin",
        to: "/san-diego",
        active: route.path === "/san-diego",
      },
    ],
  },
  {
    label: "Showroom",
    icon: "i-lucide-building-2",
    to: "/irvine-showroom",
    active: route.path === "/irvine-showroom",
  },
  {
    label: "FAQ",
    icon: "i-lucide-circle-help",
    to: "/#faq",
    active: false,
  },
]);

const footerColumns: FooterColumn[] = [
  {
    label: "Stiltz Models & Guides",
    children: [
      { label: "Stiltz Duo Alta", to: "/duo-alta", active: false },
      { label: "Stiltz Trio Alta", to: "/trio-alta", active: false },
      { label: "Duo Alta vs. Trio Alta", to: "/duo-alta-vs-trio-alta", active: false },
      { label: "Stiltz vs. Stairlift", to: "/stiltz-vs-stairlift", active: false },
      { label: "SoCal Pricing Guide", to: "/cost", active: false },
    ],
  },
  {
    label: "Southern California",
    children: [
      { label: "Orange County", to: "/orange-county", active: false },
      { label: "Los Angeles County", to: "/los-angeles", active: false },
      { label: "San Diego County", to: "/san-diego", active: false },
      { label: "Irvine Showroom Test Ride", to: "/irvine-showroom", active: false },
      { label: "Privacy Policy & SMS Terms", to: "/privacy", active: false },
    ],
  },
  {
    label: "Contact Jeff Cullen",
    children: [
      { label: "Call 949.418.9517", to: "tel:+19494189517", active: false },
      { label: "Text Jeff · 949.418.9517", to: smsHref, active: false },
      { label: "Jeff@UpsideLifts.com", to: "mailto:Jeff@UpsideLifts.com", active: false },
      {
        label: "17155 Von Karman Ave #101, Irvine, CA",
        to: "https://maps.google.com/?q=17155+Von+Karman+Ave+%23101,+Irvine,+CA+92614",
        target: "_blank",
        active: false,
      },
      { label: "Veteran Special", to: "/irvine-showroom", active: false },
    ],
  },
];
</script>

<template>
  <UHeader v-model:open="open" title="Upside Home Lifts">
    <template #title>
      <Logo />
    </template>

    <UNavigationMenu
      :items="navItems"
      variant="link"
      :ui="{
        viewport: 'sm:w-112 shrink-0',
      }"
    />

    <template #right>
      <UButton
        icon="i-lucide-phone"
        color="primary"
        variant="subtle"
        to="tel:+19494189517"
        aria-label="Call 949.418.9517"
        class="xl:hidden"
      />
      <UColorModeButton />
      <UButton
        label="949.418.9517"
        icon="i-lucide-phone"
        color="neutral"
        variant="outline"
        to="tel:+19494189517"
        class="hidden xl:inline-flex"
      />
      <UButton
        label="Free Consultation"
        color="primary"
        variant="solid"
        trailing-icon="i-lucide-arrow-right"
        class="hidden sm:inline-flex xl:hidden"
        @click="openConsultation()"
      />
      <UButton
        label="Get a Free Consultation"
        color="primary"
        variant="solid"
        trailing-icon="i-lucide-arrow-right"
        class="hidden xl:inline-flex"
        @click="openConsultation()"
      />
    </template>

    <template #body>
      <UNavigationMenu :items="navItems" orientation="vertical" class="-mx-2.5" />
      <USeparator class="my-6" />
      <div class="space-y-3">
        <UButton
          label="Call 949.418.9517"
          icon="i-lucide-phone"
          color="neutral"
          variant="subtle"
          to="tel:+19494189517"
          size="lg"
          block
        />
        <UButton
          label="Get a Free Consultation"
          color="primary"
          variant="solid"
          trailing-icon="i-lucide-arrow-right"
          size="lg"
          block
          @click="handleMobileConsultation"
        />
      </div>
    </template>
  </UHeader>

  <UMain class="overflow-x-clip">
    <slot />
  </UMain>

  <ConsultationModal />

  <div class="bg-neutral-700 text-white dark:bg-neutral-900">
    <UContainer class="py-6">
      <div class="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div class="min-w-0">
          <p class="text-xl font-bold tracking-tight sm:text-2xl">
            <span class="text-primary-400">Call</span>
            <a href="tel:+19494189517" class="ml-2 hover:underline">949 418 9517</a>
          </p>
          <p class="mt-1 text-sm leading-relaxed text-neutral-200">
            <span class="text-primary-400 font-medium">Irvine Showroom:</span>
            17155 Von Karman Ave #101, Irvine, CA 92614
            <span class="hidden sm:inline"> · </span>
            <br class="sm:hidden" />
            <a href="mailto:Jeff@UpsideLifts.com" class="underline-offset-2 hover:underline">
              Jeff@UpsideLifts.com
            </a>
          </p>
        </div>
        <Logo inverted />
      </div>
    </UContainer>
  </div>

  <UFooter class="pb-20 lg:pb-0">
    <template #top>
      <UContainer>
        <UFooterColumns :columns="footerColumns">
          <template #left>
            <div class="max-w-xs space-y-3">
              <Logo />
              <p class="text-muted text-sm leading-relaxed">
                Authorized Stiltz Homelifts dealer serving Orange County and Southern California.
                Visit our Irvine showroom or schedule a complimentary in-home assessment with Jeff
                Cullen.
              </p>
            </div>
          </template>
        </UFooterColumns>
      </UContainer>
    </template>

    <template #left>
      <p class="text-muted text-sm">
        © {{ new Date().getFullYear() }} Upside Home Lifts. All rights reserved. · License #1164819
        ·
        <NuxtLink to="/privacy" class="hover:text-highlighted underline underline-offset-2">
          Privacy &amp; SMS Terms
        </NuxtLink>
      </p>
    </template>

    <template #right>
      <UBadge
        label="Authorized Stiltz Dealer · Irvine, CA"
        color="primary"
        variant="subtle"
        size="sm"
        icon="i-lucide-badge-check"
      />
    </template>
  </UFooter>

  <!-- Sticky Mobile Bottom Bar (80% of Paid Search visitors are on mobile) -->
  <div
    class="border-default bg-default/95 fixed inset-x-0 bottom-0 z-40 border-t px-2.5 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-[0_-4px_20px_rgba(0,0,0,0.08)] backdrop-blur-md lg:hidden"
  >
    <div class="mx-auto grid max-w-lg grid-cols-12 gap-2">
      <UButton
        label="Call"
        icon="i-lucide-phone"
        color="neutral"
        variant="outline"
        size="lg"
        to="tel:+19494189517"
        class="col-span-3 justify-center"
        block
      />
      <UButton
        label="Text Jeff"
        icon="i-lucide-message-square"
        color="neutral"
        variant="subtle"
        size="lg"
        :to="smsHref"
        class="col-span-4 justify-center"
        block
      />
      <UButton
        label="Free Quote"
        trailing-icon="i-lucide-arrow-right"
        color="primary"
        variant="solid"
        size="lg"
        class="col-span-5 justify-center"
        block
        @click="handleStickyQuote"
      />
    </div>
  </div>
</template>
