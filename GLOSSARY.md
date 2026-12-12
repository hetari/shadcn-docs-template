# Docs template

The published docs app, and the words for how an adopter points it at shared components and previewable demos.

## Language

**Template**:
This docs app as published in this repo.
_Avoid_: Upstream, starter

**Adopter**:
A project that vendors the template and keeps its own site config, package manager, and content.
_Avoid_: Consumer, downstream, fork

**Demo**:
The previewable component a content page names, such as `ButtonDemo` or `border-beam/basic`.
_Avoid_: Example, registry item

**Content name**:
The name a content page gives a demo or a component, such as `ButtonDemo` or `border-beam/basic`.
_Avoid_: Slug, example id

**Source path**:
A path relative to the docs app for a file the source API may read.
_Avoid_: Glob key, import specifier

**UI package**:
The primitive components the template ships in-app, which an adopter may move to a workspace package.
_Avoid_: Registry, design system

**Demo package**:
The workspace package that holds demos when they do not live inside the template app.
_Avoid_: Registry, examples package

**Demo root**:
A directory, relative to the docs app, that contains demos.
_Avoid_: Examples path, glob root

**UI root**:
A directory, relative to the docs app, that contains primitive components.
_Avoid_: Components path, package root

**Install root**:
A directory, relative to the docs app, whose files for one component folder are the manual-install steps.
_Avoid_: UI root, registry root

**Controls**:
The fields in the customize panel, one for each typed prop that a demo declares.
_Avoid_: Knobs, customize groups

**Pinned group**:
The first menu group, which lists chosen pages ahead of the content folders.
_Avoid_: Sections list, quick links
