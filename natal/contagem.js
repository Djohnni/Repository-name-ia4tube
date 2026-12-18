'use strict';
(() => {
  if (location.origin !== 'https://ia4tube.com' || !/^\/natal(?:\/(?:index\.html)?)?$/.test(location.pathname)) return;
  if (navigator.globalPrivacyControl || navigator.doNotTrack === '1') return;

  // Só os nomes fixos abaixo. Nenhum identificador, cookie, URL, código do pedido ou dado do arquivo.
  // A memória desta página evita que pausar, repetir ou tocar duas vezes infle os números.
  const feitos = new Set();
  function contar(etapa) {
    if (feitos.has(etapa)) return;
    feitos.add(etapa);
    try {
      fetch('https://api.omascote.com.br/natal/contar', {
        method: 'POST', body: etapa, mode: 'cors', referrerPolicy: 'no-referrer',
        credentials: 'omit', keepalive: true, redirect: 'error', cache: 'no-store'
      }).catch(() => {});
    } catch { /* O vídeo, o pedido e o WhatsApp funcionam mesmo sem estatísticas. */ }
  }

  // Não contar pré-carregamentos em segundo plano antes de a pessoa abrir a página.
  function entrada() {
    if (document.prerendering || document.visibilityState !== 'visible') return;
    document.removeEventListener('visibilitychange', entrada);
    document.removeEventListener('prerenderingchange', entrada);
    contar('entrada');
  }
  document.addEventListener('visibilitychange', entrada);
  document.addEventListener('prerenderingchange', entrada);
  entrada();

  const video = document.getElementById('movie');
  video.addEventListener('playing', () => contar('video'));
  video.addEventListener('ended', () => {
    const trechos = video.played;
    let segundos = 0;
    for (let i = 0; i < trechos.length; i++) segundos += trechos.end(i) - trechos.start(i);
    // Arrastar até os segundos finais não vale como assistir ao vídeo inteiro.
    if (Number.isFinite(video.duration) && video.duration > 0 && segundos >= video.duration * 0.98) contar('fim');
  });
  // As logos novas são contabilizadas diretamente na fila, após a gravação.
  const link = document.getElementById('open');
  function whatsapp() {
    if (!link.hidden && !document.getElementById('receipt').hidden && link.href.startsWith('https://wa.me/')) {
      contar('whatsapp');
    }
  }
  link.addEventListener('click', whatsapp);
  link.addEventListener('auxclick', e => { if (e.button === 1) whatsapp(); });
})();
