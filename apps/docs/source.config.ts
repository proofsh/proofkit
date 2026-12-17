import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createShikiHighlighter } from "fumadocs-core/highlight/shiki";
import { remarkMdxMermaid, remarkNpm } from "fumadocs-core/mdx-plugins";
import {
  rehypeCodeDefaultOptions,
  rehypeCodeFromHighlighter,
  transformerTab,
} from "fumadocs-core/mdx-plugins/rehype-code.core";
import { defineConfig } from "fumadocs-mdx/config";
import { transformerTwoslash } from "fumadocs-twoslash";
import { createFileSystemTypesCache } from "fumadocs-twoslash/cache-fs";
import type { LanguageRegistration } from "shiki";
import { createHighlighter } from "shiki";

import FileMakerLang from "./src/lib/FileMaker-tmLanguage.json";

// Collections are defined in src/lib/source.ts (fumadocs-mdx macro API).

// Shiki (not the default Highlights engine) so the custom FileMaker TextMate grammar works.
const highlighter = createShikiHighlighter(
  () => createHighlighter({ themes: [], langs: [FileMakerLang as LanguageRegistration] }),
  {
    themes: {
      light: "github-light",
      dark: "github-dark",
    },
    defaultColor: false,
  },
);

function createTwoslashTransformer() {
  const __dirname = path.dirname(fileURLToPath(import.meta.url));
  const tryPaths = [
    path.resolve(process.cwd(), "apps/docs/content/docs/fmdapi/CustomersLayout.ts"),
    path.resolve(process.cwd(), "content/docs/fmdapi/CustomersLayout.ts"),
    path.resolve(__dirname, "content/docs/fmdapi/CustomersLayout.ts"),
  ];

  let customersLayoutSource = "";
  for (const candidate of tryPaths) {
    if (!fs.existsSync(candidate)) {
      continue;
    }
    try {
      customersLayoutSource = fs.readFileSync(candidate, "utf8");
      break; // only break after a successful read
    } catch {
      // try next candidate
    }
  }

  // Only inject when we successfully read the file; otherwise let it error visibly
  const extraFiles: Record<string, string> | undefined = customersLayoutSource
    ? {
        "CustomersLayout.ts": customersLayoutSource,
        "./CustomersLayout.ts": customersLayoutSource,
        "./CustomersLayout": customersLayoutSource,
      }
    : undefined;

  return transformerTwoslash({
    typesCache: createFileSystemTypesCache(),
    twoslashOptions: {
      extraFiles,
    },
  });
}

const rehypeCodeOptions = rehypeCodeDefaultOptions();

export default defineConfig({
  mdxOptions: {
    remarkPlugins: [remarkMdxMermaid, [remarkNpm, { persist: { id: "package-manager" } }]],
    // replace the default Highlights-based plugin with our Shiki highlighter
    rehypeCodeOptions: false,
    rehypePlugins: (v) => [
      [
        rehypeCodeFromHighlighter,
        ({ transformers }: { transformers: Parameters<typeof highlighter.override>[0]["transformers"] }) =>
          highlighter.override({ transformers }),
        {
          ...rehypeCodeOptions,
          transformers: [...(rehypeCodeOptions.transformers ?? []), transformerTab(), createTwoslashTransformer()],
        },
      ],
      ...v,
    ],
  },
});
