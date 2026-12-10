<script setup lang="ts">
import {
  extractApiErrorMessage,
  isValidEmail,
  isValidName,
  isValidZipCode,
  normalizeEmail,
  sanitizeSingleLine,
} from "~~/shared/schemas/consultation";

const toast = useToast();
const { trackEvent } = useAnalytics();
const { getLeadAttribution } = useLeadAttribution();

const firstName = ref("");
const email = ref("");
const zipCode = ref("");
const website = ref("");
const loading = ref(false);
const unlocked = ref(false);
const errorMessage = ref("");

const specRows = [
  {
    spec: "Footprint",
    duo: "8.5 sq ft (approx. 31″ × 41″)",
    trio: "15 sq ft (approx. 41″ × 52″)",
  },
  {
    spec: "Capacity",
    duo: "2 people · 375 lb",
    trio: "3 people or full wheelchair · up to 550 lb",
  },
  {
    spec: "Travel Height",
    duo: "2 floors (up to 14 ft travel)",
    trio: "2–3 floors (three-story travel)",
  },
  {
    spec: "Shaft / Pit / Machine Room",
    duo: "None — twin self-supporting rails",
    trio: "None — twin self-supporting rails",
  },
  {
    spec: "Electrical & Install Time",
    duo: "Dedicated 220V · 1–2 day lift install",
    trio: "Dedicated 220V · 1–2 day lift install",
  },
  {
    spec: "Typical SoCal Turnkey Range",
    duo: "$30,000 – $44,000*",
    trio: "$38,000 – $54,000*",
  },
];

async function unlockGuide() {
  errorMessage.value = "";
  const cleanedName = sanitizeSingleLine(firstName.value);
  const cleanedEmail = normalizeEmail(email.value);
  const cleanedZip = sanitizeSingleLine(zipCode.value);

  if (!isValidName(cleanedName)) {
    errorMessage.value = "Please enter your valid first name (letters only).";
    return;
  }
  if (!isValidEmail(cleanedEmail)) {
    errorMessage.value = "Please enter a valid email address.";
    return;
  }
  if (!isValidZipCode(cleanedZip)) {
    errorMessage.value = "Please enter a valid 5-digit US ZIP code.";
    return;
  }

  loading.value = true;
  try {
    await $fetch("/api/consultation", {
      method: "POST",
      body: {
        firstName: cleanedName,
        email: cleanedEmail,
        zipCode: cleanedZip,
        contactMethod: "Email",
        productInterest: "2026 Stiltz Spec & Pricing Guide",
        comments: "Unlocked the 2026 SoCal Stiltz Spec & Pricing Cheat Sheet on upsidelifts.com.",
        website: website.value,
        source: "spec_guide",
        ...getLeadAttribution(),
      },
    });

    unlocked.value = true;

    trackEvent("spec_guide_download", {
      zip_code: cleanedZip,
    });
    trackEvent("generate_lead", {
      product_interest: "2026 Stiltz Spec & Pricing Guide",
      contact_method: "Email",
      zip_code: cleanedZip,
    });

    toast.add({
      title: "2026 Spec & Pricing Guide unlocked",
      description: "You can review or print it below—and Jeff can answer any floor-plan questions.",
      icon: "i-lucide-file-check",
      color: "primary",
    });
  } catch (err: unknown) {
    errorMessage.value = extractApiErrorMessage(
      err,
      "We couldn't unlock the guide right now. Please call Jeff at 949.418.9517.",
    );
  } finally {
    loading.value = false;
  }
}

function printGuide() {
  if (import.meta.client) {
    window.print();
  }
}
</script>

<template>
  <div
    id="spec-guide"
    class="border-primary/25 bg-elevated/60 overflow-hidden rounded-2xl border p-5 shadow-md sm:p-8"
  >
    <div v-if="!unlocked" class="grid items-center gap-6 lg:grid-cols-12">
      <div class="space-y-3 lg:col-span-6">
        <UBadge
          label="Free 2026 SoCal Spec & Pricing Cheat Sheet"
          color="primary"
          variant="subtle"
          icon="i-lucide-file-text"
        />
        <h3 class="text-highlighted text-xl font-bold tracking-tight sm:text-2xl">
          Comparing options with family, an architect, or your contractor?
        </h3>
        <p class="text-muted text-sm leading-relaxed">
          Unlock our 1-page printable <strong>2026 Duo Alta &amp; Trio Alta Spec Sheet</strong>
          with exact footprints, electrical specs, three-story travel details, and Southern
          California turnkey budget ranges.
        </p>
        <div class="text-muted flex flex-wrap gap-x-4 gap-y-1 text-xs">
          <span class="inline-flex items-center gap-1">
            <UIcon name="i-lucide-check" class="text-primary size-3.5" />
            Instant on-screen &amp; printable PDF
          </span>
          <span class="inline-flex items-center gap-1">
            <UIcon name="i-lucide-check" class="text-primary size-3.5" />
            Zero sales calls unless you ask
          </span>
        </div>
      </div>

      <form class="space-y-3 lg:col-span-6" novalidate @submit.prevent="unlockGuide">
        <div class="hidden" aria-hidden="true">
          <input v-model="website" type="text" tabindex="-1" autocomplete="off" />
        </div>

        <UAlert
          v-if="errorMessage"
          color="error"
          variant="subtle"
          icon="i-lucide-alert-circle"
          :description="errorMessage"
        />

        <div class="grid gap-3 sm:grid-cols-2">
          <UInput
            v-model="firstName"
            placeholder="First name"
            autocomplete="given-name"
            maxlength="80"
            size="lg"
          />
          <UInput
            v-model="zipCode"
            placeholder="ZIP code (e.g. 92614)"
            autocomplete="postal-code"
            inputmode="numeric"
            maxlength="10"
            size="lg"
          />
        </div>

        <div class="flex flex-col gap-3 sm:flex-row">
          <UInput
            v-model="email"
            type="email"
            placeholder="Email address"
            autocomplete="email"
            maxlength="160"
            size="lg"
            class="flex-1"
          />
          <UButton
            type="submit"
            label="Unlock Spec Guide"
            trailing-icon="i-lucide-arrow-right"
            color="primary"
            variant="solid"
            size="lg"
            :loading="loading"
          />
        </div>
      </form>
    </div>

    <div v-else class="space-y-5">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <UBadge
            label="Unlocked · 2026 SoCal Stiltz Spec & Pricing Sheet"
            color="primary"
            variant="subtle"
            icon="i-lucide-check-circle"
          />
          <h3 class="text-highlighted mt-2 text-xl font-bold tracking-tight">
            Stiltz Duo Alta vs. Trio Alta — Quick Architect &amp; Homeowner Specs
          </h3>
        </div>
        <div class="flex flex-wrap gap-2">
          <UButton
            label="Print / Save PDF"
            icon="i-lucide-printer"
            color="primary"
            variant="solid"
            size="sm"
            @click="printGuide"
          />
          <UButton
            label="Email Jeff a Floor Plan"
            icon="i-lucide-mail"
            color="neutral"
            variant="outline"
            size="sm"
            to="mailto:Jeff@UpsideLifts.com?subject=2026%20Stiltz%20Spec%20Guide%20-%20Floor%20Plan%20Question"
          />
        </div>
      </div>

      <div class="border-default overflow-x-auto rounded-xl border">
        <table class="w-full text-left text-sm">
          <thead class="bg-default/80 border-default border-b">
            <tr>
              <th class="text-highlighted px-4 py-3 font-semibold">Specification</th>
              <th class="text-primary px-4 py-3 font-semibold">Stiltz Duo Alta</th>
              <th class="text-highlighted px-4 py-3 font-semibold">Stiltz Trio Alta</th>
            </tr>
          </thead>
          <tbody class="divide-default divide-y">
            <tr v-for="row in specRows" :key="row.spec" class="bg-default/40">
              <td class="text-highlighted px-4 py-2.5 font-medium">{{ row.spec }}</td>
              <td class="text-muted px-4 py-2.5">{{ row.duo }}</td>
              <td class="text-muted px-4 py-2.5">{{ row.trio }}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <p class="text-muted text-xs leading-relaxed">
        *Turnkey ranges include lift equipment, standard aperture prep coordination, delivery, and
        authorized factory installation in Orange County, Los Angeles, and San Diego. Ask Jeff
        Cullen (949.418.9517) about our Veteran Special or a 15-minute test ride at 17155 Von Karman
        Ave #101, Irvine, CA 92614.
      </p>
    </div>
  </div>
</template>
