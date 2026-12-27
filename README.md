# YouTube Clean

<img src="./icons/icon128.png" alt="Logo de YouTube Clean" width="128" height="128">

Extensión para Gecko basada en Manifest V2 que reduce distracciones, elimina elementos innecesarios y añade ajustes prácticos a YouTube.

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
- Intenta seleccionar hasta 1080p según las resoluciones disponibles.
- Desactiva los subtítulos al abrir un vídeo.
- Selecciona la pista de audio marcada como original cuando está disponible.
- Desactiva la reproducción automática.
- Permite alternar entre 1x y 2x con la tecla `X`.
- Muestra la hora aproximada de finalización junto al indicador de duración.
- Filtra las opciones menos relevantes de los menús de pista de audio y subtítulos.

### Contenido original

- Sustituye las miniaturas traducidas o variantes de prueba por las miniaturas originales.
- Reemplaza los rellenos de miniatura inexistentes por `hqdefault`.
- Solicita los títulos originales mediante el servicio oEmbed de YouTube y guarda una caché local.
- Abre directamente la pestaña Vídeos al entrar en la raíz de un canal.

### Enlaces y privacidad

- Redirige enlaces `/shorts/ID` a `/watch?v=ID`.
- Elimina parámetros de rastreo de la dirección actual y de los enlaces compartidos.
- Limpia enlaces al copiar texto o al usar el botón Copiar del cuadro Compartir.
- No recopila datos ni envía telemetría. La consulta de títulos usa oEmbed de YouTube.

### Captura de fotogramas

- Añade un botón de cámara a los controles del reproductor.
- Un clic copia el fotograma actual en PNG al portapapeles.
- Mayús + clic intenta guardarlo como archivo en Descargas.
- Si el navegador ofrece `showSaveFilePicker`, permite elegir una ubicación y el nombre del archivo.

## Atajos

| Acción | Control |
| --- | --- |
| Alternar velocidad entre 1x y 2x | `X` |
| Copiar fotograma | Clic en el botón de cámara |
| Guardar fotograma | Mayús + clic en el botón de cámara |

## Instalación

### Firefox

Requiere Firefox 128 o una versión posterior. Zen Browser está probado con la misma configuración.

1. Abre `about:debugging#/runtime/this-firefox`.
2. Selecciona **Cargar complemento temporal**.
3. Selecciona el archivo `manifest.json` de la carpeta del proyecto.

Para instalar una versión publicada, descarga el archivo XPI de Firefox desde la sección Releases y ábrelo con Firefox.

## Compatibilidad

YouTube Clean está probado en Firefox y en Zen Browser. En teoría, también puede funcionar en otros navegadores basados en Gecko compatibles con Manifest V2 y con la configuración `strict_min_version` (Firefox 128 o posterior).

Chrome, Edge y otros navegadores basados en Chromium no son compatibles actualmente.

Las releases incluyen el XPI empaquetado para Firefox. El ZIP para navegadores Chromium está previsto próximamente.

## Desarrollo

La estructura principal es:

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
    miniatura-respaldo.js
    youtube.js
  page/
    miniaturas-originales.js
    canales.js
    reproductor.js
updates.json
```

Los scripts se ejecutan en YouTube con diferentes mundos de ejecución:

- CSS y scripts aislados corrigen la interfaz y enlazan las funciones modulares.
- Scripts en el mundo `MAIN` acceden a datos internos del reproductor y de los canales.

## Permisos

La versión de Firefox solicita `storage` para guardar la caché local de títulos originales y acceso a `https://www.youtube.com/*` para ejecutar sus funciones en YouTube.

No solicita permisos de historial ni de pestañas, y no recopila datos personales.

## Actualización

Firefox puede consultar `updates.json` para detectar nuevas versiones.

YouTube puede modificar sus elementos internos sin previo aviso. Parte de la funcionalidad depende de selectores DOM actuales y APIs internas del reproductor.
