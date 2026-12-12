import { createRegExp, exactly, global, maybe } from "magic-regexp";

export const COMPONENT_IMPORT_REWRITE_RE = createRegExp(
  exactly("@/components/", maybe(exactly("ui/").grouped())),
  [global],
);
