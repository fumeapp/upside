<script setup lang="ts">
const { open, selectedProduct, selectedContactMethod, preselectVeteranSpecial } =
  useConsultationModal();

const trustChecks = [
  "30-second request",
  "15-min Irvine showroom ride",
  "Free in-home survey",
];
</script>

<template>
  <UModal
    v-model:open="open"
    :title="
      selectedContactMethod === 'Irvine Showroom Appointment'
        ? 'Book a 15-Min Irvine Showroom Ride'
        : 'Get Your Free Estimate & Home Fit Check'
    "
    description="Zero pressure. Speak or text directly with Jeff Cullen, Owner of Upside Home Lifts in Irvine."
    :ui="{
      content: 'w-[calc(100vw-1.5rem)] sm:max-w-xl max-h-[90dvh]',
      header: 'p-4 sm:px-6 sm:py-5',
      body: 'overflow-y-auto p-4 sm:p-6',
    }"
  >
    <template #body>
      <div class="space-y-4 sm:space-y-5">
        <div
          class="border-default bg-elevated/60 flex flex-wrap items-center gap-x-4 gap-y-1.5 rounded-lg border px-3 py-2 text-xs font-medium sm:px-3.5 sm:py-2.5"
        >
          <span
            v-for="item in trustChecks"
            :key="item"
            class="text-highlighted inline-flex items-center gap-1.5"
          >
            <UIcon name="i-lucide-check" class="text-primary size-3.5 shrink-0" />
            {{ item }}
          </span>
        </div>

        <ConsultationForm
          :initial-product="selectedProduct"
          :initial-contact-method="selectedContactMethod"
          :initial-veteran-special="preselectVeteranSpecial"
          compact
          submit-label="Get My Free Estimate"
        />
      </div>
    </template>
  </UModal>
</template>
