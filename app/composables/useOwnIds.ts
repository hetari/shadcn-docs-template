import type { Ref } from "vue";

const ID_REFERENCES = ["for", "aria-labelledby", "aria-describedby", "aria-controls"] as const;

/**
 * Give elements inside `root` unique ids when the same id exists elsewhere on the page,
 * so two previews of one demo do not share labels or aria links.
 */
export function useOwnIds(root: Ref<HTMLElement | null | undefined>) {
  const ownId = useId();
  let observer: MutationObserver | undefined;

  function own(element: HTMLElement) {
    for (const node of element.querySelectorAll<HTMLElement>("[id]")) {
      const id = node.id;
      const twins = element.ownerDocument.querySelectorAll(`[id="${CSS.escape(id)}"]`);
      if (![...twins].some(twin => !element.contains(twin)))
        continue;

      const next = id + ownId;
      node.id = next;
      for (const attribute of ID_REFERENCES) {
        for (const ref of element.querySelectorAll(`[${attribute}~="${CSS.escape(id)}"]`)) {
          const tokens = (ref.getAttribute(attribute) ?? "").split(" ");
          ref.setAttribute(
            attribute,
            tokens.map(token => (token === id ? next : token)).join(" "),
          );
        }
      }
    }
  }

  onMounted(() => {
    const element = root.value;
    if (!element)
      return;
    own(element);
    observer = new MutationObserver(() => own(element));
    observer.observe(element, { childList: true, subtree: true });
  });

  onBeforeUnmount(() => observer?.disconnect());
}
