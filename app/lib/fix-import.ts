import { FIX_IMPORT_RE } from "~/lib/regexp/fix-import";

function replacement(...args: any[]) {
  const [match, type, component] = args;

  if (type.endsWith("components")) {
    return `@/components/${component}`;
  }
  else if (type.endsWith("ui")) {
    return `@/components/ui/${component}`;
  }
  else if (type.endsWith("composables")) {
    return `@/composables/${component}`;
  }
  else if (type.endsWith("lib")) {
    return `@/lib/${component}`;
  }

  return match;
}

export function fixImport(content: string): string {
  return content.replace(FIX_IMPORT_RE, replacement);
}
