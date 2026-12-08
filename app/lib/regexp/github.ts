import { createRegExp, exactly } from "magic-regexp";

export const GITHUB_REPO_API_PREFIX_RE = createRegExp(
  exactly("https://api.github.com/repos/"),
);
