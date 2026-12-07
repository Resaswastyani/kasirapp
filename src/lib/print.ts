/* Cetak struk lewat iframe tersendiri.
   Mencetak langsung dari halaman membuat struk ikut terpotong oleh modal (scroll & animasi)
   dan jatuh di tengah kertas A4. Di sini struk disalin ke dokumen kosong selebar kertas
   thermal, tingginya diukur, lalu ukuran halaman diatur persis sepanjang struk. */

const PX_PER_MM = 96 / 25.4;

export function printReceipt(node: HTMLElement | null | undefined, widthMm = 80) {
  if (!node) return;
  const frame = document.createElement('iframe');
  frame.setAttribute('aria-hidden', 'true');
  frame.style.cssText = `position:fixed;left:-10000px;top:0;width:${Math.ceil(widthMm * PX_PER_MM)}px;height:100px;border:0;visibility:hidden`;
  document.body.appendChild(frame);

  const doc = frame.contentDocument;
  const win = frame.contentWindow;
  if (!doc || !win) return frame.remove();

  // gaya halaman (Tailwind + font) ikut disalin agar struk tampil sama persis
  const styles = [...document.querySelectorAll('link[rel="stylesheet"], style')].map((n) => n.outerHTML).join('');
  doc.open();
  doc.write(`<!DOCTYPE html><html lang="id" class="${document.documentElement.className}"><head><meta charset="utf-8"><title>Struk</title>${styles}
<style id="page-size"></style>
<style>
  html, body { margin: 0 !important; padding: 0 !important; background: #fff !important; }
  body * { visibility: visible !important; }
  .print-area {
    position: relative !important; inset: auto !important; transform: none !important;
    width: ${widthMm}mm !important; max-width: none !important; margin: 0 !important;
    padding: 4mm 4mm 7mm !important; box-shadow: none !important; background: #fff !important; color: #000 !important;
  }
</style></head><body>${node.outerHTML}</body></html>`);
  doc.close();

  const cleanup = () => setTimeout(() => frame.remove(), 300);
  void (async () => {
    // tunggu semua stylesheet & font siap; kalau diukur lebih awal, tinggi struk salah
    // dan halaman tercetak tanpa gaya
    await Promise.all(
      [...doc.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]')].map((link) =>
        link.sheet
          ? null
          : new Promise<void>((res) => {
              link.addEventListener('load', () => res(), { once: true });
              link.addEventListener('error', () => res(), { once: true });
              setTimeout(res, 5000);
            }),
      ),
    );
    try {
      await doc.fonts?.ready;
    } catch {
      /* abaikan */
    }
    await new Promise((r) => setTimeout(r, 30));
    const el = doc.querySelector('.print-area') as HTMLElement | null;
    const hMm = Math.ceil((el?.getBoundingClientRect().height ?? 600) / PX_PER_MM) + 2;
    doc.getElementById('page-size')!.textContent = `@page { size: ${widthMm}mm ${hMm}mm; margin: 0; }`;
    win.addEventListener('afterprint', cleanup);
    win.focus();
    win.print();
    setTimeout(cleanup, 60_000);
  })();
}
