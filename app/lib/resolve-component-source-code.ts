import { fixImport } from "~/lib/fix-import";

type RawModuleLoaders = Record<string, () => Promise<unknown>>;

function loaderForName(
  name: string,
  language: string,
  rawUi: RawModuleLoaders,
  rawDemos: RawModuleLoaders,
) {
  const nameL = name.toLowerCase();

  return (
    rawUi[`../ui/${name}.${language}`]
    || rawUi[`../ui/${nameL}/${name}.${language}`]
    || rawDemos[`../demo/${name}.${language}`]
    || rawDemos[`../demo/${name}Demo.${language}`]
  );
}

function apiPathsForName(name: string, language: string) {
  const nameL = name.toLowerCase();
  return [
    `ui/${name}.${language}`,
    `ui/${nameL}/${name}.${language}`,
    `demo/${name}.${language}`,
    `demo/${name}Demo.${language}`,
  ];
}

export async function resolveComponentSourceCode(
  name: string,
  language: string,
  rawUi: RawModuleLoaders,
  rawDemos: RawModuleLoaders,
): Promise<string> {
  const loader = loaderForName(name, language, rawUi, rawDemos);
  if (loader) {
    const rawCode = await loader();
    return fixImport(rawCode as string);
  }

  for (const path of apiPathsForName(name, language)) {
    try {
      const rawCode = await $fetch<string>("/api/component-source", { query: { path } });
      return fixImport(rawCode);
    }
    catch {
      // try next path
    }
  }

  return "";
}
