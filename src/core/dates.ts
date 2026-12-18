// Utilidades de fechas. La IA devuelve fechas locales "YYYY-MM-DDTHH:mm" (sin zona),
// que interpretamos en la zona horaria del teléfono.

const pad = (n: number) => String(n).padStart(2, '0');

export function toLocalIso(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function parseLocalIso(s: string | null | undefined): Date | null {
  if (!s) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2}))?/.exec(s.trim());
  if (!m) return null;
  const [, y, mo, d, h, mi] = m;
  return new Date(Number(y), Number(mo) - 1, Number(d), h ? Number(h) : 9, mi ? Number(mi) : 0);
}

export function hasTime(s: string | null | undefined): boolean {
  return !!s && /T\d{2}:\d{2}/.test(s);
}

const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

export function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

export function addDays(d: Date, n: number): Date {
  const r = new Date(d);
  r.setDate(r.getDate() + n);
  return r;
}

/** "hoy 18:30", "mañana 9:00", "lunes 22 dic 10:00" */
export function formatHuman(iso: string | null | undefined): string {
  const d = parseLocalIso(iso);
  if (!d) return '';
  const today = startOfDay(new Date());
  const diff = Math.round((startOfDay(d).getTime() - today.getTime()) / 86400000);
  let day: string;
  if (diff === 0) day = 'hoy';
  else if (diff === 1) day = 'mañana';
  else if (diff === -1) day = 'ayer';
  else day = `${DIAS[d.getDay()]} ${d.getDate()} ${MESES[d.getMonth()].slice(0, 3)}`;
  return hasTime(iso) ? `${day} ${d.getHours()}:${pad(d.getMinutes())}` : day;
}

/** Contexto temporal para el modelo: "jueves 18 de diciembre de 2026, 11:05" */
export function describeNow(now = new Date()): string {
  return `${DIAS[now.getDay()]} ${now.getDate()} de ${MESES[now.getMonth()]} de ${now.getFullYear()}, ${now.getHours()}:${pad(now.getMinutes())} (ISO local ${toLocalIso(now)})`;
}
