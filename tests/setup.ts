import { cleanup } from "@testing-library/vue";
import { config } from "@vue/test-utils";
import { computed, defineComponent, h, onMounted, ref, watch } from "vue";
import { afterEach, vi } from "vitest";

declare global {
  var __UI_SDK_STRICT__: boolean | undefined;
}
globalThis.__UI_SDK_STRICT__ = true;

HTMLElement.prototype.showPopover = function () {};
HTMLElement.prototype.hidePopover = function () {};
Element.prototype.getAnimations = () => [];
Element.prototype.scrollIntoView = function () {};
Element.prototype.checkVisibility = () => true;
Element.prototype.getClientRects = () => [] as unknown as DOMRectList;
document.elementFromPoint = () => null;
document.elementsFromPoint = () => [];
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};
document.head.append(
  Object.assign(document.createElement("style"), {
    textContent: "[popover] { display: block !important }",
  }),
);

// Nuxt auto-imports used by the components under test.
Object.assign(globalThis, {
  computed,
  onMounted,
  ref,
  watch,
  useToast: () => ({ add: vi.fn() }),
  $fetch: vi.fn(async () => "# Шаблон"),
});

config.global.stubs = {
  UIcon: true,
  UButton: true,
  NuxtLink: defineComponent({
    props: { to: { type: String, default: "" } },
    setup: (props, { slots }) => () => h("a", { href: props.to }, slots.default?.()),
  }),
  UModal: defineComponent({
    props: { open: Boolean, title: String },
    setup: (props, { slots }) => () =>
      props.open ? h("div", { role: "dialog", "aria-label": props.title }, slots.content?.()) : null,
  }),
};

afterEach(cleanup);
