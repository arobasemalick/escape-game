/** Full Chromium with Vulkan: otherwise the processor computes the image, which is far slower. */
export const CHROMIUM = {
  channel: 'chromium',
  args: ['--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=vulkan', '--enable-features=Vulkan'],
};
