import { describe, expect, it } from 'vitest';
import { splitEmphasis } from '@/lib/text/emphasis';

describe('splitEmphasis', () => {
  it('*kelime* vurgulanır', () => {
    expect(splitEmphasis('Sevgiyle muayene, *özenle* tedavi.')).toEqual([
      { text: 'Sevgiyle muayene, ', em: false },
      { text: 'özenle', em: true },
      { text: ' tedavi.', em: false },
    ]);
  });
  it('yıldızsız metin tek parça', () => {
    expect(splitEmphasis('Yıldızsız')).toEqual([{ text: 'Yıldızsız', em: false }]);
  });
});
