import { appPathToPreviewGlobKey } from "./glob-keys";

const TRAILING_SLASH_RE = /\/$/;
const LEADING_SLASH_RE = /^\//;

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
