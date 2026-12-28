/**
 * Sets paint their textures on canvases. Tests only need the geometry, so this
 * hands out a canvas whose drawing calls do nothing.
 */
const context = (canvas: object) =>
  new Proxy(
    {
      canvas,
      createImageData: (w: number, h: number) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }),
      getImageData: (_x: number, _y: number, w: number, h: number) => ({
        width: w,
        height: h,
        data: new Uint8ClampedArray(w * h * 4),
      }),
      measureText: () => ({ width: 0 }),
      createLinearGradient: () => ({ addColorStop() {} }),
    } as Record<string | symbol, unknown>,
    {
      get: (target, key) => (key in target ? target[key] : () => {}),
      set: (target, key, value) => {
        target[key] = value;
        return true;
      },
    },
  );

(globalThis as Record<string, unknown>).document = {
  createElement: () => {
    const canvas = { width: 0, height: 0, getContext: () => context(canvas) };
    return canvas;
  },
};
