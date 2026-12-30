import { requiredValue } from '../../../testing/dom';
import { readSvg } from './logo-svg';

function parse(markup: string): Element {
  return new DOMParser().parseFromString(markup, 'image/svg+xml')
    .documentElement;
}

describe('readSvg', () => {
  it('scales an SVG to the logo size and keeps its proportions', () => {
    const svg = requiredValue(
      readSvg(
        '<?xml version="1.0"?>\n<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 12" width="1em" height="1em"><path d="M0 0h24v12z"/></svg>\n'
      )
    );

    const root = parse(svg.markup);

    expect(svg.size).toEqual({ width: 192, height: 96 });
    expect(root.getAttribute('width')).toBe('192');
    expect(root.getAttribute('height')).toBe('96');
    expect(root.getAttribute('viewBox')).toBe('0 0 24 12');
  });

  it('derives a missing viewBox from the pixel size', () => {
    const svg = requiredValue(
      readSvg(
        '<svg xmlns="http://www.w3.org/2000/svg" width="400px" height="400"/>'
      )
    );

    expect(svg.size).toEqual({ width: 192, height: 192 });
    expect(parse(svg.markup).getAttribute('viewBox')).toBe('0 0 400 400');
  });

  it('accepts SVG copied from a page without namespace declarations', () => {
    const svg = requiredValue(
      readSvg('<svg viewBox="0 0 10 10"><use xlink:href="#mark"/></svg>')
    );

    expect(parse(svg.markup).namespaceURI).toBe('http://www.w3.org/2000/svg');
  });

  it.each([
    ['plain text', 'netflix'],
    ['another element', '<div>logo</div>'],
    ['unclosed markup', '<svg viewBox="0 0 10 10"><path'],
    ['unknown proportions', '<svg width="100%" height="100%"></svg>'],
    ['an empty viewBox', '<svg viewBox="0 0 0 0"></svg>'],
  ])('rejects %s', (_, code) => {
    expect(readSvg(code)).toBeNull();
  });
});
