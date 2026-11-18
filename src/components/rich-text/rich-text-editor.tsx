'use client';

import { EditorContent, useEditor, useEditorState } from '@tiptap/react';
import { Placeholder } from '@tiptap/extensions';
import StarterKit from '@tiptap/starter-kit';
import {
  Bold,
  Heading2,
  Heading3,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListOrdered,
  Quote,
  Redo2,
  Underline,
  Undo2,
  Unlink,
  Video as VideoIcon,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Toggle } from '@/components/ui/toggle';
import { cn } from '@/lib/utils';

import { countImages, parseVideoUrl, PostImage, Video } from './media';

/** Picked picture → what the editor shows now and the name it keeps in data-image. */
export type AddImage = (file: File) => { src: string; name: string };

/**
 * Simple rich text (Tiptap): headings, bold/italic/underline, lists, quotes, links and, when
 * `onAddImage` is given, pictures and YouTube/Vimeo videos. Gives HTML; the backend cleans it with
 * an allowlist, so only these tags ever get stored or shown.
 */
export function RichTextEditor({
  id,
  value,
  onChange,
  placeholder,
  invalid,
  className,
  onAddImage,
  maxImages = 20,
}: {
  id?: string;
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  invalid?: boolean;
  className?: string;
  /** Pictures and videos are allowed (the post's own uploads). */
  onAddImage?: AddImage;
  maxImages?: number;
}) {
  const editor = useEditor({
    // the page is server-rendered; the editor appears once it hydrates
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        code: false,
        codeBlock: false,
        link: {
          openOnClick: false,
          autolink: true,
          protocols: ['http', 'https', 'mailto', 'tel'],
          HTMLAttributes: { rel: 'noopener noreferrer nofollow', target: '_blank' },
        },
      }),
      Placeholder.configure({ placeholder: placeholder ?? '' }),
      ...(onAddImage ? [PostImage, Video] : []),
    ],
    content: value,
    editorProps: {
      attributes: {
        ...(id ? { id } : {}),
        class: 'rich-text min-h-48 px-3 py-2.5 focus:outline-none',
        'aria-multiline': 'true',
        role: 'textbox',
      },
    },
    onUpdate: ({ editor }) => onChange(editor.isEmpty ? '' : editor.getHTML()),
  });

  return (
    <div
      className={cn(
        'overflow-clip rounded-lg border bg-transparent shadow-xs transition-[color,box-shadow] focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50 dark:bg-input/30',
        invalid && 'border-destructive ring-destructive/20',
        className,
      )}
    >
      {editor ? (
        <Toolbar
          editor={editor}
          media={
            onAddImage ? { add: onAddImage, full: countImages(value) >= maxImages, max: maxImages } : null
          }
        />
      ) : (
        <div className="h-10 border-b bg-muted" />
      )}
      <EditorContent editor={editor} />
    </div>
  );
}

type Editor = NonNullable<ReturnType<typeof useEditor>>;

function Toolbar({
  editor,
  media,
}: {
  editor: Editor;
  media: { add: AddImage; full: boolean; max: number } | null;
}) {
  const t = useTranslations('richText');
  const state = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      bold: e.isActive('bold'),
      italic: e.isActive('italic'),
      underline: e.isActive('underline'),
      h2: e.isActive('heading', { level: 2 }),
      h3: e.isActive('heading', { level: 3 }),
      bullet: e.isActive('bulletList'),
      ordered: e.isActive('orderedList'),
      quote: e.isActive('blockquote'),
      link: e.isActive('link'),
      canUndo: e.can().undo(),
      canRedo: e.can().redo(),
    }),
  });
  const chain = () => editor.chain().focus();
  const toggle = (label: string, pressed: boolean, run: () => void, Icon: typeof Bold) => (
    <Toggle size="sm" aria-label={label} title={label} pressed={pressed} onPressedChange={run}>
      <Icon />
    </Toggle>
  );

  return (
    <div
      className="sticky top-0 z-10 flex flex-wrap items-center gap-0.5 border-b bg-muted p-1"
      role="toolbar"
    >
      {toggle(t('h2'), state.h2, () => chain().toggleHeading({ level: 2 }).run(), Heading2)}
      {toggle(t('h3'), state.h3, () => chain().toggleHeading({ level: 3 }).run(), Heading3)}
      <span className="mx-1 h-5 w-px bg-border" aria-hidden />
      {toggle(t('bold'), state.bold, () => chain().toggleBold().run(), Bold)}
      {toggle(t('italic'), state.italic, () => chain().toggleItalic().run(), Italic)}
      {toggle(t('underline'), state.underline, () => chain().toggleUnderline().run(), Underline)}
      <span className="mx-1 h-5 w-px bg-border" aria-hidden />
      {toggle(t('bullets'), state.bullet, () => chain().toggleBulletList().run(), List)}
      {toggle(t('numbers'), state.ordered, () => chain().toggleOrderedList().run(), ListOrdered)}
      {toggle(t('quote'), state.quote, () => chain().toggleBlockquote().run(), Quote)}
      <LinkButton editor={editor} active={state.link} />
      {media ? (
        <>
          <span className="mx-1 h-5 w-px bg-border" aria-hidden />
          <ImageButton editor={editor} {...media} />
          <VideoButton editor={editor} />
        </>
      ) : null}
      <span className="ml-auto flex">
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={t('undo')}
          disabled={!state.canUndo}
          onClick={() => chain().undo().run()}
        >
          <Undo2 />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={t('redo')}
          disabled={!state.canRedo}
          onClick={() => chain().redo().run()}
        >
          <Redo2 />
        </Button>
      </span>
    </div>
  );
}

/** Add, change or remove the link on the selected text. */
function LinkButton({ editor, active }: { editor: Editor; active: boolean }) {
  const t = useTranslations('richText');
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState('');

  const apply = () => {
    const raw = url.trim();
    const chain = editor.chain().focus().extendMarkRange('link');
    if (!raw) chain.unsetLink().run();
    else {
      const href = /^(https?:|mailto:|tel:)/i.test(raw) ? raw : `https://${raw}`;
      chain.setLink({ href }).run();
    }
    setOpen(false);
  };

  return (
    <Popover
      open={open}
      onOpenChange={(o) => {
        if (o) setUrl((editor.getAttributes('link').href as string | undefined) ?? '');
        setOpen(o);
      }}
    >
      <PopoverTrigger asChild>
        <Toggle size="sm" aria-label={t('link')} title={t('link')} pressed={active}>
          <Link2 />
        </Toggle>
      </PopoverTrigger>
      <PopoverContent className="w-80 space-y-2" align="start">
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            apply();
          }}
        >
          <Input
            autoFocus
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://…"
            aria-label={t('linkUrl')}
          />
          <Button type="submit" size="sm">
            {t('linkApply')}
          </Button>
        </form>
        {active ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              editor.chain().focus().extendMarkRange('link').unsetLink().run();
              setOpen(false);
            }}
          >
            <Unlink data-icon="inline-start" /> {t('unlink')}
          </Button>
        ) : null}
      </PopoverContent>
    </Popover>
  );
}

/** Pick a picture; it goes in as its own block where the cursor is. */
function ImageButton({
  editor,
  add,
  full,
  max,
}: {
  editor: Editor;
  add: AddImage;
  full: boolean;
  max: number;
}) {
  const t = useTranslations('richText');
  const input = useRef<HTMLInputElement>(null);
  const label = full ? t('imageLimit', { max }) : t('image');
  return (
    <>
      <input
        ref={input}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = '';
          if (!file) return;
          const { src, name } = add(file);
          editor
            .chain()
            .focus()
            .insertContent({ type: 'image', attrs: { src, image: name, alt: '' } })
            .run();
        }}
      />
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        aria-label={label}
        title={label}
        disabled={full}
        onClick={() => input.current?.click()}
      >
        <ImagePlus />
      </Button>
    </>
  );
}

/** Paste a YouTube or Vimeo link to embed the video. */
function VideoButton({ editor }: { editor: Editor }) {
  const t = useTranslations('richText');
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState('');
  const [bad, setBad] = useState(false);

  const apply = () => {
    const ref = parseVideoUrl(url);
    if (!ref) return setBad(true);
    editor.chain().focus().insertContent({ type: 'video', attrs: ref }).run();
    setOpen(false);
  };

  return (
    <Popover
      open={open}
      onOpenChange={(o) => {
        setUrl('');
        setBad(false);
        setOpen(o);
      }}
    >
      <PopoverTrigger asChild>
        <Button type="button" variant="ghost" size="icon-sm" aria-label={t('video')} title={t('video')}>
          <VideoIcon />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80 space-y-2" align="start">
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            apply();
          }}
        >
          <Input
            autoFocus
            value={url}
            onChange={(e) => {
              setUrl(e.target.value);
              setBad(false);
            }}
            placeholder="https://youtu.be/…"
            aria-label={t('videoUrl')}
            aria-invalid={bad}
          />
          <Button type="submit" size="sm">
            {t('videoAdd')}
          </Button>
        </form>
        <p className={cn('text-caption', bad ? 'text-destructive' : 'text-muted-foreground')}>
          {bad ? t('videoInvalid') : t('videoHint')}
        </p>
      </PopoverContent>
    </Popover>
  );
}
