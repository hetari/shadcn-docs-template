// Current version of Nuxt Content has limitation to render grouped content, thus required manual mapping
// https://github.com/nuxt/content/issues/3119
import type { NavigationItem } from "~/lib/navigation";

export async function useNavigation() {
  const { data } = await useAsyncData(
    "navigation",
    () => $fetch<NavigationItem[]>("/api/navigation"),
    {
      default: () => [],
    },
  );

  return {
    data,
  };
}
