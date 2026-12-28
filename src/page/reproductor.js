(() => {
  const CALIDAD_MAXIMA = 'hd1080';
  const ORDEN_CALIDAD = ['highres', 'hd2160', 'hd1440', 'hd1080', 'hd720', 'large', 'medium', 'small', 'tiny'];

  const ajustados = new Set();
  const sinSubtitulos = new Set();
  const calidadAjustada = new Set();
  let velocidadForzada = null; // null = YouTube controla; > 2 = fijar manualmente (ej. 3)

  const infoPista = (t) => t && Object.values(t).find((v) => v && typeof v === 'object' && 'isDefault' in v);
  const obtenerVideo = () => document.querySelector('video.html5-main-video');

  function sincronizarMenuVelocidad(rate) {
    const menu = document.querySelector('.ytp-settings-menu');
    if (!menu) return;

    // 1. Oculta el icono rojo de Premium y asegura que el chip 3.0 sea visible
    menu.querySelectorAll('.ytp-variable-speed-panel-premium-upsell-icon').forEach((el) => {
      el.style.setProperty('display', 'none', 'important');
    });
    menu.querySelectorAll('.ytp-variable-speed-panel-preset-button-wrapper').forEach((wrap) => {
      if ((wrap.textContent || '').replace(/\s+/g, '') === '3.0') {
        wrap.style.removeProperty('display');
        wrap.setAttribute('aria-hidden', 'false');
      }
    });

    // 2. Actualiza la fila del menú principal ("Velocidad de reproducción   2 >" -> "3 >")
    menu.querySelectorAll('.ytp-menuitem').forEach((item) => {
      const label = item.querySelector('.ytp-menuitem-label')?.textContent?.trim() || '';
      if (/velocidad|playback speed/i.test(label)) {
        const content = item.querySelector('.ytp-menuitem-content');
        if (content) {
          const texto = rate === 1 ? 'Normal' : String(Number(rate.toFixed(2)));
          if (content.textContent.trim() !== texto) content.textContent = texto;
        }
      }
    });

    // 3. Actualiza los dos textos ("1.30x" -> "3.00x")
    const textoRate = `${Number(rate).toFixed(2)}x`;
    const display = menu.querySelector('.ytp-variable-speed-panel-display > span');
    if (display && display.textContent !== textoRate) display.textContent = textoRate;

    const sliderText = menu.querySelector('.ytp-speedslider-text');
    if (sliderText && sliderText.textContent !== textoRate) sliderText.textContent = textoRate;

    // 4. Desbloquea el slider real hasta 3.0 y actualiza su relleno blanco
    const slider = menu.querySelector('.ytp-varispeed-input-slider');
    if (slider) {
      if (slider.max !== '3') slider.max = '3';
      if (slider.getAttribute('aria-valuemax') !== '3') slider.setAttribute('aria-valuemax', '3');

      const min = parseFloat(slider.min) || 0.25;
      const clamped = Math.max(min, Math.min(3, rate));
      const pct = ((clamped - min) / (3 - min)) * 100;

      if (parseFloat(slider.value) !== clamped) slider.value = String(clamped);
      slider.setAttribute('aria-valuenow', String(clamped));
      slider.setAttribute('aria-valuetext', clamped.toFixed(2));
      slider.style.setProperty('--yt-slider-shape-gradient-percent', `${pct.toFixed(2)}%`, 'important');
    }
  }

  function aplicarVelocidad(rate) {
    const p = document.getElementById('movie_player');
    const video = obtenerVideo();
    const cleanRate = Math.max(0.25, Math.min(3, Math.round(rate * 20) / 20)); // pasos de 0.05
    velocidadForzada = cleanRate > 2 ? cleanRate : null;

    if (video) video.playbackRate = cleanRate;
    if (cleanRate <= 2) {
      try { p?.setPlaybackRate?.(cleanRate); } catch {}
    }

    actualizarHoraFin();
    sincronizarMenuVelocidad(cleanRate);
  }

  function aplicarCalidad(p, id) {
    if (calidadAjustada.has(id)) return;
    try {
      const disponibles = p.getAvailableQualityLevels?.() || [];
      if (!disponibles.length) return;
      const idxMax = ORDEN_CALIDAD.indexOf(CALIDAD_MAXIMA);
      const elegida = disponibles.find((q) => {
        const idx = ORDEN_CALIDAD.indexOf(q);
        return idx !== -1 && idx >= idxMax;
      }) || disponibles[0];
      p.setPlaybackQualityRange?.(elegida, elegida);
      p.setPlaybackQuality?.(elegida);
      calidadAjustada.add(id);
    } catch {}
  }

  function ajustar(p, intento) {
    const id = p.getVideoData?.()?.video_id;
    if (!id) return;
    const hecho = ajustados.has(id);

    try { if (p.getDrcUserPreference?.() !== 0) p.setDrcUserPreference(0); } catch {}
    try { if (p.getVoiceBoostUserPreference?.() !== 0) p.setVoiceBoostUserPreference(0); } catch {}
    aplicarCalidad(p, id);

    if (velocidadForzada !== null) {
      const video = obtenerVideo();
      if (video && video.playbackRate !== velocidadForzada) video.playbackRate = velocidadForzada;
    }

    if (hecho) return;

    let listo = true;
    try {
      const pistas = p.getAvailableAudioTracks?.() || [];
      if (pistas.length > 1) {
        const original = pistas.find((t) => infoPista(t)?.isDefault);
        const actual = infoPista(p.getAudioTrack?.());
        if (original && actual?.id !== infoPista(original).id) p.setAudioTrack(original);
      } else if (intento < 3) listo = false;
    } catch {}

    if (intento >= 1 && !sinSubtitulos.has(id)) {
      sinSubtitulos.add(id);
      try { if (p.isSubtitlesOn?.()) p.toggleSubtitlesOn(); } catch {}
    }

    if (listo || intento >= 3) ajustados.add(id);
  }

  function actualizarHoraFin() {
    const p = document.getElementById('movie_player');
    const contenedor = p?.querySelector('.ytp-time-display');
    if (!contenedor || !p?.getDuration) return;

    let etiqueta = contenedor.querySelector('.ytclean-hora-fin');
    const duracion = p.getDuration();
    const actual = p.getCurrentTime?.() || 0;
    const video = obtenerVideo();
    const vel = video?.playbackRate || p.getPlaybackRate?.() || 1;
    const enVivo = p.getVideoData?.()?.isLive;

    if (!duracion || enVivo || duracion - actual <= 0) {
      if (etiqueta) etiqueta.textContent = '';
      return;
    }

    const fin = new Date(Date.now() + ((duracion - actual) / vel) * 1000);
    const hh = String(fin.getHours()).padStart(2, '0');
    const mm = String(fin.getMinutes()).padStart(2, '0');

    if (!etiqueta) {
      etiqueta = document.createElement('span');
      etiqueta.className = 'ytclean-hora-fin';
      etiqueta.style.cssText = 'margin-left:8px;opacity:.7;font-size:12px;user-select:none;';
      contenedor.appendChild(etiqueta);
    }
    etiqueta.textContent = `· Fin ${hh}:${mm}`;
  }

  // Impide que YouTube regrese la velocidad a 1x o 2x cuando se fijó > 2x
  document.addEventListener('ratechange', (e) => {
    const video = e.target;
    if (!(video instanceof HTMLVideoElement)) return;
    if (velocidadForzada !== null && video.playbackRate !== velocidadForzada) {
      video.playbackRate = velocidadForzada;
      return;
    }
    actualizarHoraFin();
  }, true);

  let arrastrandoSlider = false;

  document.addEventListener('pointerdown', (e) => {
    if (e.target.closest?.('.ytp-varispeed-input-slider')) {
      arrastrandoSlider = true;
    }
  }, true);

  const soltarSlider = () => { arrastrandoSlider = false; };
  document.addEventListener('pointerup', soltarSlider, true);
  document.addEventListener('pointercancel', soltarSlider, true);

  const pintarSlider = (slider, val) => {
    const min = parseFloat(slider.min) || 0.25;
    const pct = ((val - min) / (3 - min)) * 100;
    slider.style.setProperty('--yt-slider-shape-gradient-percent', `${pct.toFixed(2)}%`, 'important');

    const textoRate = `${val.toFixed(2)}x`;
    const menu = slider.closest('.ytp-settings-menu');
    if (!menu) return;

    const display = menu.querySelector('.ytp-variable-speed-panel-display > span');
    if (display && display.textContent !== textoRate) display.textContent = textoRate;

    const sliderText = menu.querySelector('.ytp-speedslider-text');
    if (sliderText && sliderText.textContent !== textoRate) sliderText.textContent = textoRate;
  };

  // Mientras arrastras: solo UI ligera, sin tocar playbackRate ni YouTube
  document.addEventListener('input', (e) => {
    const slider = e.target;
    if (!(slider instanceof HTMLInputElement) || !slider.classList.contains('ytp-varispeed-input-slider')) return;

    const val = parseFloat(slider.value);
    if (Number.isNaN(val)) return;

    e.stopPropagation();
    e.stopImmediatePropagation();
    pintarSlider(slider, val);
  }, true);

  // Al soltar la barra: ahora sí aplica la velocidad real
  document.addEventListener('change', (e) => {
    const slider = e.target;
    if (!(slider instanceof HTMLInputElement) || !slider.classList.contains('ytp-varispeed-input-slider')) return;

    const val = parseFloat(slider.value);
    if (Number.isNaN(val)) return;

    e.stopPropagation();
    e.stopImmediatePropagation();
    aplicarVelocidad(val);
  }, true);

  // Atajo X: alterna entre 1x -> 2x -> 3x -> 1x
  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.altKey || e.metaKey || e.shiftKey) return;
    const tag = e.target?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || e.target?.isContentEditable) return;
    if (e.key.toLowerCase() !== 'x') return;

    const video = obtenerVideo();
    const p = document.getElementById('movie_player');
    if (!video && !p?.getPlaybackRate) return;

    const actual = video?.playbackRate || p.getPlaybackRate();
    const nueva = actual < 2 ? 2 : (actual < 3 ? 3 : 1);
    aplicarVelocidad(nueva);
  });

  // Intercepta TODOS los chips (1.0, 1.25, 1.5, 2.0, 3.0) y los botones - / +
  document.addEventListener('click', (e) => {
    const menu = e.target.closest?.('.ytp-settings-menu');
    if (!menu) return;

    // Nunca interceptar las filas del menú principal ("Velocidad de reproducción   3 >")
    if (e.target.closest?.('.ytp-menuitem')) return;

    const presetBtn = e.target.closest?.('.ytp-variable-speed-panel-preset-button');
    if (presetBtn) {
      const texto = (presetBtn.textContent || '').replace(/\s+/g, '');
      const val = parseFloat(texto);
      if (!Number.isNaN(val)) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        aplicarVelocidad(val);
        return;
      }
    }

    const incBtn = e.target.closest?.('.ytp-variable-speed-panel-increment-button');
    if (incBtn) {
      const video = obtenerVideo();
      const actual = velocidadForzada ?? video?.playbackRate ?? 1;
      const esMas = incBtn.textContent.includes('+');
      const siguiente = esMas ? actual + 0.05 : actual - 0.05;
      if (actual >= 2 || siguiente > 2) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        aplicarVelocidad(siguiente);
      }
    }
  }, true);

  // Mantiene sincronizada la UI sin interferir mientras arrastras la barra
  const obsMenu = new MutationObserver(() => {
    if (arrastrandoSlider) return;
    const menu = document.querySelector('.ytp-settings-menu');
    if (!menu || menu.style.display === 'none') return;
    const video = obtenerVideo();
    sincronizarMenuVelocidad(velocidadForzada ?? video?.playbackRate ?? 1);
  });
  obsMenu.observe(document.documentElement, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['style'],
  });

  function programar() {
    const p = document.getElementById('movie_player');
    if (!p?.getVideoData) return;
    [400, 1500, 3500, 6000].forEach((ms, i) => setTimeout(() => {
      ajustar(p, i);
      actualizarHoraFin();
    }, ms));
  }

  let enganchado = null;
  let reloj = null;
  function enganchar() {
    const p = document.getElementById('movie_player');
    if (!p?.addEventListener || p === enganchado) return programar();
    enganchado = p;
    p.addEventListener('onVideoDataChange', programar);
    p.addEventListener('onPlaybackRateChange', actualizarHoraFin);
    clearInterval(reloj);
    reloj = setInterval(actualizarHoraFin, 15000);
    programar();
  }

  document.addEventListener('yt-navigate-finish', enganchar);
  document.addEventListener('yt-player-updated', enganchar);
  enganchar();
})();