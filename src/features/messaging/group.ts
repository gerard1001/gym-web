import type { Language, MessageTemplate } from '@/shared';

export interface CustomTemplateGroup {
  name: string;
  /** The text in `language` when there is one, else the first. */
  main: MessageTemplate;
  byLanguage: Partial<Record<Language, MessageTemplate>>;
}

/**
 * The gym's own templates by name: the list has one entry per name and language (a translation
 * is the same name in another language), sending picks the member's language by itself.
 */
export function groupCustomTemplates(custom: MessageTemplate[], language?: Language): CustomTemplateGroup[] {
  const groups = new Map<string, CustomTemplateGroup>();
  for (const tpl of custom) {
    const g = groups.get(tpl.name);
    if (!g) groups.set(tpl.name, { name: tpl.name, main: tpl, byLanguage: { [tpl.language]: tpl } });
    else {
      g.byLanguage[tpl.language] = tpl;
      if (tpl.language === language) g.main = tpl;
    }
  }
  return [...groups.values()];
}
