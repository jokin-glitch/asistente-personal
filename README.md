# Asistente personal (Android)

App personal para no tener que acordarse de nada: hablas, Claude entiende qué quieres y la app lo guarda o lo programa tras un toque de confirmación.

**Estado: Fase 1 (MVP).** Voz → transcripción en el móvil → Claude → tarjeta de confirmación → tareas, recados, recordatorios, alarmas, eventos de Google Calendar y notas. Widget de escritorio con el botón de voz.

## Qué puedes decirle

- "Recuérdame mañana a las 9 llamar a mamá" → recordatorio con notificación.
- "Ponme una alarma a las 6:45" → alarma en el Reloj de Android.
- "Tengo dentista el jueves a las 17:30" → evento en Google Calendar con aviso 30 min antes.
- "Tengo que comprar pilas y recoger el paquete de Correos" → dos recados.
- "Urgente: enviar el presupuesto antes del viernes" → tarea de prioridad alta con fecha.
- "Apunta que el código del garaje es 4321" → nota en la memoria.

Todo pasa por una tarjeta de confirmación y queda en "Últimas acciones" con botón de Deshacer.

## Instalar en el móvil (la primera vez)

Necesitas un ordenador con [Node.js](https://nodejs.org) 22 o superior y una cuenta gratuita de [Expo](https://expo.dev/signup).

```bash
git clone https://github.com/jokin-glitch/asistente-personal.git
cd asistente-personal
npm install
npx eas-cli@latest login            # tu cuenta de Expo
npx eas-cli@latest build:configure  # la primera vez: acepta crear el proyecto en Expo
npx eas-cli@latest build --platform android --profile preview
```

La build tarda unos 10–20 minutos en la nube de Expo. Al terminar te da un enlace y un código QR:

1. Abre el enlace en el móvil y descarga el APK.
2. Android te pedirá permitir "instalar apps desconocidas" para el navegador: acéptalo.
3. Instala y abre **Asistente**.

Para actualizar, repite el último comando e instala el APK nuevo encima (los datos se conservan).

## Configurar la API de Claude

1. Entra en [console.anthropic.com](https://console.anthropic.com) y crea una cuenta (es distinta de la de claude.ai).
2. En **Billing**, añade saldo (5 € dan para mucho: cada frase cuesta del orden de céntimos o menos) y pon un límite de gasto mensual.
3. En **API keys**, crea una clave y cópiala.
4. En la app: **Ajustes → Clave de la API de Claude**, pégala, pulsa **Guardar** y luego **Probar**.

La clave se guarda en el almacén seguro de Android (Keystore). No está en el código ni en este repositorio.

En Ajustes también puedes elegir el modelo (Opus 5.5 por defecto; Sonnet o Haiku si quieres gastar menos) y el calendario donde se crean los eventos.

## Permisos que pedirá

- **Micrófono**: para dictar. La transcripción se hace en el teléfono (reconocimiento de voz de Google); a Claude solo se envía el texto.
- **Notificaciones** y **alarmas exactas**: para los recordatorios.
- **Calendario**: para crear y leer eventos. Usa los calendarios de tu cuenta Google que ya están en el móvil.

Consejo: en Ajustes del móvil → Google → Reconocimiento de voz, descarga el paquete de español para que el dictado funcione también sin conexión.

## Añadir el widget

Mantén pulsado el escritorio → Widgets → **Asistente: hablar**. Al tocarlo, la app se abre escuchando.

## Desarrollo

```bash
npm install
npx eas-cli@latest build --platform android --profile development  # app de desarrollo (una vez)
npx expo start                                                       # servidor de desarrollo
npm run typecheck
```

Estructura:

```
src/
  app/          pantallas (Inicio, Tareas, Avisos, Ajustes)
  core/         IA (ai.ts), ejecutor y deshacer, base de datos, fechas, ajustes seguros
  modules/      un archivo por integración; se registran en registry.ts
  widget/       widget de escritorio
```

Para añadir una integración nueva (recetas, entrenos, mensajes, hogar): crea `src/modules/<nombre>.ts` que implemente `Modulo` (tipos de acción, instrucciones para la IA, `ejecutar` y opcionalmente `deshacer`) y añádelo a `registry.ts`.

## Fases

1. ✅ MVP: voz, tareas/recados, recordatorios/alarmas, calendario, notas, widget.
2. Vista semanal con sugerencias, copia en Google Drive, recordatorios de vídeos desde "Compartir".
3. Recetas, menú semanal y lista de la compra.
4. Entrenamientos de carrera y fuerza + Garmin vía Health Connect.
5. Memoria con búsqueda en lenguaje natural y mensajes (WhatsApp/SMS/email) con confirmación.
6. Hogar con Home Assistant.
