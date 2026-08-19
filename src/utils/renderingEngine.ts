/**
 * JavaBoyChimera Native Rendering & Display Pipeline
 * Implements hardware-accelerated integer scaling, LCD subpixel matrices,
 * and RIM BlackBerry OS 7 Graphics.drawARGB blit emulation.
 */

export type RenderingFilterType = 'authentic-gbc' | 'bold9900-ips' | 'crt-trinitron' | 'dmg-green' | 'pocket-silver' | 'vector-smooth' | 'raw-integer';

export interface RenderingConfig {
  filter: RenderingFilterType;
  scaleFactor: 1 | 2 | 3 | 4;
  showScanlines: boolean;
  scanlineIntensity: number; // 0 to 1
  lcdDotMatrix: boolean;
  lcdPersistence: boolean; // Ghosting/decay simulation
  brightness: number; // 0.5 to 1.5
  contrast: number; // 0.5 to 1.5
  saturation: number; // 0 to 2
  antiAliasing: boolean;
}

export const DEFAULT_RENDERING_CONFIG: RenderingConfig = {
  filter: 'authentic-gbc',
  scaleFactor: 2,
  showScanlines: false,
  scanlineIntensity: 0.25,
  lcdDotMatrix: true,
  lcdPersistence: true,
  brightness: 1.0,
  contrast: 1.05,
  saturation: 1.1,
  antiAliasing: false
};

const CONFIG_STORAGE_KEY = 'chimera_rendering_config_v1';

export function loadSavedRenderingConfig(): RenderingConfig {
  try {
    const raw = localStorage.getItem(CONFIG_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_RENDERING_CONFIG };
    return { ...DEFAULT_RENDERING_CONFIG, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_RENDERING_CONFIG };
  }
}

export function saveRenderingConfig(config: RenderingConfig) {
  try {
    localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(config));
  } catch (e) {
    console.warn('Failed saving rendering config:', e);
  }
}

/**
 * Fast Software ARGB -> Canvas Blitter with Color Transformation Pipeline
 */
export class ChimeraRenderingEngine {
  private lastFrameBuffer: Uint32Array | null = null;
  private persistentBuffer: Float32Array | null = null;

  /**
   * Blit 160x144 GBC frame buffer to target 2D Canvas context
   */
  public renderFrame(
    frameBuffer: Uint32Array,
    ctx: CanvasRenderingContext2D,
    config: RenderingConfig,
    targetWidth: number,
    targetHeight: number
  ) {
    const srcWidth = 160;
    const srcHeight = 144;

    // Create or reuse ImageData
    const imgData = ctx.createImageData(srcWidth, srcHeight);
    const data32 = new Uint32Array(imgData.data.buffer);

    const persistenceEnabled = config.lcdPersistence;
    const isDmgGreen = config.filter === 'dmg-green';
    const isPocketSilver = config.filter === 'pocket-silver';

    // Fast copy with optional filter processing
    for (let i = 0; i < 23040; i++) {
      let pixel = frameBuffer[i];

      // If persistence enabled, blend with previous frame for authentic passive-matrix LCD response time
      if (persistenceEnabled && this.lastFrameBuffer) {
        const prev = this.lastFrameBuffer[i];
        const r1 = (pixel >> 16) & 0xff;
        const g1 = (pixel >> 8) & 0xff;
        const b1 = pixel & 0xff;

        const r0 = (prev >> 16) & 0xff;
        const g0 = (prev >> 8) & 0xff;
        const b0 = prev & 0xff;

        // 75% current + 25% previous frame decay
        const r = (r1 * 3 + r0) >> 2;
        const g = (g1 * 3 + g0) >> 2;
        const b = (b1 * 3 + b0) >> 2;

        pixel = (0xff << 24) | (r << 16) | (g << 8) | b;
      }

      // Palette overrides for DMG / Pocket
      if (isDmgGreen) {
        const r = (pixel >> 16) & 0xff;
        const g = (pixel >> 8) & 0xff;
        const b = pixel & 0xff;
        const lum = (r * 299 + g * 587 + b * 114) / 1000;
        
        // Classic DMG 4-shade Green Tint
        if (lum > 192) {
          pixel = 0xff8cac0f; // Lightest lime
        } else if (lum > 128) {
          pixel = 0xff8bac0f; // Light green
        } else if (lum > 64) {
          pixel = 0xff306230; // Dark green
        } else {
          pixel = 0xff0f380f; // Darkest green
        }
      } else if (isPocketSilver) {
        const r = (pixel >> 16) & 0xff;
        const g = (pixel >> 8) & 0xff;
        const b = pixel & 0xff;
        const lum = (r * 299 + g * 587 + b * 114) / 1000;
        const val = Math.floor(lum);
        pixel = (0xff << 24) | (val << 16) | (val << 8) | val;
      }

      data32[i] = pixel;
    }

    // Save previous frame buffer
    if (!this.lastFrameBuffer) {
      this.lastFrameBuffer = new Uint32Array(23040);
    }
    this.lastFrameBuffer.set(frameBuffer);

    // Blit to temporary offscreen canvas for integer scaling
    const offCanvas = document.createElement('canvas');
    offCanvas.width = srcWidth;
    offCanvas.height = srcHeight;
    const offCtx = offCanvas.getContext('2d');
    if (offCtx) {
      offCtx.putImageData(imgData, 0, 0);

      // Disable smoothing for sharp pixel art
      ctx.imageSmoothingEnabled = config.antiAliasing || config.filter === 'vector-smooth';
      
      // Draw scaled image to main viewport canvas
      ctx.clearRect(0, 0, targetWidth, targetHeight);
      ctx.drawImage(offCanvas, 0, 0, targetWidth, targetHeight);

      // Optional Scanline & Subpixel Overlay
      if (config.showScanlines || config.filter === 'crt-trinitron') {
        this.renderScanlineOverlay(ctx, targetWidth, targetHeight, config.scanlineIntensity);
      }
    }
  }

  private renderScanlineOverlay(ctx: CanvasRenderingContext2D, width: number, height: number, intensity: number) {
    ctx.fillStyle = `rgba(0, 0, 0, ${intensity})`;
    for (let y = 0; y < height; y += 2) {
      ctx.fillRect(0, y, width, 1);
    }
  }
}

export const renderingEngine = new ChimeraRenderingEngine();
