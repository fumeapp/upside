<script setup lang="ts">
import type { LiftInterest } from "~/composables/useConsultationModal";
import {
  extractApiErrorMessage,
  isValidEmail,
  isValidName,
  isValidPhoneNumber,
  isValidZipCode,
  normalizeEmail,
  normalizePhoneNumber,
  sanitizeSingleLine,
} from "~~/shared/schemas/consultation";

const props = withDefaults(
  defineProps<{
    id?: string;
    heading?: string;
    subheading?: string;
  }>(),
  {
    id: "price-estimator",
    heading: "30-Second SoCal Stiltz Price & Fit Estimator",
    subheading:
      "Tap 3 quick options to see your realistic Southern California turnkey range and get the official Stiltz brochure sent directly by Jeff Cullen.",
  },
);

type ModelChoice = "duo" | "trio" | "unsure";
type ProjectChoice = "retrofit" | "new-build";
type RegionChoice = "Orange County" | "Los Angeles / Long Beach" | "San Diego" | "Other SoCal";

const { trackEvent } = useAnalytics();
const toast = useToast();

const step = ref<1 | 2>(1);
const model = ref<ModelChoice>("duo");
const projectType = ref<ProjectChoice>("retrofit");
const region = ref<RegionChoice>("Orange County");

const fullName = ref("");
const phone = ref("");
const email = ref("");
const zipCode = ref("");
const veteranSpecial = ref(false);
const smsOptIn = ref(false);
const website = ref(""); // honeypot

const loading = ref(false);
const submitted = ref(false);
const errorMessage = ref("");

const modelOptions: {
  value: ModelChoice;
  title: string;
  detail: string;
  badge: string;
  interest: LiftInterest;
}[] = [
  {
    value: "duo",
    title: "Stiltz Duo Alta",
    detail: "Compact 2-person · 8.5 sq ft",
    badge: "Most Popular",
    interest: "Stiltz Duo Alta (Compact 2-Person)",
  },
  {
    value: "trio",
    title: "Stiltz Trio Alta",
    detail: "Wheelchair / 3-person · 15 sq ft",
    badge: "Wheelchair Ready",
    interest: "Stiltz Trio Alta (Wheelchair Accessible)",
  },
  {
    value: "unsure",
    title: "Not Sure Yet",
    detail: "Help me compare Duo vs. Trio",
    badge: "Free Guidance",
    interest: "Not Sure Yet — Help Me Choose",
  },
];

const projectOptions: { value: ProjectChoice; title: string; detail: string }[] = [
  {
    value: "retrofit",
    title: "Existing Home Retrofit",
    detail: "Retrofit with 1–2 day lift install",
  },
  {
    value: "new-build",
    title: "New Build / Remodel",
    detail: "Coordinate with your builder or architect",
  },
];

const regionOptions: RegionChoice[] = [
  "Orange County",
  "Los Angeles / Long Beach",
  "San Diego",
  "Other SoCal",
];

const selectedModelOption = computed(
  () => modelOptions.find((m) => m.value === model.value) ?? modelOptions[0],
);

const estimate = computed(() => {
  if (model.value === "duo") {
    return projectType.value === "new-build"
      ? {
          range: "$30,000 – $40,000",
          label: "Stiltz Duo Alta · New Build / Remodel",
          note: "Turnkey lift supply, delivery & 1–2 day installation. New-build framing often reduces aperture prep cost.",
        }
      : {
          range: "$32,000 – $44,000",
          label: "Stiltz Duo Alta · Existing Home Retrofit",
          note: "Typical SoCal turnkey range including lift, aperture framing & dedicated 220V prep. No shaft or pit needed.",
        };
  }
  if (model.value === "trio") {
    return projectType.value === "new-build"
      ? {
          range: "$38,000 – $50,000",
          label: "Stiltz Trio Alta · New Build / Remodel",
          note: "Wheelchair-accessible 15 sq ft cabin (standard or Thru-Car). Available with three-story travel for multi-level SoCal homes.",
        }
      : {
          range: "$40,000 – $54,000",
          label: "Stiltz Trio Alta · Existing Home Retrofit",
          note: "Typical SoCal turnkey range including wheelchair-ready lift, floor opening & 220V electrical—no shaft or pit.",
        };
  }
  return {
    range: "$32,000 – $52,000",
    label: "Duo Alta vs. Trio Alta · SoCal Turnkey Range",
    note: "Exact pricing depends on cabin size (8.5 vs. 15 sq ft), ceiling height, and placement—typically half the cost of a shaft elevator.",
  };
});

function showEstimate() {
  step.value = 2;
  errorMessage.value = "";
  trackEvent("estimator_step_complete", {
    model: model.value,
    project_type: projectType.value,
    region: region.value,
    estimated_range: estimate.value.range,
  });
}

async function submitEstimateRequest() {
  errorMessage.value = "";

  const cleanedName = sanitizeSingleLine(fullName.value);
  const cleanedPhone = sanitizeSingleLine(phone.value);
  const cleanedEmail = normalizeEmail(email.value);
  const cleanedZip = sanitizeSingleLine(zipCode.value);

  if (!isValidName(cleanedName)) {
    errorMessage.value =
      "Please enter your valid name (letters only) so Jeff knows who to send the brochure to.";
    return;
  }
  if (!isValidPhoneNumber(cleanedPhone)) {
    errorMessage.value = "Please enter a valid 10-digit phone number (with area code).";
    return;
  }
  if (!isValidEmail(cleanedEmail)) {
    errorMessage.value = "Please enter a valid email address so we can send your Stiltz brochure.";
    return;
  }
  if (!isValidZipCode(cleanedZip)) {
    errorMessage.value = "Please enter a valid 5-digit US ZIP code.";
    return;
  }

  const nameParts = cleanedName.split(/\s+/);
  const firstName = nameParts[0] || cleanedName;
  const lastName = nameParts.slice(1).join(" ");
  const normalizedPhone = normalizePhoneNumber(cleanedPhone);

  const projectLabel =
    projectType.value === "new-build" ? "New Build / Remodel" : "Existing Home Retrofit";

  loading.value = true;
  const { getLeadAttribution } = useLeadAttribution();
  try {
    await $fetch("/api/consultation", {
      method: "POST",
      body: {
        firstName,
        lastName,
        phone: normalizedPhone,
        email: cleanedEmail,
        zipCode: cleanedZip,
        contactMethod: smsOptIn.value ? "Text Message" : "Phone Call",
        productInterest: selectedModelOption.value.interest,
        veteranSpecial: veteranSpecial.value,
        smsOptIn: smsOptIn.value,
        website: website.value,
        source: "price_estimator",
        ...getLeadAttribution(),
        comments: `[30-Second Price Estimator] Model: ${selectedModelOption.value.title} | Project: ${projectLabel} | Region: ${region.value} | Shown Ballpark: ${estimate.value.range} | Requested official Stiltz brochure & exact SoCal quote.`,
      },
    });

    phone.value = normalizedPhone;
    email.value = cleanedEmail;
    zipCode.value = cleanedZip;
    submitted.value = true;

    trackEvent("generate_lead", {
      lead_source: "price_estimator",
      product_interest: selectedModelOption.value.interest,
      project_type: projectType.value,
      region: region.value,
      veteran_special: veteranSpecial.value,
      zip_code: cleanedZip,
    });

    toast.add({
      title: "Brochure & quote request sent!",
      description: "Jeff Cullen will send your Stiltz brochure and exact pricing shortly.",
      icon: "i-lucide-check-circle",
      color: "primary",
    });
  } catch (err: unknown) {
    errorMessage.value = extractApiErrorMessage(
      err,
      "We couldn't submit your request right now. Please call Jeff directly at 949.418.9517.",
    );
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <div
    :id="props.id"
    class="border-default bg-default mx-auto w-full max-w-4xl overflow-hidden rounded-2xl border shadow-xl"
  >
    <!-- Header Banner -->
    <div
      class="bg-neutral-100/90 dark:bg-neutral-900/90 border-default flex flex-col justify-between gap-3 border-b px-5 py-5 sm:flex-row sm:items-center sm:px-7"
    >
      <div class="space-y-1">
        <div class="flex flex-wrap items-center gap-2">
          <UBadge
            label="Instant Ballpark + Official Brochure"
            color="primary"
            variant="subtle"
            size="sm"
            icon="i-lucide-calculator"
          />
          <span class="text-muted text-xs font-medium">
            Step {{ step }} of 2 · No obligation
          </span>
        </div>
        <h2 class="text-highlighted text-xl font-bold tracking-tight sm:text-2xl">
          {{ props.heading }}
        </h2>
        <p class="text-muted text-sm leading-relaxed">
          {{ props.subheading }}
        </p>
      </div>
    </div>

    <!-- Body -->
    <div class="p-5 sm:p-7">
      <!-- Submitted State -->
      <div v-if="submitted" class="space-y-4 py-6 text-center">
        <div
          class="bg-primary-100 dark:bg-primary-950/60 text-primary-600 dark:text-primary-400 mx-auto flex size-14 items-center justify-center rounded-full"
        >
          <UIcon name="i-lucide-check" class="size-7" />
        </div>
        <div class="space-y-1.5">
          <h3 class="text-highlighted text-xl font-bold">
            Your SoCal Estimate &amp; Brochure Request Is In!
          </h3>
          <p class="text-muted mx-auto max-w-lg text-sm leading-relaxed">
            Estimated range for <span class="text-highlighted font-semibold">{{ estimate.label }}</span>:
            <span class="text-primary font-bold">{{ estimate.range }}</span>. Jeff Cullen will follow
            up with the official Stiltz brochure and exact pricing for ZIP {{ zipCode }}.
          </p>
        </div>
        <div class="flex flex-wrap items-center justify-center gap-3 pt-2">
          <UButton
            label="Call Jeff Now · 949.418.9517"
            icon="i-lucide-phone"
            color="primary"
            size="lg"
            to="tel:+19494189517"
          />
          <UButton
            label="Start Another Estimate"
            color="neutral"
            variant="outline"
            size="lg"
            @click="
              submitted = false;
              step = 1;
            "
          />
        </div>
      </div>

      <!-- STEP 1: 3-Tap Selections -->
      <div v-else-if="step === 1" class="space-y-6">
        <!-- Q1: Model -->
        <div class="space-y-2.5">
          <p class="text-highlighted text-sm font-semibold">
            1. Which cabin size fits your home?
          </p>
          <div class="grid gap-3 sm:grid-cols-3">
            <button
              v-for="opt in modelOptions"
              :key="opt.value"
              type="button"
              :class="[
                'flex flex-col items-start gap-1 rounded-xl border p-3.5 text-left transition-all cursor-pointer',
                model === opt.value
                  ? 'border-primary bg-primary-50/70 dark:bg-primary-950/35 ring-primary/30 ring-2'
                  : 'border-default bg-default hover:border-primary/50',
              ]"
              @click="model = opt.value"
            >
              <UBadge
                :label="opt.badge"
                :color="model === opt.value ? 'primary' : 'neutral'"
                variant="subtle"
                size="xs"
              />
              <span class="text-highlighted mt-1 text-sm font-bold">{{ opt.title }}</span>
              <span class="text-muted text-xs">{{ opt.detail }}</span>
            </button>
          </div>
        </div>

        <!-- Q2: Project Type -->
        <div class="space-y-2.5">
          <p class="text-highlighted text-sm font-semibold">
            2. What type of home project is this?
          </p>
          <div class="grid gap-3 sm:grid-cols-2">
            <button
              v-for="opt in projectOptions"
              :key="opt.value"
              type="button"
              :class="[
                'flex flex-col items-start gap-0.5 rounded-xl border p-3.5 text-left transition-all cursor-pointer',
                projectType === opt.value
                  ? 'border-primary bg-primary-50/70 dark:bg-primary-950/35 ring-primary/30 ring-2'
                  : 'border-default bg-default hover:border-primary/50',
              ]"
              @click="projectType = opt.value"
            >
              <span class="text-highlighted text-sm font-bold">{{ opt.title }}</span>
              <span class="text-muted text-xs">{{ opt.detail }}</span>
            </button>
          </div>
        </div>

        <!-- Q3: Region -->
        <div class="space-y-2.5">
          <p class="text-highlighted text-sm font-semibold">
            3. Where in Southern California is your home?
          </p>
          <div class="flex flex-wrap gap-2">
            <button
              v-for="loc in regionOptions"
              :key="loc"
              type="button"
              :class="[
                'rounded-lg border px-3.5 py-2 text-sm font-medium transition-all cursor-pointer',
                region === loc
                  ? 'border-primary bg-primary text-white dark:text-neutral-950'
                  : 'border-default bg-default text-highlighted hover:border-primary/50',
              ]"
              @click="region = loc"
            >
              {{ loc }}
            </button>
          </div>
        </div>

        <div class="flex flex-col items-stretch justify-between gap-3 pt-1 sm:flex-row sm:items-center">
          <UButton
            label="See My SoCal Price Estimate"
            color="primary"
            variant="solid"
            size="xl"
            trailing-icon="i-lucide-arrow-right"
            class="justify-center sm:w-auto"
            @click="showEstimate"
          />
          <p class="text-muted text-xs sm:text-right">
            Or call Jeff Cullen directly:
            <a
              href="tel:+19494189517"
              class="text-primary font-semibold hover:underline"
            >
              949.418.9517
            </a>
          </p>
        </div>
      </div>

      <!-- STEP 2: Tailored Ballpark + Fast Brochure/Quote Capture -->
      <div v-else class="space-y-6">
        <div
          class="border-primary/30 bg-primary-50/60 dark:bg-primary-950/30 rounded-xl border p-4 sm:p-5"
        >
          <div class="flex flex-wrap items-start justify-between gap-3">
            <div class="space-y-1">
              <p class="text-primary text-xs font-semibold uppercase tracking-wide">
                Estimated Turnkey Range ({{ region }})
              </p>
              <p class="text-highlighted text-2xl font-extrabold tracking-tight sm:text-3xl">
                {{ estimate.range }}
              </p>
              <p class="text-highlighted text-sm font-medium">{{ estimate.label }}</p>
            </div>
            <UButton
              label="Edit Choices"
              icon="i-lucide-arrow-left"
              color="neutral"
              variant="ghost"
              size="xs"
              @click="step = 1"
            />
          </div>
          <p class="text-muted mt-2 text-xs leading-relaxed sm:text-sm">
            {{ estimate.note }}
          </p>
          <div class="mt-3 flex flex-wrap gap-2">
            <UBadge label="No Shaft or Concrete Pit" color="neutral" variant="outline" size="xs" />
            <UBadge label="1–2 Day Lift Install" color="neutral" variant="outline" size="xs" />
            <UBadge label="Test-Ride at Irvine Showroom" color="neutral" variant="outline" size="xs" />
          </div>
        </div>

        <form class="space-y-4" novalidate @submit.prevent="submitEstimateRequest">
          <div class="space-y-1">
            <h3 class="text-highlighted text-base font-bold">
              Where should Jeff send your official Stiltz brochure &amp; exact quote?
            </h3>
            <p class="text-muted text-xs">
              Locally owned &amp; CA Licensed #1164819 — zero pushy call centers.
            </p>
          </div>

          <UAlert
            v-if="errorMessage"
            color="error"
            variant="subtle"
            icon="i-lucide-alert-circle"
            :description="errorMessage"
          />

          <div class="hidden" aria-hidden="true">
            <label for="est-website-hp">Website</label>
            <input id="est-website-hp" v-model="website" type="text" tabindex="-1" autocomplete="off" />
          </div>

          <div class="grid gap-3.5 sm:grid-cols-2">
            <UFormField label="Your Name" required>
              <UInput
                v-model="fullName"
                placeholder="Full name"
                autocomplete="name"
                maxlength="80"
                size="lg"
                class="w-full"
              />
            </UFormField>
            <UFormField label="Phone Number" required>
              <UInput
                v-model="phone"
                type="tel"
                placeholder="(949) 555-0123"
                autocomplete="tel"
                maxlength="30"
                size="lg"
                class="w-full"
              />
            </UFormField>
          </div>

          <div class="grid gap-3.5 sm:grid-cols-2">
            <UFormField label="Email (for brochure PDF)" required>
              <UInput
                v-model="email"
                type="email"
                placeholder="you@example.com"
                autocomplete="email"
                maxlength="160"
                size="lg"
                class="w-full"
              />
            </UFormField>
            <UFormField label="Installation ZIP Code" required>
              <UInput
                v-model="zipCode"
                placeholder="92614"
                autocomplete="postal-code"
                inputmode="numeric"
                maxlength="10"
                size="lg"
                class="w-full"
              />
            </UFormField>
          </div>

          <div class="flex flex-wrap gap-x-6 gap-y-2 pt-0.5">
            <UCheckbox v-model="veteranSpecial" label="Include Veteran Special discount info" />
            <UCheckbox v-model="smsOptIn" label="Okay to text me my quote &amp; brochure" />
          </div>

          <div class="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center">
            <UButton
              type="submit"
              label="Send My Brochure & Exact Quote"
              :loading="loading"
              color="primary"
              variant="solid"
              size="xl"
              trailing-icon="i-lucide-send"
              class="flex-1 justify-center"
            />
            <UButton
              label="Call 949.418.9517"
              icon="i-lucide-phone"
              color="neutral"
              variant="outline"
              size="xl"
              to="tel:+19494189517"
              class="justify-center"
            />
          </div>
        </form>
      </div>
    </div>
  </div>
</template>
