import { describe, expect, it } from 'vitest';

import { countImages, parseVideoUrl } from './media';

describe('parseVideoUrl', () => {
  it.each([
    ['https://www.youtube.com/watch?v=dQw4w9WgXcQ', 'youtube', 'dQw4w9WgXcQ'],
    ['https://youtube.com/watch?feature=share&v=dQw4w9WgXcQ&t=10', 'youtube', 'dQw4w9WgXcQ'],
    ['https://youtu.be/dQw4w9WgXcQ?si=abc', 'youtube', 'dQw4w9WgXcQ'],
    ['https://www.youtube.com/shorts/dQw4w9WgXcQ', 'youtube', 'dQw4w9WgXcQ'],
    ['https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ', 'youtube', 'dQw4w9WgXcQ'],
    ['https://vimeo.com/76979871', 'vimeo', '76979871'],
    ['https://vimeo.com/channels/staffpicks/76979871', 'vimeo', '76979871'],
    ['https://player.vimeo.com/video/76979871?h=x', 'vimeo', '76979871'],
  ])('%s', (url, provider, id) => {
    expect(parseVideoUrl(url)).toEqual({ provider, id });
  });

  it('rejects other links', () => {
    expect(parseVideoUrl('https://example.com/watch?v=dQw4w9WgXcQ')).toEqual(null);
    expect(parseVideoUrl('https://youtu.be/short')).toEqual(null);
  });
});

it('counts uploaded pictures', () => {
  expect(countImages('<p>x</p><img src="a" data-image="1"><img data-image="2" alt="">')).toBe(2);
});
