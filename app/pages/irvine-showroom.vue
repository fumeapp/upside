<script setup lang="ts">
import type { AccordionItem, ButtonProps, PageFeatureProps } from "@nuxt/ui";
import { buildFaqSchema } from "~/utils/schema";

const { openConsultation } = useConsultationModal();

useSeoMeta({
  title: "Irvine Stiltz Home Elevator Showroom — Book a 15-Min Test Ride",
  ogTitle: "Test-Ride a Working Stiltz Home Elevator in Irvine, CA | Upside Home Lifts",
  description:
    "Visit the Upside Home Lifts showroom at 17155 Von Karman Ave #101, Irvine, CA 92614. Take a relaxed, zero-pressure 15-minute test ride on a working Stiltz Homelift with owner Jeff Cullen.",
});

const heroLinks: ButtonProps[] = [
  {
    label: "Book 15-Min Showroom Ride",
    size: "xl",
    color: "primary",
    trailingIcon: "i-lucide-arrow-right",
    to: "#book-ride",
  },
  {
    label: "Get Directions (Irvine)",
    size: "xl",
    color: "neutral",
    variant: "subtle",
    icon: "i-lucide-map-pin",
    to: "https://maps.google.com/?q=17155+Von+Karman+Ave+%23101,+Irvine,+CA+92614",
    target: "_blank",
  },
];

const showroomHighlights: PageFeatureProps[] = [
  {
    title: "Ride a Live Working Stiltz Homelift",
    description:
      "Hear how whisper-quiet the electric drive really is, test the smooth start/stop, and feel the cabin space in person before making any decision.",
    icon: "i-lucide-sparkles",
  },
  {
    title: "Compare Duo Alta & Trio Alta Footprints",
    description:
      "Step inside the footprint, test wheelchair/walker clearance, and see how little floor area a shaftless Stiltz lift uses compared to a traditional elevator.",
    icon: "i-lucide-maximize-2",
  },
  {
    title: "Bring Floor Plans or Staircase Photos",
    description:
      "Bring your architect's plans or photos on your phone—Jeff will help identify the cleanest placement options and answer permitting and timeline questions on the spot.",
    icon: "i-lucide-drafting-compass",
  },
  {
    title: "Zero Pressure · Private Appointment",
    description:
      "No home visit required to start. Drop by our quiet Irvine Business Complex suite near John Wayne Airport for a relaxed 15–30 minute walkthrough.",
    icon: "i-lucide-shield-check",
  },
];

const showroomFaq: AccordionItem[] = [
  {
    label: "Where is the Upside Home Lifts showroom located?",
    icon: "i-lucide-map-pin",
    content:
      "We are located at 17155 Von Karman Ave #101, Irvine, CA 92614—minutes off the 405 and 55 freeways near John Wayne Airport, with easy free parking right outside our ground-floor suite.",
  },
  {
    label: "Do I need an appointment to test-ride a Stiltz lift?",
    icon: "i-lucide-calendar",
    content:
      "Yes—appointments ensure owner Jeff Cullen is in the showroom (not out on a home survey) so you get a private, unhurried demonstration. Same-week and weekend appointments are often available.",
  },
  {
    label: "Can my spouse, adult children, or contractor come along?",
    icon: "i-lucide-users",
    content:
      "Absolutely! Many families bring parents, spouses, or their remodeling contractor so everyone can ride the lift and ask questions together.",
  },
];

useHead({
  script: [
    {
      type: "application/ld+json",
      innerHTML: JSON.stringify(buildFaqSchema(showroomFaq)),
    },
  ],
});
</script>

<template>
  <UPage>
    <UPageHero
      headline="Private Showroom · 17155 Von Karman Ave #101, Irvine, CA"
      title="Test-Ride a Real Stiltz Home Elevator in 15 Minutes"
      description="Not ready for an in-home visit yet? Come see and ride a working Stiltz Homelift at our Irvine showroom—zero pressure, easy ground-floor parking, and straight answers directly from owner Jeff Cullen."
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
      headline="Why Visit First?"
      title="Five minutes inside a real lift beats hours of online research"
      description="Homeowners drive down from Los Angeles, up from San Diego, and across Orange County to experience how quiet and compact a Stiltz lift truly is."
      :features="showroomHighlights"
    />

    <USeparator />

    <UPageSection id="book-ride">
      <div
        class="border-default bg-default grid overflow-hidden rounded-2xl border shadow-xl lg:grid-cols-12"
      >
        <div
          class="bg-neutral-100/90 dark:bg-neutral-900/90 flex flex-col justify-between space-y-6 p-5 sm:p-8 lg:col-span-5 lg:p-10"
        >
          <div class="space-y-4">
            <UBadge
              label="Irvine Showroom · By Appointment"
              color="primary"
              variant="subtle"
              size="md"
              icon="i-lucide-building-2"
            />
            <h2 class="text-highlighted text-2xl font-bold tracking-tight sm:text-3xl">
              Reserve Your Private 15-Min Test Ride
            </h2>
            <p class="text-muted text-sm leading-relaxed sm:text-base">
              Leave your name, phone, and ZIP below and Jeff will text or call you back with open
              showroom times—including flexible weekday or Saturday slots.
            </p>
            <div class="border-default bg-default/70 space-y-2 rounded-xl border p-4 text-sm">
              <p class="text-highlighted font-semibold">Showroom Address</p>
              <p class="text-muted">17155 Von Karman Ave #101<br />Irvine, CA 92614</p>
              <p class="text-muted text-xs">
                Easy access from I-405, SR-55 &amp; John Wayne Airport · Free ground-level parking
              </p>
            </div>
            <div class="flex flex-wrap gap-2 pt-1">
              <UButton
                label="Ask About Veteran Special"
                color="primary"
                variant="subtle"
                size="sm"
                icon="i-lucide-medal"
                @click="
                  openConsultation({
                    contactMethod: 'Irvine Showroom Appointment',
                    veteranSpecial: true,
                  })
                "
              />
              <UButton label="See Pricing Guide" to="/cost" color="neutral" variant="outline" size="sm" />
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
                href="sms:+19494189517?&body=Hi%20Jeff%2C%20I%27d%20like%20to%20stop%20by%20the%20Irvine%20showroom%20for%20a%20quick%20Stiltz%20test%20ride."
                class="text-primary inline-flex items-center gap-1.5 font-semibold hover:underline"
              >
                <UIcon name="i-lucide-message-square" class="size-4" />
                Text Jeff for Open Times
              </a>
            </div>
            <p class="text-muted text-xs">CA License #1164819 · Authorized Stiltz Homelifts Dealer</p>
          </div>
        </div>

        <div class="p-5 sm:p-8 lg:col-span-7 lg:p-10">
          <ConsultationForm
            initial-contact-method="Irvine Showroom Appointment"
            submit-label="Book My 15-Min Showroom Ride"
          />
        </div>
      </div>
    </UPageSection>

    <USeparator />

    <UPageSection headline="Showroom FAQ" title="Planning your Irvine showroom visit">
      <div class="mx-auto w-full max-w-3xl">
        <UAccordion :items="showroomFaq" />
      </div>
    </UPageSection>
  </UPage>
</template>
