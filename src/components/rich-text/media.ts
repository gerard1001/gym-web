import Image from '@tiptap/extension-image';
import { Node } from '@tiptap/react';

export type VideoProvider = 'youtube' | 'vimeo';
export interface VideoRef {
  provider: VideoProvider;
  id: string;
}

/** A YouTube or Vimeo link (watch, share, shorts or embed) → the provider and video id. */
export function parseVideoUrl(raw: string): VideoRef | null {
  const s = raw.trim();
  const yt =
    /(?:youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^#]*&)?v=|embed\/|shorts\/|live\/|v\/)|youtu\.be\/)([A-Za-z0-9_-]{11})(?![A-Za-z0-9_-])/i.exec(
      s,
    );
  if (yt) return { provider: 'youtube', id: yt[1] };
  const vimeo = /vimeo\.com\/(?:[^?#]*\/)?(\d{1,12})(?=[/?#]|$)/i.exec(s);
  return vimeo ? { provider: 'vimeo', id: vimeo[1] } : null;
}

const fromDataVideo = (v: string | null): VideoRef | null => {
  const m = /^(youtube|vimeo):([A-Za-z0-9_-]+)$/.exec(v ?? '');
  return m ? { provider: m[1] as VideoProvider, id: m[2] } : null;
};
const fromIframe = (el: HTMLElement): VideoRef | null => {
  const src = (el.tagName === 'IFRAME' ? el : el.querySelector('iframe'))?.getAttribute('src');
  return src ? parseVideoUrl(src) : null;
};

/**
 * A YouTube or Vimeo video, stored in the backend's shape (it keeps only the provider and id and
 * rebuilds the embed on read). In the editor the player can't be clicked (so a click selects it).
 */
export const Video = Node.create({
  name: 'video',
  group: 'block',
  atom: true,
  draggable: true,
  selectable: true,

  addAttributes() {
    return { provider: { default: 'youtube' }, id: { default: null } };
  },

  parseHTML() {
    const attrs = (ref: VideoRef | null) => ref ?? false;
    return [
      {
        tag: 'div[data-video]',
        priority: 60,
        getAttrs: (el) => attrs(fromDataVideo(el.getAttribute('data-video'))),
      },
      {
        tag: 'figure[data-video]',
        priority: 60,
        getAttrs: (el) => attrs(fromDataVideo(el.getAttribute('data-video'))),
      },
      { tag: 'div[data-youtube-video]', priority: 55, getAttrs: (el) => attrs(fromIframe(el)) },
      { tag: 'div[data-vimeo-video]', priority: 55, getAttrs: (el) => attrs(fromIframe(el)) },
      { tag: 'iframe', getAttrs: (el) => attrs(fromIframe(el)) },
    ];
  },

  renderHTML({ node }) {
    const { provider, id } = node.attrs as VideoRef;
    const youtube = provider === 'youtube';
    return [
      'div',
      { [youtube ? 'data-youtube-video' : 'data-vimeo-video']: '', 'data-video': `${provider}:${id}` },
      [
        'iframe',
        {
          src: youtube
            ? `https://www.youtube-nocookie.com/embed/${id}`
            : `https://player.vimeo.com/video/${id}`,
          title: youtube ? 'YouTube video' : 'Vimeo video',
          loading: 'lazy',
          referrerpolicy: 'strict-origin-when-cross-origin',
          allow: 'accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen',
          allowfullscreen: 'true',
        },
      ],
    ];
  },
});

/**
 * Pictures uploaded to the post: block-level, known by `data-image` (the backend keeps only that
 * and alt, and gives a fresh src on every read). Pictures from elsewhere (pasted) are dropped.
 */
export const PostImage = Image.extend({
  parseHTML() {
    return [{ tag: 'img[data-image]' }];
  },
  addAttributes() {
    return {
      ...this.parent?.(),
      image: {
        default: null,
        parseHTML: (el: HTMLElement) => el.getAttribute('data-image'),
        renderHTML: (a: { image?: string | null }) => (a.image ? { 'data-image': a.image } : {}),
      },
    };
  },
}).configure({ inline: false, allowBase64: false });

/** How many uploaded pictures the HTML holds. */
export const countImages = (html: string) => html.match(/<img\b[^>]*\bdata-image=/g)?.length ?? 0;
