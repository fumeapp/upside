<script setup lang="ts">
import type { FormSubmitEvent } from "@nuxt/ui";
import {
  CONTACT_METHODS,
  LIFT_INTERESTS,
  consultationSchema,
  extractApiErrorMessage,
  type ConsultationInput,
} from "~~/shared/schemas/consultation";
import type { ContactMethod, LiftInterest } from "~/composables/useConsultationModal";

const props = withDefaults(
  defineProps<{
    initialProduct?: LiftInterest;
    initialContactMethod?: ContactMethod;
    initialVeteranSpecial?: boolean;
    compact?: boolean;
    submitLabel?: string;
  }>(),
  {
    initialProduct: "Not Sure Yet — Help Me Choose",
    initialContactMethod: "Phone Call",
    initialVeteranSpecial: false,
    compact: false,
    submitLabel: "Get My Free Estimate",
  },
);

const emit = defineEmits<{
  submitted: [];
}>();

const toast = useToast();
const { trackEvent } = useAnalytics();
const loading = ref(false);
const submitted = ref(false);
const errorMessage = ref("");
const showDetails = ref(Boolean(props.initialVeteranSpecial));

const state = reactive<ConsultationInput>({
  firstName: "",
  lastName: "",
  phone: "",
  zipCode: "",
  email: "",
  contactMethod: props.initialContactMethod,
  productInterest: props.initialProduct,
  comments: "",
  veteranSpecial: props.initialVeteranSpecial,
  smsOptIn: false,
  website: "",
});

watch(
  () => props.initialProduct,
  (val) => {
    if (val) state.productInterest = val;
  },
);

watch(
  () => props.initialContactMethod,
  (val) => {
    if (val) state.contactMethod = val;
  },
);

watch(
  () => props.initialVeteranSpecial,
  (val) => {
    state.veteranSpecial = Boolean(val);
    if (val) showDetails.value = true;
  },
);

const quickModes: {
  label: string;
  shortLabel: string;
  value: ContactMethod;
  icon: string;
}[] = [
  {
    label: "Free Home Survey",
    shortLabel: "Home Survey",
    value: "Phone Call",
    icon: "i-lucide-home",
  },
  {
    label: "15-Min Showroom Ride",
    shortLabel: "Showroom Ride",
    value: "Irvine Showroom Appointment",
    icon: "i-lucide-building-2",
  },
  {
    label: "Email Me Pricing",
    shortLabel: "Email Pricing",
    value: "Email",
    icon: "i-lucide-mail",
  },
];

const contactMethodItems = [...CONTACT_METHODS];
const productInterestItems = LIFT_INTERESTS.filter(
  (item) => item !== "2026 Stiltz Spec & Pricing Guide",
);

const submittedSummary = ref<{ firstName: string; contactMethod: string } | null>(null);

const emailPhotoHref =
  "mailto:Jeff@UpsideLifts.com?subject=Stiltz%20Home%20Elevator%20Question";

const isEmailMode = computed(() => state.contactMethod === "Email");

watch(
  () => state.contactMethod,
  (val) => {
    if (val === "Email") {
      showDetails.value = true;
    }
  },
);

function selectQuickMode(mode: ContactMethod) {
  state.contactMethod = mode;
  if (mode === "Email") {
    showDetails.value = true;
  }
}

async function onSubmit(event: FormSubmitEvent<ConsultationInput>) {
  loading.value = true;
  errorMessage.value = "";
  const { getLeadAttribution } = useLeadAttribution();

  try {
    await $fetch("/api/consultation", {
      method: "POST",
      body: {
        ...event.data,
        source: "website_form",
        ...getLeadAttribution(),
      },
    });

    submittedSummary.value = {
      firstName: event.data.firstName,
      contactMethod: event.data.contactMethod ?? "Phone Call",
    };
    submitted.value = true;

    trackEvent("generate_lead", {
      product_interest: event.data.productInterest,
      contact_method: event.data.contactMethod,
      veteran_special: Boolean(event.data.veteranSpecial),
      zip_code: event.data.zipCode,
      form_mode: showDetails.value ? "detailed" : "express",
    });

    toast.add({
      title: "Request received",
      description: "Jeff Cullen will be in touch shortly.",
      icon: "i-lucide-check-circle",
      color: "primary",
    });

    emit("submitted");
  } catch (err: unknown) {
    errorMessage.value = extractApiErrorMessage(
      err,
      "We couldn't send your request right now. Please call Jeff directly at 949.418.9517.",
    );
  } finally {
    loading.value = false;
  }
}

function resetForm() {
  state.firstName = "";
  state.lastName = "";
  state.phone = "";
  state.zipCode = "";
  state.email = "";
  state.contactMethod = props.initialContactMethod;
  state.productInterest = props.initialProduct;
  state.comments = "";
  state.veteranSpecial = props.initialVeteranSpecial;
  state.smsOptIn = false;
  state.website = "";
  errorMessage.value = "";
  submitted.value = false;
}
</script>

<template>
  <div v-if="submitted && submittedSummary" class="space-y-5 py-6 text-center">
    <div
      class="bg-primary-100 dark:bg-primary-950/60 text-primary-600 dark:text-primary-400 mx-auto flex size-14 items-center justify-center rounded-full"
    >
      <UIcon name="i-lucide-check" class="size-7" />
    </div>

    <div class="space-y-2">
      <h3 class="text-highlighted text-xl font-bold tracking-tight">
        Thank you, {{ submittedSummary.firstName }}!
      </h3>
      <p class="text-muted mx-auto max-w-md text-sm leading-relaxed">
        Your request has been sent directly to Jeff Cullen at Upside Home Lifts. We'll follow up via
        <span class="text-highlighted font-medium">{{ submittedSummary.contactMethod }}</span>
        shortly.
      </p>
    </div>

    <div class="flex flex-wrap items-center justify-center gap-3 pt-2">
      <UButton
        label="Call 949.418.9517"
        icon="i-lucide-phone"
        color="primary"
        variant="solid"
        to="tel:+19494189517"
      />
      <UButton
        label="Email Jeff a Photo"
        icon="i-lucide-mail"
        color="neutral"
        variant="subtle"
        :to="emailPhotoHref"
      />
      <UButton
        label="Submit Another Request"
        color="neutral"
        variant="ghost"
        @click="resetForm"
      />
    </div>
  </div>

  <UForm
    v-else
    :schema="consultationSchema"
    :state="state"
    novalidate
    class="space-y-4"
    @submit="onSubmit"
  >
    <UAlert
      v-if="errorMessage"
      color="error"
      variant="subtle"
      icon="i-lucide-alert-circle"
      :description="errorMessage"
    />

    <!-- Honeypot field hidden from real visitors -->
    <div class="hidden" aria-hidden="true">
      <label for="website-hp">Website</label>
      <input id="website-hp" v-model="state.website" type="text" tabindex="-1" autocomplete="off" />
    </div>

    <!-- Quick 1-Tap Visit / Contact Mode Pills -->
    <div class="space-y-1.5">
      <p class="text-highlighted text-xs font-semibold tracking-wide uppercase">
        How can Jeff help?
      </p>
      <div class="grid grid-cols-3 gap-2">
        <button
          v-for="mode in quickModes"
          :key="mode.value"
          type="button"
          class="flex flex-col items-center justify-center gap-1 rounded-xl border px-2 py-2.5 text-center text-xs font-semibold transition sm:flex-row sm:gap-1.5 sm:px-3"
          :class="
            state.contactMethod === mode.value
              ? 'border-primary bg-primary-50/80 text-primary-700 dark:bg-primary-950/50 dark:text-primary-300 shadow-xs'
              : 'border-default bg-default text-muted hover:border-primary/40 hover:text-highlighted'
          "
          @click="selectQuickMode(mode.value)"
        >
          <UIcon :name="mode.icon" class="size-4 shrink-0" />
          <span class="sm:hidden">{{ mode.shortLabel }}</span>
          <span class="hidden sm:inline">{{ mode.label }}</span>
        </button>
      </div>
    </div>

    <!-- Express 3-Field Core -->
    <UFormField label="Your Name" name="firstName" required>
      <UInput
        v-model="state.firstName"
        placeholder="First & last name"
        autocomplete="name"
        maxlength="80"
        size="lg"
        class="w-full"
      />
    </UFormField>

    <div class="grid gap-3.5 sm:grid-cols-2">
      <UFormField
        :label="isEmailMode ? 'Phone Number (optional)' : 'Phone Number'"
        name="phone"
        :required="!isEmailMode"
      >
        <UInput
          v-model="state.phone"
          type="tel"
          placeholder="(949) 555-0123"
          autocomplete="tel"
          maxlength="30"
          size="lg"
          class="w-full"
        />
      </UFormField>

      <UFormField label="Installation ZIP Code" name="zipCode" required>
        <UInput
          v-model="state.zipCode"
          placeholder="92614"
          autocomplete="postal-code"
          inputmode="numeric"
          maxlength="10"
          size="lg"
          class="w-full"
        />
      </UFormField>
    </div>

    <!-- Optional Details Toggle -->
    <div class="pt-0.5">
      <button
        type="button"
        class="text-muted hover:text-highlighted inline-flex items-center gap-1.5 text-xs font-medium transition"
        @click="showDetails = !showDetails"
      >
        <UIcon
          :name="showDetails ? 'i-lucide-chevron-up' : 'i-lucide-plus-circle'"
          class="text-primary size-4"
        />
        {{
          showDetails
            ? "Hide optional details"
            : "Add email, model preference, Veteran Special, or notes (optional)"
        }}
      </button>
    </div>

    <div v-if="showDetails" class="border-default space-y-4 rounded-xl border p-4">
      <UFormField
        :label="isEmailMode ? 'Email Address' : 'Email (optional)'"
        name="email"
        :required="isEmailMode"
      >
        <UInput
          v-model="state.email"
          type="email"
          placeholder="you@example.com"
          autocomplete="email"
          maxlength="160"
          size="lg"
          class="w-full"
        />
      </UFormField>

      <div class="grid gap-4 sm:grid-cols-2">
        <UFormField label="Preferred Contact Method" name="contactMethod">
          <USelect
            v-model="state.contactMethod"
            :items="contactMethodItems"
            size="lg"
            class="w-full"
          />
        </UFormField>

        <UFormField label="Stiltz Model Interest" name="productInterest">
          <USelect
            v-model="state.productInterest"
            :items="productInterestItems"
            size="lg"
            class="w-full"
          />
        </UFormField>
      </div>

      <UFormField label="Questions or project notes (optional)" name="comments">
        <UTextarea
          v-model="state.comments"
          :rows="compact ? 2 : 3"
          maxlength="2000"
          placeholder="Existing home retrofit, remodel, new build, preferred showroom day..."
          class="w-full"
        />
      </UFormField>

      <div class="space-y-2.5">
        <UCheckbox
          v-model="state.veteranSpecial"
          label="Tell me about the Veteran Special"
          name="veteranSpecial"
        />
        <UCheckbox
          v-model="state.smsOptIn"
          label="Okay to text me updates regarding my consultation"
          name="smsOptIn"
        >
          <template #description>
            Optional. Message &amp; data rates may apply. Reply STOP anytime. See
            <NuxtLink to="/privacy" class="text-primary underline underline-offset-2">
              Privacy &amp; SMS Terms
            </NuxtLink>
            .
          </template>
        </UCheckbox>
      </div>
    </div>

    <UButton
      type="submit"
      :label="
        state.contactMethod === 'Irvine Showroom Appointment'
          ? 'Book My 15-Min Showroom Ride'
          : state.contactMethod === 'Email'
            ? 'Email Me Pricing & Info'
            : submitLabel
      "
      :loading="loading"
      color="primary"
      variant="solid"
      size="xl"
      trailing-icon="i-lucide-arrow-right"
      block
    />

    <div
      class="text-muted flex flex-wrap items-center justify-between gap-2 pt-1 text-xs"
    >
      <span class="inline-flex items-center gap-1">
        <UIcon name="i-lucide-shield-check" class="text-primary size-3.5" />
        No obligation · Direct to local owner Jeff Cullen
      </span>
      <a
        :href="emailPhotoHref"
        class="text-primary inline-flex items-center gap-1 font-semibold hover:underline"
      >
        <UIcon name="i-lucide-mail" class="size-3.5" />
        Or email Jeff a staircase photo
      </a>
    </div>
  </UForm>
</template>
