// Portrait phone frames can overlay their own status bar and browser toolbar
// without exposing either through the browser's safe-area environment values.
export function previewInsets(embedded: boolean, width: number, height: number) {
  if (!embedded || width > 480 || height <= width) return undefined;

  // A 19.5:9 phone with the status strip outside the iframe leaves a viewport
  // about 44–62 CSS pixels shorter than the screen (e.g. 430 x 873).
  // The simulator's app view has no Safari toolbar. Full frames still need it.
  const excluded = (width * 19.5) / 9 - height;
  if (excluded >= 43 && excluded <= 63) return { top: 0, bottom: 20 };
  return { top: 59, bottom: 84 };
}
