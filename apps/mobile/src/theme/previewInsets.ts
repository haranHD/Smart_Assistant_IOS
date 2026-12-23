// Portrait phone frames can overlay their own status bar and browser toolbar
// without exposing either through the browser's safe-area environment values.
export function previewInsets(embedded: boolean, width: number, height: number) {
  return embedded && width <= 480 && height > width
    ? { top: 59, bottom: 84 }
    : undefined;
}
