import { DOCUMENT, Injectable, inject } from '@angular/core';
import { type ImageSize, LOGO_MAX_EDGE, fitWithin } from './logo';
import type { SvgImage } from './logo-svg';

/**
 * Turns a picked image into a small logo file in the browser: decodes it,
 * scales it to LOGO_MAX_EDGE and encodes WebP, or PNG where the browser
 * cannot encode WebP. Re-encoding also drops embedded metadata.
 *
 * Runs only from user actions, never during server rendering. Tests replace
 * it, because jsdom has neither canvas nor createImageBitmap.
 */
@Injectable({ providedIn: 'root' })
export class LogoImageCodec {
  private readonly document = inject(DOCUMENT);

  async normalise(source: Blob): Promise<Blob> {
    const bitmap = await createImageBitmap(source).catch(() => {
      throw new Error('logos.errors.decode');
    });

    try {
      return await this.encode(
        bitmap,
        fitWithin(bitmap.width, bitmap.height, LOGO_MAX_EDGE)
      );
    } finally {
      bitmap.close();
    }
  }

  /**
   * Draws SVG code into a raster image. It is loaded through an <img>, where
   * browsers run no scripts and fetch no external resources, so the stored
   * logo never contains the user's SVG code.
   */
  async rasterise(svg: SvgImage): Promise<Blob> {
    const url = URL.createObjectURL(
      new Blob([svg.markup], { type: 'image/svg+xml' })
    );

    try {
      const image = this.document.createElement('img');

      await new Promise<void>((resolve, reject) => {
        image.onload = () => resolve();
        image.onerror = () => reject(new Error('logos.errors.svg'));
        image.src = url;
      });

      return await this.encode(image, svg.size);
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  private async encode(
    source: CanvasImageSource,
    size: ImageSize
  ): Promise<Blob> {
    const canvas = this.document.createElement('canvas');
    canvas.width = size.width;
    canvas.height = size.height;
    const context = canvas.getContext('2d');

    if (!context) {
      throw new Error('logos.errors.decode');
    }

    context.imageSmoothingQuality = 'high';
    context.drawImage(source, 0, 0, size.width, size.height);

    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob(resolve, 'image/webp', 0.9);
    });

    if (!blob) {
      throw new Error('logos.errors.decode');
    }

    return blob;
  }
}
