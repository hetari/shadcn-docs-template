import { LEADING_SLASH_RE, TRAILING_SLASH_RE } from "~~/shared/regexp/path";

import { appPathToPreviewGlobKey } from "./glob-keys";

export function resolveSpecifierModulePath(
  specifier: string,
  specifiers: Readonly<Record<string, string>>,
): string | null {
  if (specifier.startsWith("."))
    return null;

  for (const prefix of Object.keys(specifiers)) {
    if (!specifier.startsWith(prefix))
      continue;
    const mapped = specifiers[prefix];
    if (!mapped)
      continue;
    const dir = mapped.replace(TRAILING_SLASH_RE, "");
    const rest = specifier.slice(prefix.length).replace(LEADING_SLASH_RE, "");
    const appPath = rest ? `${dir}/${rest}` : dir;
    return appPathToPreviewGlobKey(appPath);
  }

  return null;
}
