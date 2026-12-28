# YouTube Clean

<img src="./icons/icon128.png" alt="Logo de YouTube Clean" width="128" height="128">

Extensión ligera para **Gecko (Manifest V2)** y **Chromium (Manifest V3)** que reduce distracciones, elimina elementos innecesarios y añade ajustes prácticos a YouTube.

## Características

### Interfaz limpia

- Oculta Shorts en el inicio, recomendaciones, búsquedas y barra lateral.
- Oculta anuncios, promociones, Premium, Playables y elementos patrocinados.
- Oculta el botón Crear, búsqueda por voz, chat en vivo, descargas, merchandising y otros controles innecesarios.
- Oculta los filtros de categorías y elementos relacionados con la iluminación cinemática.
- Conserva Inicio, Suscripciones e Historial en una barra lateral compacta de 56 px.
- Añade tooltips a los iconos visibles de la barra lateral.
- Oculta las funciones de IA, resúmenes y preguntas sobre vídeos.

### Reproducción

- Desactiva el volumen estable y la mejora de voz.
- Intenta seleccionar hasta **1080p** según las resoluciones disponibles.
- Desactiva los subtítulos al abrir un vídeo.
- Selecciona la pista de audio marcada como original cuando está disponible.
- Desactiva la reproducción automática.
- **Velocidad desbloqueada hasta `3x`:**
  - Alterna entre `1x → 2x → 3x → 1x` con la tecla `X`.
  - Chip `3.0` habilitado en el menú nativo sin el icono ni el aviso de Premium.
  - Barra deslizante desbloqueada de `0.25x` a `3.00x` con aplicación fluida al soltar.
  - Botones `-` / `+` y menú principal (`Velocidad de reproducción → 3 >`) sincronizados.
- Muestra la hora aproximada de finalización (`· Fin HH:MM`) junto al indicador de duración, ajustada también para velocidades superiores a `2x`.
- Filtra las opciones menos relevantes de los menús de pista de audio y subtítulos.

### Dislikes y contenido original

- **Conteo de dislikes:** muestra el número de "No me gusta" junto al botón nativo usando la API de [Return YouTube Dislike](https://returnyoutubedislike.com/), con caché local de 6 horas y tooltip con la cifra exacta.
- Sustituye las miniaturas traducidas o variantes de prueba por las miniaturas originales.
- Reemplaza los rellenos de miniatura inexistentes por `hqdefault`.
- Solicita los títulos originales mediante el servicio oEmbed de YouTube y guarda una caché local.
- Abre directamente la pestaña **Vídeos** al entrar en la raíz de un canal.

### Enlaces y privacidad

- Redirige enlaces `/shorts/ID` a `/watch?v=ID`.
- Elimina parámetros de rastreo de la dirección actual y de los enlaces compartidos.
- Limpia enlaces al copiar texto o al usar el botón **Copiar** del cuadro **Compartir**.
- No recopila datos personales ni envía telemetría. Las consultas externas se limitan a oEmbed de YouTube (títulos originales) y Return YouTube Dislike (conteo de dislikes).

### Captura de fotogramas

- Añade un botón de cámara a los controles del reproductor.
- Un clic copia el fotograma actual en PNG al portapapeles.
- **Mayús + clic** intenta guardarlo como archivo en Descargas.
- Si el navegador ofrece `showSaveFilePicker`, permite elegir la ubicación y el nombre del archivo.

## Atajos

| Acción | Control |
| --- | --- |
| Alternar velocidad (`1x → 2x → 3x → 1x`) | `X` |
| Copiar fotograma | Clic en el botón de cámara |
| Guardar fotograma | Mayús + clic en el botón de cámara |

## Instalación

### Firefox / Zen Browser (Gecko — MV2)

Requiere Firefox 128 o una versión posterior. Zen Browser está probado con la misma configuración.

- **Desde Releases:** descarga el archivo `.xpi` firmado desde la sección **Releases** y ábrelo con Firefox o Zen Browser.
- **Modo temporal (desarrollo):**
  1. Abre `about:debugging#/runtime/this-firefox`.
  2. Selecciona **Cargar complemento temporal**.
  3. Elige el archivo `manifest.json` de la carpeta del proyecto.

### Chrome / Brave / Edge (Chromium — MV3)

1. Descarga o compila la carpeta/ZIP para Chromium usando `manifest.chrome.json`.
2. Abre `chrome://extensions` (o el equivalente de tu navegador).
3. Activa el **Modo de desarrollador**.
4. Selecciona **Cargar descomprimida** y elige la carpeta generada para Chromium.

## Compatibilidad

- **Gecko (Manifest V2):** probado en **Firefox** y **Zen Browser** (compatible con Firefox 128 o posterior según `strict_min_version`).
- **Chromium (Manifest V3):** compatible mediante `manifest.chrome.json` en navegadores basados en Chromium (Chrome, Brave, Edge, etc.).

## Desarrollo

La estructura principal del proyecto es:

```text
manifest.json
manifest.chrome.json
icons/
  icon16.png
  icon48.png
  icon128.png
src/
  styles.css
  content/
    shorts-redirect.js
    content.js
    captura.js
    menus.js
    titulos.js
    dislikes.js
    miniatura-respaldo.js
    youtube.js
  page/
    miniaturas-originales.js
    canales.js
    reproductor.js
updates.json
```

Los scripts se ejecutan en YouTube con diferentes mundos de ejecución:

- CSS y scripts aislados (src/content/) corrigen la interfaz, consultan metadatos y enlazan las funciones modulares.

- Scripts en el mundo MAIN (src/page/) acceden a datos internos del reproductor y de los canales.

# Permisos

- storage: guarda la caché local de títulos originales y conteos de dislikes.

- https://www.youtube.com/*: ejecuta las funciones de limpieza y mejora en YouTube.

- https://returnyoutubedislikeapi.com/*: obtiene el conteo de dislikes.

No solicita permisos de historial ni de pestañas, y no recopila datos personales.

# Actualización

Firefox y Zen Browser pueden consultar updates.json para detectar nuevas versiones automáticamente.

YouTube puede modificar sus elementos internos sin previo aviso. Parte de la funcionalidad depende de selectores DOM actuales y APIs internas del reproductor.