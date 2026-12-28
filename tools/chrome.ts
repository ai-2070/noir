/** Where Chrome is and how it reaches the graphics card, on Windows and on a Mac. */
const mac = process.platform === "darwin";

export const CHROME =
  process.env.CHROME_PATH ??
  (mac
    ? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
    : "C:/Program Files/Google/Chrome/Application/chrome.exe");

/** NOIR_ANGLE=swiftshader draws without a graphics card: the weakest machine there is. */
export const GPU = [`--use-angle=${process.env.NOIR_ANGLE ?? (mac ? "metal" : "d3d11")}`, "--ignore-gpu-blocklist"];
