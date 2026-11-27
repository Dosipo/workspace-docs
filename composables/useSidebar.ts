export function useSidebar() {
  const isOpen = useCookie<boolean>('kb_sidebar_open', {
    default: () => true,
    watch: true
  })

  function toggle() {
    isOpen.value = !isOpen.value
  }

  function open() {
    isOpen.value = true
  }

  function close() {
    isOpen.value = false
  }

  return {
    isOpen,
    toggle,
    open,
    close
  }
}
