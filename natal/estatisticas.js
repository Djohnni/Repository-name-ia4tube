'use strict';
(() => {
  if (!['https://ia4tube.com','https://www.ia4tube.com'].includes(location.origin) ||
      !/^\/natal(?:\/(?:index\.html)?)?$/.test(location.pathname)) return;

  const id = 'G-GZY3MLZX6R';
  const chave = 'ia4tube.natal.analytics.v1';
  const duracao = 180 * 86400;
  const desligar = 'ga-disable-' + id;
  const el = nome => document.getElementById(nome);
  const video = el('movie');
  const negado = {ad_storage:'denied', ad_user_data:'denied', ad_personalization:'denied', analytics_storage:'denied'};
  const contexto = {page_location:'https://ia4tube.com/natal/', page_referrer:'', page_title:'Natal com sua marca | iA4tube'};
  // Enviar só categorias conhecidas, nunca parâmetros livres, identificadores ou URLs externas.
  const redes = {instagram:'instagram',ig:'instagram',fb:'facebook',facebook:'facebook',whatsapp:'whatsapp',wa:'whatsapp'};
  const origem = (new URLSearchParams(location.search).get('utm_source') || '').toLowerCase();
  let rede = Object.hasOwn(redes, origem) ? redes[origem] : '';
  if (!rede && /Instagram/i.test(navigator.userAgent)) rede = 'instagram';
  if (!rede && document.referrer) {
    try {
      const host = new URL(document.referrer).hostname;
      rede = ['instagram','facebook','whatsapp'].find(s => host === s+'.com' || host.endsWith('.'+s+'.com')) || '';
      if (!rede && /^(www\.)?google\.com(\.br)?$/.test(host)) contexto.page_referrer='https://www.google.com/';
    } catch { /* sem origem reconhecida */ }
  }
  if (rede) {
    contexto.campaign_source = rede;
    contexto.campaign_medium = /^(paid_social|cpc|paid)$/i.test(new URLSearchParams(location.search).get('utm_medium')) ? 'paid_social' : 'social';
  }
  let ativo = false, iniciado = false;
  const feitos = new Set();
  window[desligar] = true;
  function tag() { window.dataLayer.push(arguments); }
  function registrar(nome, unico = false) {
    if (!ativo || window[desligar] || (unico && feitos.has(nome))) return;
    if (unico) feitos.add(nome);
    tag('event', nome, {...contexto,send_to:id});
  }
  function habilitar() {
    if (ativo) return;
    window[desligar] = false;
    window.dataLayer = window.dataLayer || [];
    if (!iniciado) tag('consent','default',negado);
    tag('consent','update',{...negado,analytics_storage:'granted'});
    if (!iniciado) {
      tag('set','ads_data_redaction',true);
      tag('set','url_passthrough',false);
      tag('js',new Date());
      tag('config',id,{...contexto,send_page_view:false,allow_google_signals:false,
        allow_ad_personalization_signals:false,cookie_prefix:'ia4tube_natal',
        cookie_domain:'ia4tube.com',cookie_path:'/natal',cookie_expires:duracao,cookie_update:false});
      const script = document.createElement('script');
      script.async = true;
      script.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
      document.head.append(script);
      iniciado = true;
    }
    ativo = true;
    registrar('page_view',true);
    registrar('natal_01_visita',true);
    if (!el('receipt').hidden) registrar('natal_retorno',true);
    if (!video.paused && !video.ended) inicioVideo();
  }
  function desativar() {
    window[desligar] = true;
    ativo = false;
    if (iniciado) tag('consent','update',negado);
    try {
      for (const item of document.cookie.split(';')) {
        const nome = item.split('=')[0].trim();
        if (!/^ia4tube_natal_ga(?:_|$)/.test(nome)) continue;
        document.cookie = nome+'=; Max-Age=0; Path=/natal; Domain=ia4tube.com; Secure; SameSite=Lax';
      }
    } catch { /* o navegador pode bloquear cookies */ }
  }

  // Cada etapa de sucesso é emitida uma vez por pedido, inclusive se a rede repetir um POST.
  const etapas = ['02_logo_escolhida','03_envio_iniciado','04_logo_recebida','05_whatsapp'];
  for (const nome of [...etapas,'erro_logo','erro_envio','sem_logo','aguardou_fila','erro_rede']) {
    document.addEventListener('natal:'+nome, () => registrar('natal_'+nome, etapas.includes(nome)));
  }
  el('file').addEventListener('click', () => registrar('natal_abriu_seletor',true));
  el('open').addEventListener('click', () => registrar('natal_05_whatsapp',true));
  el('ajuda').addEventListener('toggle', () => {
    if (el('ajuda').open) registrar('natal_ajuda_whatsapp',true);
  });
  el('reset').addEventListener('click', () => {
    registrar('natal_novo_pedido');
    for (const nome of [...etapas,'abriu_seletor','ajuda_whatsapp']) feitos.delete('natal_'+nome);
  });

  // Contabilizar intervalos reproduzidos. Arrastar a barra até o fim não equivale a ver tudo.
  const vistos = [];
  let inicio = null;
  function inicioVideo() {
    if (!ativo) return;
    registrar('natal_video_inicio',true);
    inicio = video.currentTime;
  }
  function progresso() {
    if (!ativo || video.seeking || inicio === null || !Number.isFinite(video.duration) || video.duration <= 0) return;
    const fim = video.currentTime;
    if (fim <= inicio) return;
    vistos.push([inicio,fim]);
    inicio = fim;
    vistos.sort((a,b)=>a[0]-b[0]);
    for (let i=vistos.length-1;i>0;i--) {
      const a=vistos[i-1], b=vistos[i];
      if (a[1] >= b[0]) {
        a[1]=Math.max(a[1],b[1]);
        vistos.splice(i,1);
      }
    }
    const total = vistos.reduce((s,[de,ate]) => s+ate-de,0);
    for (const n of [25,50,75]) {
      if (total >= video.duration*n/100) registrar('natal_video_'+n,true);
    }
    if (video.ended && total >= .98*video.duration) registrar('natal_video_completo',true);
  }
  video.addEventListener('playing',inicioVideo);
  video.addEventListener('seeking',()=>{ inicio=null; });
  video.addEventListener('seeked',()=>{ if (ativo && !video.paused) inicio=video.currentTime; });
  for (const evento of ['timeupdate','pause','ended']) video.addEventListener(evento,progresso);

  if (navigator.globalPrivacyControl || navigator.doNotTrack === '1') { desativar(); return; }
  function mostrar(escolher) {
    el('permissao').hidden = !escolher;
    el('ajustar').hidden = escolher;
  }
  function escolher(aceita) {
    try { localStorage.setItem(chave,JSON.stringify({aceita,ate:Date.now()+duracao*1000})); } catch {}
    mostrar(false);
    if (aceita) habilitar(); else desativar();
  }
  el('permitir').onclick = () => escolher(true);
  el('recusar').onclick = () => escolher(false);
  el('ajustar').onclick = () => { mostrar(true); el('recusar').focus({preventScroll:true}); };
  let salvo;
  try { salvo=JSON.parse(localStorage.getItem(chave)); } catch {}
  const valido = salvo?.ate > Date.now() && typeof salvo.aceita === 'boolean';
  el('preferencias').hidden = false;
  mostrar(!valido);
  if (valido && salvo.aceita) habilitar(); else desativar();
})();
