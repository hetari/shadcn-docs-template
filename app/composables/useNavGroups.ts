import { buildNavGroups } from "~/lib/navigation";

/** The menu groups. Desktop, mobile, search, and section lists all use this. */
export async function useNavGroups() {
  const { data } = await useNavigation();
  return computed(() => buildNavGroups(data.value?.[0]));
}
