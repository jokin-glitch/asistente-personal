import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Body, Button, Title } from '@/components/ui';
import { useColors, type Palette } from '@/constants/theme';
import { addDays, parseLocalIso, startOfDay, toLocalIso } from '@/core/dates';
import { db, onDataChanged } from '@/core/db';
import type { Ambito } from '@/core/types';
import { eventosEntre } from '@/modules/calendario';
import {
  borrarEntreno,
  crearEntreno,
  entrenosEntre,
  marcarEntrenoHecho,
  type TipoEntreno,
} from '@/modules/entrenos';
import { listarEntre } from '@/modules/recordatorios';
import type { Tarea } from '@/modules/tareas';

type Filtro = 'todo' | Ambito;
type Vista = 'semana' | 'dia';

interface Item {
  key: string;
  ambito: Ambito;
  kind: 'evento' | 'carrera' | 'fuerza' | 'recordatorio';
  title: string;
  ini: Date;
  fin: Date;
  allDay: boolean;
  done?: boolean;
  workoutId?: number;
}

const DOW = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const H_INI = 6;
const H_FIN = 23;
const PX = 48; // px por hora en la vista diaria

const hm = (d: Date) => `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;
const mismoDia = (a: Date, b: Date) => startOfDay(a).getTime() === startOfDay(b).getTime();
function lunesDe(d: Date) {
  const s = startOfDay(d);
  return addDays(s, -((s.getDay() + 6) % 7));
}

function colores(c: Palette, it: Pick<Item, 'ambito' | 'kind'>) {
  const dark = c.background !== '#FFFFFF';
  if (it.ambito === 'trabajo') return { bg: dark ? '#173055' : '#E3EDFD', fg: dark ? '#CFE0FF' : '#0F3E86' };
  const entreno = it.kind === 'carrera' || it.kind === 'fuerza';
  return { bg: dark ? (entreno ? '#14473A' : '#173A31') : entreno ? '#C9EBDF' : '#DDF3EC', fg: dark ? '#C8F1E2' : '#08513F' };
}

export default function Agenda() {
  const c = useColors();
  const [vista, setVista] = useState<Vista>('semana');
  const [filtro, setFiltro] = useState<Filtro>('todo');
  const [dia, setDia] = useState(() => startOfDay(new Date()));
  const [items, setItems] = useState<Item[]>([]);
  const [tareas, setTareas] = useState<Tarea[]>([]);
  const [form, setForm] = useState(false);
  const [sel, setSel] = useState<Item | null>(null);

  const lunes = useMemo(() => lunesDe(dia), [dia]);
  const semana = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(lunes, i)), [lunes]);

  const cargar = useCallback(async () => {
    const desde = lunes;
    const hasta = addDays(lunes, 7);
    const [d, h] = [toLocalIso(desde), toLocalIso(hasta)];
    const out: Item[] = [];
    const evs = await eventosEntre(desde, hasta).catch(() => []);
    for (const e of evs) {
      out.push({ key: `e${e.id}${e.start.getTime()}`, ambito: e.ambito, kind: 'evento', title: e.title, ini: e.start, fin: e.end, allDay: e.allDay });
    }
    for (const w of entrenosEntre(d, h)) {
      out.push({
        key: `w${w.id}`,
        ambito: 'personal',
        kind: w.kind,
        title: w.title,
        ini: parseLocalIso(w.start)!,
        fin: parseLocalIso(w.end)!,
        allDay: false,
        done: !!w.done,
        workoutId: w.id,
      });
    }
    for (const r of listarEntre(d, h)) {
      const ini = parseLocalIso(r.at)!;
      out.push({ key: `r${r.id}`, ambito: 'personal', kind: 'recordatorio', title: r.title, ini, fin: new Date(ini.getTime() + 15 * 60000), allDay: false });
    }
    out.sort((a, b) => a.ini.getTime() - b.ini.getTime());
    setItems(out);
    setTareas(
      db.getAllSync<Tarea>(
        'SELECT * FROM tasks WHERE done = 0 AND due IS NOT NULL AND substr(due, 1, 10) >= ? AND substr(due, 1, 10) < ? ORDER BY due',
        d.slice(0, 10),
        h.slice(0, 10),
      ),
    );
  }, [lunes]);

  useFocusEffect(
    useCallback(() => {
      cargar();
      return onDataChanged(() => {
        cargar();
      });
    }, [cargar]),
  );

  const visibles = items.filter((i) => filtro === 'todo' || i.ambito === filtro);
  const dos = filtro === 'todo';
  const hoy = startOfDay(new Date());
  const entrenosSemana = items.filter((i) => i.kind === 'carrera' || i.kind === 'fuerza');

  function mover(n: number) {
    setDia(addDays(dia, vista === 'semana' ? n * 7 : n));
  }

  const etiqueta =
    vista === 'semana'
      ? `${lunes.getDate()} ${MESES[lunes.getMonth()]} – ${addDays(lunes, 6).getDate()} ${MESES[addDays(lunes, 6).getMonth()]}`
      : `${DIAS[dia.getDay()]} ${dia.getDate()} ${MESES[dia.getMonth()]}${mismoDia(dia, hoy) ? ' · hoy' : ''}`;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.background }} edges={['top']}>
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 60 }}>
        <View style={styles.header}>
          <Title>Agenda</Title>
          <View style={[styles.segment, { backgroundColor: c.card, borderColor: c.border }]}>
            {(['semana', 'dia'] as const).map((v) => (
              <Pressable
                key={v}
                onPress={() => setVista(v)}
                style={[styles.segBtn, vista === v && { backgroundColor: c.background }]}
                accessibilityRole="button"
                accessibilityState={{ selected: vista === v }}>
                <Text style={{ fontWeight: '600', color: vista === v ? c.text : c.textSecondary }}>{v === 'semana' ? 'Semana' : 'Día'}</Text>
              </Pressable>
            ))}
          </View>
        </View>

        <View style={styles.chips}>
          {(['todo', 'trabajo', 'personal'] as const).map((f) => {
            const activo = filtro === f;
            const dot = f === 'trabajo' ? c.primary : f === 'personal' ? '#0B7A5F' : c.textSecondary;
            return (
              <Pressable
                key={f}
                onPress={() => setFiltro(f)}
                style={[styles.chip, { borderColor: activo ? c.text : c.border, backgroundColor: activo ? c.text : 'transparent' }]}>
                <View style={[styles.dot, { backgroundColor: dot }]} />
                <Text style={{ fontWeight: '600', color: activo ? c.background : c.text }}>
                  {f === 'todo' ? 'Todo' : f === 'trabajo' ? 'Trabajo' : 'Personal'}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.nav}>
          <Pressable onPress={() => mover(-1)} hitSlop={12} accessibilityLabel="Anterior">
            <MaterialIcons name="chevron-left" size={30} color={c.primary} />
          </Pressable>
          <Pressable onPress={() => setDia(startOfDay(new Date()))}>
            <Text style={{ fontSize: 16, fontWeight: '700', color: c.text }}>{etiqueta}</Text>
          </Pressable>
          <Pressable onPress={() => mover(1)} hitSlop={12} accessibilityLabel="Siguiente">
            <MaterialIcons name="chevron-right" size={30} color={c.primary} />
          </Pressable>
        </View>

        {dos ? (
          <View style={[styles.colHeads, { paddingLeft: vista === 'semana' ? 48 : 44 }]}>
            <Text style={[styles.colHead, { color: c.primary }]}>Trabajo</Text>
            <Text style={[styles.colHead, { color: '#0B7A5F' }]}>Personal</Text>
          </View>
        ) : null}

        {vista === 'semana' ? (
          <>
            {semana.map((d, i) => {
              const delDia = visibles.filter((it) => mismoDia(it.ini, d));
              const tareasDia = tareas.filter((t) => t.due!.slice(0, 10) === toLocalIso(d).slice(0, 10));
              const esHoy = mismoDia(d, hoy);
              const col = (amb: Ambito) => (
                <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
                  {delDia
                    .filter((it) => it.ambito === amb)
                    .map((it) => (
                      <Pill key={it.key} it={it} c={c} onPress={it.workoutId ? () => setSel(it) : undefined} />
                    ))}
                </View>
              );
              return (
                <Pressable
                  key={i}
                  onPress={() => {
                    setDia(d);
                    setVista('dia');
                  }}
                  style={[styles.weekRow, { borderColor: c.border, backgroundColor: esHoy ? c.card : 'transparent' }]}>
                  <View style={styles.dayCol}>
                    <Text style={{ fontSize: 12, fontWeight: '600', color: c.textSecondary }}>{DOW[i]}</Text>
                    <View style={[styles.dayNum, esHoy && { backgroundColor: c.primary }]}>
                      <Text style={{ fontSize: 16, fontWeight: '700', color: esHoy ? c.primaryText : c.text }}>{d.getDate()}</Text>
                    </View>
                  </View>
                  <View style={{ flex: 1, gap: 6 }}>
                    <View style={{ flexDirection: 'row', gap: 8 }}>
                      {filtro !== 'personal' ? col('trabajo') : null}
                      {filtro !== 'trabajo' ? col('personal') : null}
                    </View>
                    {tareasDia.length ? (
                      <Text style={{ fontSize: 13, color: c.textSecondary }} numberOfLines={2}>
                        ☐ {tareasDia.map((t) => t.title).join(' · ')}
                      </Text>
                    ) : null}
                  </View>
                </Pressable>
              );
            })}
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 16 }}>
              <Button label="+ Añadir entreno" onPress={() => setForm(true)} style={{ flex: 1, backgroundColor: '#0B7A5F', borderColor: '#0B7A5F' }} />
            </View>
            <Body muted style={{ marginTop: 10 }}>
              {entrenosSemana.length
                ? `Esta semana: ${entrenosSemana.filter((e) => e.kind === 'carrera').length} de carrera y ${entrenosSemana.filter((e) => e.kind === 'fuerza').length} de fuerza (${entrenosSemana.filter((e) => e.done).length} hechos).`
                : 'Aún no hay entrenos esta semana. Añádelos aquí o díctalos: "el martes a las 7 series de 6×1000".'}
            </Body>
          </>
        ) : (
          <DiaView
            dia={dia}
            items={visibles.filter((it) => mismoDia(it.ini, dia))}
            tareas={tareas.filter((t) => t.due!.slice(0, 10) === toLocalIso(dia).slice(0, 10))}
            dos={dos}
            c={c}
            onSelect={setSel}
            onAdd={() => setForm(true)}
          />
        )}
      </ScrollView>

      <FormEntreno visible={form} onClose={() => setForm(false)} semana={semana} diaInicial={dia} c={c} />

      <Modal visible={!!sel} transparent animationType="fade" onRequestClose={() => setSel(null)}>
        <Pressable style={styles.backdrop} onPress={() => setSel(null)}>
          <View style={[styles.sheet, { backgroundColor: c.background }]}>
            <Text style={{ fontSize: 18, fontWeight: '700', color: c.text }}>{sel?.title}</Text>
            <Body muted>{sel ? `${DIAS[sel.ini.getDay()]} ${hm(sel.ini)}–${hm(sel.fin)}` : ''}</Body>
            <View style={{ gap: 10, marginTop: 16 }}>
              <Button
                label={sel?.done ? 'Marcar como pendiente' : 'Marcar como hecho'}
                onPress={() => {
                  if (sel?.workoutId) marcarEntrenoHecho(sel.workoutId, !sel.done);
                  setSel(null);
                }}
              />
              <Button
                label="Borrar entreno"
                kind="danger"
                onPress={() => {
                  if (sel?.workoutId) borrarEntreno(sel.workoutId);
                  setSel(null);
                }}
              />
              <Button label="Cerrar" kind="secondary" onPress={() => setSel(null)} />
            </View>
          </View>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

function Pill({ it, c, onPress }: { it: Item; c: Palette; onPress?: () => void }) {
  const col = colores(c, it);
  const icon = it.kind === 'carrera' ? 'directions-run' : it.kind === 'fuerza' ? 'fitness-center' : it.kind === 'recordatorio' ? 'notifications-none' : null;
  return (
    <Pressable onPress={onPress} disabled={!onPress} style={[styles.pill, { backgroundColor: col.bg, opacity: it.done ? 0.6 : 1 }]}>
      {icon ? <MaterialIcons name={icon} size={14} color={col.fg} style={{ marginTop: 2 }} /> : null}
      <Text style={{ flex: 1, fontSize: 13, lineHeight: 17, color: col.fg, textDecorationLine: it.done ? 'line-through' : 'none' }}>
        <Text style={{ fontWeight: '700' }}>{it.allDay ? 'Todo el día' : hm(it.ini)}</Text> {it.title}
      </Text>
    </Pressable>
  );
}

function DiaView({
  dia,
  items,
  tareas,
  dos,
  c,
  onSelect,
  onAdd,
}: {
  dia: Date;
  items: Item[];
  tareas: Tarea[];
  dos: boolean;
  c: Palette;
  onSelect: (i: Item) => void;
  onAdd: () => void;
}) {
  const [ancho, setAncho] = useState(0);
  const todoElDia = items.filter((i) => i.allDay);
  const conHora = items.filter((i) => !i.allDay);
  const ahora = new Date();
  const minAhora = (ahora.getHours() - H_INI) * 60 + ahora.getMinutes();
  const lane = (ancho - 44) / (dos ? 2 : 1);

  return (
    <View>
      {tareas.length || todoElDia.length ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
          {todoElDia.map((it) => (
            <Pill key={it.key} it={it} c={c} />
          ))}
          {tareas.map((t) => (
            <Text key={t.id} style={[styles.taskChip, { borderColor: c.border, color: c.text }]}>
              ☐ {t.title}
            </Text>
          ))}
        </View>
      ) : null}
      <View style={{ height: (H_FIN - H_INI) * PX + 10 }} onLayout={(e) => setAncho(e.nativeEvent.layout.width)}>
        {Array.from({ length: H_FIN - H_INI + 1 }, (_, i) => (
          <View key={i} style={[styles.hourLine, { top: i * PX, borderColor: c.border }]}>
            <Text style={[styles.hourLabel, { color: c.textSecondary, backgroundColor: c.background }]}>{H_INI + i}:00</Text>
          </View>
        ))}
        {ancho > 0
          ? conHora.map((it) => {
              const ini = Math.max(0, (it.ini.getHours() - H_INI) * 60 + it.ini.getMinutes());
              const dur = Math.max(15, (it.fin.getTime() - it.ini.getTime()) / 60000);
              const col = colores(c, it);
              const izq = !dos || it.ambito === 'trabajo';
              return (
                <Pressable
                  key={it.key}
                  onPress={it.workoutId ? () => onSelect(it) : undefined}
                  style={[
                    styles.block,
                    {
                      top: (ini * PX) / 60,
                      height: Math.max(40, (dur * PX) / 60 - 2),
                      left: 44 + (izq ? 0 : lane + 3),
                      width: lane - (dos ? 3 : 0),
                      backgroundColor: col.bg,
                      opacity: it.done ? 0.6 : 1,
                    },
                  ]}>
                  <Text style={{ fontWeight: '700', fontSize: 13, color: col.fg }} numberOfLines={1}>
                    {it.title}
                  </Text>
                  <Text style={{ fontSize: 12, color: col.fg }}>
                    {hm(it.ini)}–{hm(it.fin)}
                  </Text>
                </Pressable>
              );
            })
          : null}
        {mismoDia(dia, ahora) && minAhora > 0 && minAhora < (H_FIN - H_INI) * 60 ? (
          <View style={[styles.now, { top: (minAhora * PX) / 60, borderColor: c.danger }]}>
            <View style={[styles.nowDot, { backgroundColor: c.danger }]} />
          </View>
        ) : null}
      </View>
      <Button label="+ Añadir entreno este día" kind="secondary" onPress={onAdd} style={{ marginTop: 16 }} />
    </View>
  );
}

function FormEntreno({
  visible,
  onClose,
  semana,
  diaInicial,
  c,
}: {
  visible: boolean;
  onClose: () => void;
  semana: Date[];
  diaInicial: Date;
  c: Palette;
}) {
  const [tipo, setTipo] = useState<TipoEntreno>('carrera');
  const [titulo, setTitulo] = useState('');
  const [idx, setIdx] = useState(0);
  const [hora, setHora] = useState('19:00');
  const [min, setMin] = useState(60);
  const [error, setError] = useState('');

  const onShow = () => {
    const i = semana.findIndex((d) => mismoDia(d, diaInicial));
    setIdx(i >= 0 ? i : 0);
    setTitulo('');
    setError('');
  };

  function guardar() {
    const m = /^(\d{1,2})[:.]?(\d{2})?$/.exec(hora.trim());
    if (!m || Number(m[1]) > 23 || Number(m[2] ?? 0) > 59) {
      setError('Escribe la hora como 19:00');
      return;
    }
    const start = new Date(semana[idx]);
    start.setHours(Number(m[1]), Number(m[2] ?? 0));
    crearEntreno({ title: titulo.trim() || (tipo === 'carrera' ? 'Carrera' : 'Fuerza'), kind: tipo, start, minutos: min });
    onClose();
  }

  const opt = (activo: boolean) => [styles.opt, { borderColor: activo ? c.primary : c.border, backgroundColor: activo ? c.primary : 'transparent' }];
  const optText = (activo: boolean) => ({ color: activo ? c.primaryText : c.text, fontWeight: '600' as const });

  return (
    <Modal visible={visible} transparent animationType="slide" onShow={onShow} onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={[styles.sheet, { backgroundColor: c.background }]}>
          <Text style={{ fontSize: 20, fontWeight: '700', color: c.text }}>Nuevo entreno</Text>
          <View style={styles.optRow}>
            {(['carrera', 'fuerza'] as const).map((t) => (
              <Pressable key={t} onPress={() => setTipo(t)} style={opt(tipo === t)}>
                <MaterialIcons name={t === 'carrera' ? 'directions-run' : 'fitness-center'} size={18} color={tipo === t ? c.primaryText : c.text} />
                <Text style={optText(tipo === t)}>{t === 'carrera' ? 'Carrera' : 'Fuerza'}</Text>
              </Pressable>
            ))}
          </View>
          <TextInput
            value={titulo}
            onChangeText={setTitulo}
            placeholder={tipo === 'carrera' ? 'Ej.: Series 6×1000, Rodaje 8 km' : 'Ej.: Fuerza: piernas'}
            placeholderTextColor={c.textSecondary}
            style={[styles.input, { color: c.text, borderColor: c.border, backgroundColor: c.card }]}
          />
          <View style={styles.optRow}>
            {semana.map((d, i) => (
              <Pressable key={i} onPress={() => setIdx(i)} style={[opt(idx === i), { paddingHorizontal: 8, flexDirection: 'column', gap: 0 }]}>
                <Text style={[optText(idx === i), { fontSize: 11 }]}>{DOW[i]}</Text>
                <Text style={optText(idx === i)}>{d.getDate()}</Text>
              </Pressable>
            ))}
          </View>
          <View style={[styles.optRow, { alignItems: 'center' }]}>
            <Text style={{ color: c.text }}>Hora</Text>
            <TextInput
              value={hora}
              onChangeText={setHora}
              keyboardType="numbers-and-punctuation"
              style={[styles.input, { width: 90, marginTop: 0, color: c.text, borderColor: c.border, backgroundColor: c.card }]}
            />
            {[30, 45, 60, 90].map((m) => (
              <Pressable key={m} onPress={() => setMin(m)} style={[opt(min === m), { paddingHorizontal: 10 }]}>
                <Text style={optText(min === m)}>{m}′</Text>
              </Pressable>
            ))}
          </View>
          {error ? <Text style={{ color: c.danger, marginTop: 8 }}>{error}</Text> : null}
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 18 }}>
            <Button label="Cancelar" kind="secondary" onPress={onClose} style={{ flex: 1 }} />
            <Button label="Guardar" onPress={guardar} style={{ flex: 1 }} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  segment: { flexDirection: 'row', borderWidth: 1, borderRadius: 10, padding: 3 },
  segBtn: { borderRadius: 8, paddingVertical: 8, paddingHorizontal: 14 },
  chips: { flexDirection: 'row', gap: 8, marginTop: 14 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 7 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  nav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 14, marginBottom: 6 },
  colHeads: { flexDirection: 'row', gap: 8, marginBottom: 4 },
  colHead: { flex: 1, fontSize: 12, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5 },
  weekRow: { flexDirection: 'row', gap: 8, paddingVertical: 8, borderTopWidth: StyleSheet.hairlineWidth },
  dayCol: { width: 40, alignItems: 'center' },
  dayNum: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  pill: { flexDirection: 'row', gap: 4, borderRadius: 8, paddingHorizontal: 7, paddingVertical: 5 },
  taskChip: { borderWidth: 1, borderRadius: 16, paddingHorizontal: 10, paddingVertical: 5, fontSize: 13 },
  hourLine: { position: 'absolute', left: 0, right: 0, borderTopWidth: StyleSheet.hairlineWidth },
  hourLabel: { position: 'absolute', top: -8, left: 0, width: 38, textAlign: 'right', fontSize: 11 },
  block: { position: 'absolute', borderRadius: 8, paddingHorizontal: 7, paddingVertical: 4, overflow: 'hidden' },
  now: { position: 'absolute', left: 40, right: 0, borderTopWidth: 2 },
  nowDot: { position: 'absolute', left: -5, top: -6, width: 10, height: 10, borderRadius: 5 },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  sheet: { borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, paddingBottom: 32 },
  optRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14 },
  opt: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 8 },
  input: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 16, marginTop: 14 },
});
