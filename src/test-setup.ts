import "@testing-library/jest-dom/vitest";

// jsdom doesn't implement HTMLCanvasElement.getContext, so PixiJS's internal
// feature-detection (canUseNewCanvasBlendModes) logs a "Not implemented"
// error every time pixi.js is imported in a test. Pixi's WebGL renderer isn't
// exercised headlessly anyway (orb tests assert structure, not pixels), so
// stub getContext to a minimal 2D-ish object to keep test output pristine.
// jsdom DEFINES getContext but it throws "Not implemented", so we always
// override rather than guarding on its absence.
if (typeof HTMLCanvasElement !== "undefined") {
  HTMLCanvasElement.prototype.getContext = (() => ({
    fillRect: () => {},
    getImageData: () => ({ data: [0, 0, 0, 0] }),
  })) as unknown as HTMLCanvasElement["getContext"];
}
