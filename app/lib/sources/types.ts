export type SourcesConfig = {
  demoRoots?: string[];
  uiRoots?: string[];
  /** Registry or shared components (not primitives) scanned for customize prop inference */
  componentRoots?: string[];
  installRoots?: string[];
  display?: {
    ui?: string;
    components?: string;
  };
  specifiers?: Record<string, string>;
};

export type ResolvedSourcesConfig = {
  demoRoots: readonly string[];
  uiRoots: readonly string[];
  componentRoots: readonly string[];
  installRoots: readonly string[];
  display: {
    readonly ui: string;
    readonly components: string;
  };
  specifiers: Readonly<Record<string, string>>;
  readableRoots: readonly string[];
};
