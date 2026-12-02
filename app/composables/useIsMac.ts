function detectMac(): boolean {
  // for nuxt only
  if (!import.meta.client)
    return false;
  // for nuxt only

  const nav = navigator as Navigator & { userAgentData?: { platform?: string } };
  const platform = nav.userAgentData?.platform ?? nav.platform ?? nav.userAgent;
  return String(platform).toUpperCase().includes("MAC");
}

/**
 * Shared Mac detection for keyboard hints (⌘ vs Ctrl).
 * SSR-safe: starts false until client mount updates the value.
 */
export const useIsMac = createSharedComposable(() => {
  const isMac = useState("app:is-mac", () => false);

  onMounted(() => {
    isMac.value = detectMac();
  });

  return isMac;
});
