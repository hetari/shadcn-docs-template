export type Links = {
  github: string;
  x: string;
  githubAPI: string;
};

export type SiteConfig = {
  name: string;
  url: `https://github.com/${string}`;
  links: Links;
};

const repoUrl = "https://github.com/hetari/shadcn-docs-template" satisfies SiteConfig["url"];

export const siteConfig: SiteConfig = {
  name: "shadcn-docs-template",
  url: repoUrl,
  links: {
    github: repoUrl,
    x: "https://x.com/hetaridev",
    githubAPI: "https://api.github.com/repos/hetari/shadcn-docs-template",
  },
};
