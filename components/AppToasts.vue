<script setup lang="ts">
import { Toast, ToastClose, ToastDescription, ToastRegion, ToastTitle } from "@ui-sdk/vue/toast";
</script>

<template>
  <ToastRegion class="app-toasts fixed bottom-4 right-4 z-[100]">
    <Toast
      class="rounded-lg border border-default bg-default p-3 pe-8 text-sm shadow-sm data-[type=error]:border-error/40"
    >
      <ToastTitle class="block text-highlighted" />
      <ToastDescription class="mt-0.5 block text-xs text-muted" />
      <ToastClose
        aria-label="Закрыть уведомление"
        class="absolute top-2 right-2 rounded px-1 text-xs text-muted hover:text-highlighted cursor-pointer focus-visible:outline-2 focus-visible:outline-primary"
      >
        <span aria-hidden="true">✕</span>
      </ToastClose>
    </Toast>
  </ToastRegion>
</template>

<style scoped>
.app-toasts {
  width: min(22rem, calc(100vw - 2rem));
  height: var(--toast-front-height);
}
.app-toasts[data-expanded] {
  height: calc(var(--toast-stack-height) + (var(--toast-count) - 1) * 8px);
}
.app-toasts :deep([data-slot="toast"]) {
  --y: calc(var(--toast-index) * -8px);
  position: absolute;
  inset-inline: 0;
  bottom: 0;
  z-index: calc(100 - var(--toast-index));
  overflow: hidden;
  height: var(--toast-height);
  translate: var(--toast-swipe-x, 0px) calc(var(--y) + var(--toast-swipe-y, 0px));
  scale: calc(1 - var(--toast-index) * 0.04);
  transition-property: translate, scale, opacity, height;
  transition-duration: 250ms;
  user-select: none;
}
.app-toasts :deep([data-slot="toast"]:not([data-front], [data-expanded])) {
  height: var(--toast-front-height);
}
.app-toasts[data-expanded] :deep([data-slot="toast"]) {
  --y: calc(var(--toast-offset) * -1 - var(--toast-index) * 8px);
  scale: 1;
}
.app-toasts :deep([data-slot="toast"][data-starting-style]),
.app-toasts :deep([data-slot="toast"][data-ending-style]) {
  opacity: 0;
  translate: 0 100%;
}
</style>
