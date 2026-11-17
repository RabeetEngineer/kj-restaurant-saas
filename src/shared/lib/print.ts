/**
 * Prints a self-contained HTML document through a hidden iframe (no popup,
 * so it is never blocked) and cleans the frame up afterwards.
 */
export function printHtmlDocument(html: string): void {
  if (typeof document === 'undefined') return;
  const iframe = document.createElement('iframe');
  iframe.setAttribute('aria-hidden', 'true');
  iframe.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden;';
  document.body.appendChild(iframe);

  const doc = iframe.contentDocument;
  const win = iframe.contentWindow;
  if (!doc || !win) {
    iframe.remove();
    return;
  }

  const cleanup = () => window.setTimeout(() => iframe.remove(), 500);
  win.addEventListener('afterprint', cleanup);
  doc.open();
  doc.write(html);
  doc.close();

  // Give images (QR data URLs) a tick to decode before opening the dialog.
  window.setTimeout(() => {
    win.focus();
    win.print();
    window.setTimeout(() => iframe.remove(), 60000);
  }, 250);
}
