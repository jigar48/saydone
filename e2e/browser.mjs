import { existsSync } from "node:fs";
import { chromium } from "playwright";
/** Opens Chromium: the one already on this computer if there is one, or the one Playwright installed. */
export const launch = (options = {}) =>
  chromium.launch({ ...(existsSync("/opt/pw-browsers/chromium") ? { executablePath: "/opt/pw-browsers/chromium" } : {}), ...options });
