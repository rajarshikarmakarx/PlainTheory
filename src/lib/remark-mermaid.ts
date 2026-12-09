export function remarkMermaid() {
  return (tree: unknown) => {
    const walk = (node: unknown) => {
      if (!node || typeof node !== "object") return;
      const typed = node as {
        children?: Array<{
          type?: string;
          lang?: string;
          value?: string;
          [key: string]: unknown;
        }>;
      };

      if (!Array.isArray(typed.children)) return;

      typed.children = typed.children.map((child) => {
        if (child?.type === "code" && child.lang === "mermaid") {
          return {
            type: "mdxJsxFlowElement",
            name: "MermaidDiagram",
            attributes: [
              {
                type: "mdxJsxAttribute",
                name: "chart",
                value: String(child.value || ""),
              },
            ],
            children: [],
          };
        }
        walk(child);
        return child;
      });
    };

    walk(tree);
  };
}
