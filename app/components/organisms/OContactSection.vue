<script setup lang="ts">
import { links } from '~~/shared/config/links'

const localePath = useLocalePath()
const { t } = useI18n()
const toast = useToast()

const formData = ref({ name: '', email: '', message: '', budget: '', timeline: '' })
const submitted = ref(false)
const sending = ref(false)
const error = ref('')

async function handleSubmit() {
  const { name, email, message, budget, timeline } = formData.value
  // This used to return silently: press Send with an empty form and nothing happened at all — no message, no
  // highlight, no request. A visitor has no way to tell that from a broken button. Say what is missing.
  if (!name || !email || !message) {
    toast.error(t('contact.missing_fields'))
    return
  }
  submitted.value = false
  sending.value = true
  error.value = ''
  try {
    await $fetch('/api/contact', { method: 'POST', body: { name, email, message, budget, timeline } })
    submitted.value = true
    // A delivered enquiry is the site's only real conversion. Reported from the success path so it
    // counts outcomes, not attempts.
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('analytics:track', { detail: { name: 'contact_submit' } }))
    }
    formData.value = { name: '', email: '', message: '' }
  } catch (e: any) {
    error.value = e?.data?.statusMessage || t('contact.error')
    toast.error(error.value)
  } finally {
    sending.value = false
  }
}
</script>

<template>
  <!-- Toasts are rendered by app/plugins/toast-host.client.ts, which owns one live region for the whole app. The
       host used to be a component mounted here because the layout could not afford it: the CSP hash on the eight
       prerendered /work/* pages was already at 1998 of Cloudflare's 2000-character limit. A plugin adds no inline
       script, so it costs nothing and every route gets one. -->
  <section id="contact" class="contact-section py-20 md:py-28 bg-[var(--md-sys-color-surface-container-low)]">
    <div class="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8">
      <div class="contact-heading">
        <p class="section-eyebrow">{{ t('contact.title') }}</p>
        <h2>{{ t('contact.subtitle') }}</h2>
      </div>

      <div v-if="submitted" role="status" aria-live="polite" aria-atomic="true" class="mb-8 p-6 rounded-3xl bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)] text-center">
        <AIcon name="check_circle" size="lg" filled />
        <p class="font-semibold mt-2">{{ t('contact.success') }}</p>
      </div>

      <form @submit.prevent="handleSubmit" class="space-y-6">
        <div>
          <label for="name" class="block text-sm font-medium text-[var(--md-sys-color-on-surface)] mb-2">{{ t('contact.name') }}</label>
          <input id="name" v-model="formData.name" type="text" autocomplete="name" maxlength="100" required class="w-full px-5 py-3 rounded-2xl bg-[var(--md-sys-color-surface-container)] border border-[var(--md-sys-color-outline-variant)] text-[var(--md-sys-color-on-surface)] placeholder:text-[var(--md-sys-color-on-surface-variant)] focus:outline-none focus:ring-2 focus:ring-[var(--md-sys-color-primary)] focus:border-transparent transition-all" :placeholder="t('contact.name')" />
        </div>
        <div>
          <label for="email" class="block text-sm font-medium text-[var(--md-sys-color-on-surface)] mb-2">{{ t('contact.email') }}</label>
          <input id="email" v-model="formData.email" type="email" autocomplete="email" maxlength="254" required class="w-full px-5 py-3 rounded-2xl bg-[var(--md-sys-color-surface-container)] border border-[var(--md-sys-color-outline-variant)] text-[var(--md-sys-color-on-surface)] placeholder:text-[var(--md-sys-color-on-surface-variant)] focus:outline-none focus:ring-2 focus:ring-[var(--md-sys-color-primary)] focus:border-transparent transition-all" :placeholder="t('contact.email')" />
        </div>
        <!-- Two optional qualifiers. The point is to stop writing proposals for projects that were never
             going to fit: a budget band and a timeline answer the two questions every reply would
             otherwise have to ask. Values are short codes, labels come from i18n. -->
        <div class="grid gap-6 sm:grid-cols-2">
          <div>
            <label for="budget" class="block text-sm font-medium text-[var(--md-sys-color-on-surface)] mb-2">{{ t('contact.budgetLabel') }}</label>
            <select id="budget" v-model="formData.budget" class="w-full px-5 py-3 rounded-2xl bg-[var(--md-sys-color-surface-container)] border border-[var(--md-sys-color-outline-variant)] text-[var(--md-sys-color-on-surface)] focus:outline-none focus:ring-2 focus:ring-[var(--md-sys-color-primary)] focus:border-transparent transition-all">
              <option value="">{{ t('contact.optional') }}</option>
              <option value="300-1200">{{ t('contact.budget1') }}</option>
              <option value="1200-3000">{{ t('contact.budget2') }}</option>
              <option value="3000+">{{ t('contact.budget3') }}</option>
              <option value="unsure">{{ t('contact.unsure') }}</option>
            </select>
          </div>
          <div>
            <label for="timeline" class="block text-sm font-medium text-[var(--md-sys-color-on-surface)] mb-2">{{ t('contact.timelineLabel') }}</label>
            <select id="timeline" v-model="formData.timeline" class="w-full px-5 py-3 rounded-2xl bg-[var(--md-sys-color-surface-container)] border border-[var(--md-sys-color-outline-variant)] text-[var(--md-sys-color-on-surface)] focus:outline-none focus:ring-2 focus:ring-[var(--md-sys-color-primary)] focus:border-transparent transition-all">
              <option value="">{{ t('contact.optional') }}</option>
              <option value="lt2">{{ t('contact.timeline1') }}</option>
              <option value="2-4">{{ t('contact.timeline2') }}</option>
              <option value="4plus">{{ t('contact.timeline3') }}</option>
              <option value="unsure">{{ t('contact.unsure') }}</option>
            </select>
          </div>
        </div>
        <div>
          <label for="message" class="block text-sm font-medium text-[var(--md-sys-color-on-surface)] mb-2">{{ t('contact.message') }}</label>
          <textarea id="message" v-model="formData.message" rows="5" maxlength="2000" required class="w-full px-5 py-3 rounded-2xl bg-[var(--md-sys-color-surface-container)] border border-[var(--md-sys-color-outline-variant)] text-[var(--md-sys-color-on-surface)] placeholder:text-[var(--md-sys-color-on-surface-variant)] focus:outline-none focus:ring-2 focus:ring-[var(--md-sys-color-primary)] focus:border-transparent transition-all resize-none" :placeholder="t('contact.message')" />
        </div>
        <p v-if="error" role="alert" class="text-sm text-[var(--md-sys-color-error)]">{{ error }}</p>
        <AButton type="submit" size="lg" class="w-full" :disabled="sending" :aria-busy="sending">{{ sending ? t('contact.sending') : t('contact.send') }}</AButton>
        <!-- What happens next, what this costs the visitor, and where the *other* audience goes. A form that
             asks for a name and email without saying any of this is asking for trust it has not earned. -->
        <div class="space-y-2 text-center text-sm text-[var(--md-sys-color-on-surface-variant)]">
          <p>{{ t('contact.responsePromise') }}</p>
          <p>{{ t('contact.revisions') }}</p>
          <p>{{ t('contact.privacy') }}</p>
          <p>
            {{ t('contact.hiringInstead') }}
            <NuxtLink :to="localePath(links.employers)" class="font-medium text-[var(--md-sys-color-primary)] underline underline-offset-2">{{ t('contact.hiringLink') }}</NuxtLink>
          </p>
        </div>
      </form>
    </div>
  </section>
</template>

<style scoped>
.contact-heading {
  margin-bottom: 2rem;
  text-align: center;
}

.contact-heading h2 {
  margin-top: 0.75rem;
  color: var(--md-sys-color-on-surface);
  font-family: Georgia, "Times New Roman", serif;
  font-size: clamp(2.2rem, 4.5vw, 3.8rem);
  font-weight: 700;
  letter-spacing: -0.06em;
  line-height: 1.05;
}

.contact-section form {
  padding: clamp(1.25rem, 4vw, 2rem);
  border: 1px solid var(--md-sys-color-outline-variant);
  border-radius: 1.25rem;
  background: var(--md-sys-color-surface);
  box-shadow: 0 1.5rem 4rem -3rem rgb(0 0 0 / 35%);
  box-shadow: 0 1.5rem 4rem -3rem color-mix(in srgb, var(--md-sys-color-on-surface) 35%, transparent);
}

.contact-section input,
.contact-section textarea,
.contact-section select {
  border-radius: 0.8rem;
}

.contact-section select {
  /* Native arrow on Windows renders inside the padding; a custom one keeps the control the same height
     as the text inputs beside it. */
  appearance: none;
  background-image: linear-gradient(45deg, transparent 50%, currentColor 50%),
                    linear-gradient(135deg, currentColor 50%, transparent 50%);
  background-position: calc(100% - 1.4rem) 1.45rem, calc(100% - 0.95rem) 1.45rem;
  background-size: 0.45rem 0.45rem, 0.45rem 0.45rem;
  background-repeat: no-repeat;
  padding-right: 2.75rem;
}

.contact-section input:focus,
.contact-section textarea:focus,
.contact-section select:focus {
  border-color: var(--md-sys-color-primary);
}
</style>
