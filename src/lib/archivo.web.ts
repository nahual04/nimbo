export const HAY_ARCHIVOS = true;

const TACTIL = typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches;

/** En el teléfono abre el menú de compartir («Guardar en Archivos»); si no se puede, descarga el archivo. false = cancelado. */
export async function guardarArchivo(nombre: string, texto: string): Promise<boolean> {
  const archivo = new File([texto], nombre, { type: 'application/json' });
  if (TACTIL && navigator.canShare?.({ files: [archivo] })) {
    try {
      await navigator.share({ files: [archivo] });
      return true;
    } catch (e) {
      if ((e as Error).name === 'AbortError') return false;
    }
  }
  const url = URL.createObjectURL(archivo);
  const a = document.createElement('a');
  a.href = url;
  a.download = nombre;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
  return true;
}

export function elegirArchivo(): Promise<string | null> {
  return new Promise((listo) => {
    const i = document.createElement('input');
    i.type = 'file';
    i.accept = '.json,application/json';
    i.style.display = 'none';
    const fin = (t: string | null) => { i.remove(); listo(t); };
    i.onchange = () => { const f = i.files?.[0]; if (f && f.size < 5e6) f.text().then(fin, () => fin('')); else fin(f ? '' : null); };
    i.addEventListener('cancel', () => fin(null));
    document.body.appendChild(i);
    i.click();
  });
}
