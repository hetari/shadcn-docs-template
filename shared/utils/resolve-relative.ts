/** Resolve a relative POSIX path from a module file and a `.` / `..` specifier. */
export function resolveRelativeImportPath(fromFile: string, specifier: string): string {
  const parts = fromFile.split("/").slice(0, -1);
  for (const part of specifier.split("/")) {
    if (part === "..")
      parts.pop();
    else if (part !== ".")
      parts.push(part);
  }
  return parts.join("/");
}
