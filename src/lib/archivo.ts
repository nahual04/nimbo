// Guardar y abrir archivos solo está disponible en la web (archivo.web.ts).
export const HAY_ARCHIVOS = false;
export async function guardarArchivo(_nombre: string, _texto: string): Promise<boolean> { return false; }
export async function elegirArchivo(): Promise<string | null> { return null; }
