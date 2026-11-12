import { createCn } from 'cn/config';

/**
 * Merge class names, resolving Tailwind conflicts (`px-2` + `px-4` → `px-4`).
 * Our custom type scale is registered so `text-h1` is understood as a font size
 * and is not dropped when combined with a colour like `text-foreground`.
 */
export const cn = createCn({
  extend: {
    classGroups: {
      'font-size': [{ text: ['hero', 'display', 'h1', 'h2', 'h3', 'title', 'body', 'caption', 'overline'] }],
    },
  },
});
