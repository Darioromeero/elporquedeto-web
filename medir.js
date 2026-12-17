/* Medición ligera de elporquedeto.com (sin cookies, sin datos personales).
 *
 * 1) Origen de la visita: lee ?utm_source / ?utm_medium / ?utm_campaign (o el atajo ?o=)
 *    de la dirección y, si no hay, mira de qué web viene (Instagram, YouTube, TikTok…).
 * 2) Lo añade como ?sck= a los enlaces de pago de Hotmart, junto con el botón pulsado.
 *    Así cada venta sale en Hotmart con su origen (Ventas → columna «Origen»/SCK).
 * 3) Si hay ID de Umami (abajo), cuenta visitas y clics a cada botón de compra con
 *    Umami Cloud (gratis, sin cookies, no hace falta banner).
 *
 * Para activar las estadísticas: crear cuenta gratis en https://cloud.umami.is,
 * añadir el sitio elporquedeto.com y pegar aquí su «Website ID».
 */
(function () {
  var UMAMI_ID = ''; // ← pegar aquí el Website ID de Umami (p. ej. 'a1b2c3d4-…')

  function limpio(t) {
    return String(t || '').toLowerCase().replace(/[^a-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '');
  }

  // --- Origen de la visita ---------------------------------------------------
  var q = new URLSearchParams(location.search);
  var origen = q.get('o') || '';
  if (!origen && q.get('utm_source')) {
    origen = [q.get('utm_source'), q.get('utm_medium'), q.get('utm_campaign')].filter(Boolean).join('-');
  }
  if (!origen) {
    var ref = '';
    try { ref = document.referrer ? new URL(document.referrer).hostname : ''; } catch (e) {}
    var ua = navigator.userAgent || '';
    if (/instagram/i.test(ref) || /Instagram/.test(ua)) origen = 'ig';
    else if (/youtube|youtu\.be/i.test(ref)) origen = 'yt';
    else if (/tiktok/i.test(ref) || /musical_ly|BytedanceWebview/i.test(ua)) origen = 'tt';
    else if (/facebook|fb\.me/i.test(ref) || /FBAN|FBAV/.test(ua)) origen = 'fb';
    else if (/google\./i.test(ref)) origen = 'google';
    else if (ref && ref !== location.hostname) origen = ref.replace(/^www\./, '');
    else origen = 'directo';
  }
  origen = limpio(origen).slice(0, 20) || 'directo';

  // --- Enlaces de pago: ?sck=origen_boton y evento de Umami ---------------------
  var pagos = document.querySelectorAll('a[href*="pay.hotmart.com"]');
  for (var i = 0; i < pagos.length; i++) {
    var a = pagos[i];
    var boton = limpio(a.getAttribute('data-boton') || ('b' + (i + 1)));
    var plan = /R108915704B/.test(a.href) ? '89' : '39';
    var sck = (origen + '_' + boton).slice(0, 30);
    try {
      var u = new URL(a.href);
      u.searchParams.set('sck', sck);
      a.href = u.toString();
    } catch (e) {}
    a.setAttribute('data-umami-event', 'compra-' + plan);
    a.setAttribute('data-umami-event-boton', boton);
    a.setAttribute('data-umami-event-origen', origen);
  }

  // Vídeos con sonido (cuánta gente mira los ejemplos)
  var clips = document.querySelectorAll('.clip');
  for (var j = 0; j < clips.length; j++) {
    clips[j].addEventListener('click', function () {
      if (window.umami && !this.dataset.contado) {
        this.dataset.contado = '1';
        window.umami.track('ver-video', { origen: origen });
      }
    });
  }

  // Llega a ver los precios de abajo
  var precios = document.getElementById('precios');
  if (precios && 'IntersectionObserver' in window) {
    var ob = new IntersectionObserver(function (es) {
      if (es[0].isIntersecting && window.umami) {
        window.umami.track('ve-precios', { origen: origen });
        ob.disconnect();
      }
    }, { threshold: 0.3 });
    ob.observe(precios);
  }

  // --- Umami Cloud (solo si hay ID) ---------------------------------------------
  if (UMAMI_ID && location.hostname.replace(/^www\./, '') === 'elporquedeto.com') {
    var s = document.createElement('script');
    s.defer = true;
    s.src = 'https://cloud.umami.is/script.js';
    s.setAttribute('data-website-id', UMAMI_ID);
    s.setAttribute('data-domains', 'elporquedeto.com,www.elporquedeto.com');
    document.head.appendChild(s);
  }
})();
