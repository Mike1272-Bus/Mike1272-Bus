/* Score des visiteurs My automation : compte les pages lues et envoie les actions au serveur.
   Rien n'est gardé sur le visiteur tant qu'il n'a pas dit oui au bandeau. */
(function () {
  var URL_SUIVI = 'https://ktqduffqneznbdqsmvvl.supabase.co/functions/v1/suivi';
  var EN = (document.documentElement.lang || '').indexOf('en') === 0;
  var LS = window.localStorage, SS = window.sessionStorage;
  function lire(s, k) { try { return s.getItem(k); } catch (e) { return null; } }
  function ecrire(s, k, v) { try { s.setItem(k, v); } catch (e) {} }

  // Code du lien de l'email (?r=CODE) : gardé le temps de la visite, puis retiré de l'adresse
  var u = new URL(location.href), code = u.searchParams.get('r');
  if (code) { ecrire(SS, 'ma_r', code); u.searchParams.delete('r'); history.replaceState(null, '', u.pathname + u.search + u.hash); }
  code = lire(SS, 'ma_r') || '';
  var ref = document.referrer && document.referrer.indexOf(location.host) < 0 ? document.referrer : '';
  if (ref) ecrire(SS, 'ma_ref', ref); else ref = lire(SS, 'ma_ref') || '';

  var accord = lire(LS, 'ma_accord');
  function vid() {
    var v = lire(LS, 'ma_vid');
    if (!v) {
      var c = 'abcdefghijklmnopqrstuvwxyz0123456789', a = new Uint8Array(24);
      crypto.getRandomValues(a); v = ''; for (var i = 0; i < 24; i++) v += c[a[i] % 36];
      ecrire(LS, 'ma_vid', v);
    }
    return v;
  }
  function appareil() {
    var n = navigator.userAgent;
    if (/iPhone/.test(n)) return 'iPhone';
    if (/iPad/.test(n)) return 'iPad';
    if (/Android/.test(n)) return /Mobile/.test(n) ? 'Android' : 'Tablette Android';
    return 'Ordinateur';
  }
  function envoyer(type, extra) {
    var ok = accord === 'oui';
    var b = { type: type, page: location.pathname, consent: ok, ref: ref, r: code };
    if (ok) { b.vid = vid(); b.appareil = appareil(); try { b.fuseau = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (e) {} }
    if (extra) for (var k in extra) b[k] = extra[k];
    try { fetch(URL_SUIVI, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b), keepalive: true }).catch(function () {}); } catch (e) {}
  }

  // Page vue (toujours comptée ; avec score seulement après le oui)
  envoyer('page');

  // Plus d'une minute sur la page, en la regardant vraiment
  var vu = 0, t0 = document.visibilityState === 'visible' ? Date.now() : 0, fait = false;
  function tic() {
    if (fait) return;
    var total = vu + (t0 ? Date.now() - t0 : 0);
    if (total >= 60000) { fait = true; if (accord === 'oui') envoyer('temps'); }
  }
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible') t0 = Date.now(); else { if (t0) vu += Date.now() - t0; t0 = 0; }
  });
  setInterval(tic, 5000);

  // Actions qui comptent
  var une = {};
  function fois(k, f) { if (une[k]) return; une[k] = 1; f(); }
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href*="wa.me"],a[href*="whatsapp.com"]');
    if (a && accord === 'oui') fois('wa', function () { envoyer('whatsapp'); });
    var s = e.target.closest && e.target.closest('[data-sim] button,.sim button,[data-sim] [role="button"]');
    if (s && accord === 'oui') fois('sim', function () { envoyer('simulation'); });
  }, true);
  document.addEventListener('focusin', function (e) {
    var f = e.target.closest && e.target.closest('form#f,form#lead');
    if (f && accord === 'oui') fois('form', function () { envoyer('formulaire'); });
  });
  document.addEventListener('submit', function (e) {
    var f = e.target; if (!f || (f.id !== 'f' && f.id !== 'lead')) return;
    var val = function (sel) { var x = f.querySelector(sel); return x ? x.value.trim() : ''; };
    var nom = val('[name=nom],[name=name],#f-nom'), wa = val('[name=whatsapp],[type=tel]');
    if (val('[name=piege]')) return;
    if (nom && wa) envoyer('form_envoye', { form: { nom: nom, whatsapp: wa, entreprise: val('[name=entreprise],[name=company]'), metier: val('[name=metier],select') } });
  }, true);

  // Bandeau d'accord
  if (accord) return;
  var css = '.ma-ok{position:fixed;left:16px;right:16px;bottom:16px;z-index:60;max-width:560px;margin:0 auto;background:#fff;color:#12142a;border:1px solid #e3e4f0;border-radius:16px;box-shadow:0 12px 40px rgba(40,50,140,.18);padding:16px 18px;font:400 15px/1.45 "Josefin Sans",system-ui,sans-serif;display:flex;gap:14px;align-items:center;flex-wrap:wrap}'
    + '.ma-ok p{margin:0;flex:1 1 260px}.ma-ok a{color:#2f3fd6}.ma-ok div{display:flex;gap:8px}'
    + '.ma-ok button{font:600 14px "Josefin Sans",system-ui,sans-serif;border-radius:999px;padding:9px 16px;cursor:pointer}'
    + '.ma-ok .o{background:linear-gradient(90deg,#4a5cf5,#3b8cf0);color:#fff;border:0}.ma-ok .n{background:#fff;color:#2f3fd6;border:1px solid #c8cef0}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  var d = document.createElement('div'); d.className = 'ma-ok'; d.setAttribute('role', 'region'); d.setAttribute('aria-label', EN ? 'Cookies' : 'Votre accord');
  d.innerHTML = EN
    ? '<p>We count the pages you read to answer you better. Nothing is sold. <a href="/confidentialite">Learn more</a></p><div><button class="n" type="button">No thanks</button><button class="o" type="button">OK</button></div>'
    : '<p>On compte les pages que vous lisez pour mieux vous répondre. Rien n\'est revendu. <a href="/confidentialite">En savoir plus</a></p><div><button class="n" type="button">Non merci</button><button class="o" type="button">D\'accord</button></div>';
  function fermer(oui) {
    accord = oui ? 'oui' : 'non'; ecrire(LS, 'ma_accord', accord); d.remove();
    if (oui) { envoyer('page'); tic(); }
  }
  d.querySelector('.o').onclick = function () { fermer(true); };
  d.querySelector('.n').onclick = function () { fermer(false); };
  function montrer() { document.body.appendChild(d); }
  if (document.body) montrer(); else document.addEventListener('DOMContentLoaded', montrer);
})();
