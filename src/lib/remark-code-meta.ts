export function remarkCodeMeta() {
  return (tree: unknown) => {
    const walk = (node: unknown) => {
      if (!node || typeof node !== "object") return;
      const typed = node as {
        type?: string;
        meta?: string;
        data?: { hProperties?: Record<string, string> };
        children?: unknown[];
      };

      if (typed.type === "code" && typed.meta) {
        typed.data ||= {};
        typed.data.hProperties ||= {};
        typed.data.hProperties["data-meta"] = typed.meta;

        const titleMatch = typed.meta.match(/title="([^"]+)"/);
        if (titleMatch?.[1]) {
          typed.data.hProperties["data-title"] = titleMatch[1];
        }
      }

      if (Array.isArray(typed.children)) {
        for (const child of typed.children) {
          walk(child);
        }
      }
    };

    walk(tree);
  };
}
