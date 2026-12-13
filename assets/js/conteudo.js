/* O que o administrador muda em paginas/admin.html (textos, fotos, contatos) é aplicado aqui.
   O que está escrito no HTML é a reserva. Também envia os formulários e registra erros.
   Carrega depois do banco.js e antes do main.js. */
(function () {
  "use strict";

  if (!window.BANCO || !BANCO.url || !window.fetch) return;
  var CACHE = "ibvs-textos";
  var BASE = BANCO.url + "/rest/v1/";
  function todos(seletor) { return Array.prototype.slice.call(document.querySelectorAll(seletor)); }

  function aplicar(m) {
    todos("[data-texto]").forEach(function (el) {
      var v = m[el.getAttribute("data-texto")];
      if (!v) return;
      el.textContent = v;
      el.removeAttribute("data-terceiro-sabado");   // o que o administrador escreveu vale sobre a data calculada
    });
    todos("[data-foto]").forEach(function (el) {
      var v = m[el.getAttribute("data-foto")];
      if (!v || v.indexOf(BANCO.url + "/storage/v1/object/public/cartazes/") !== 0) return;
      el.removeAttribute("srcset");
      el.src = v;
    });
    todos("[data-link]").forEach(function (el) {
      var chave = el.getAttribute("data-link"), v = m[chave];
      if (!v) return;
      if (chave === "contato.email") el.href = "mailto:" + v;
      else if (v.indexOf("https://") === 0) el.href = v;
    });
    // partes que só existem depois de preenchidas (história, liderança, fotos)
    todos("[data-mostrar]").forEach(function (el) {
      el.hidden = !el.getAttribute("data-mostrar").split(" ").some(function (c) { return m[c]; });
    });
    var rua = m["contato.endereco"], bairro = m["contato.bairro"];
    todos("[data-copiar-chave]").forEach(function (el) {
      var chave = el.getAttribute("data-copiar-chave");
      if (chave === "contato.endereco") {
        if (rua) el.setAttribute("data-copiar", rua + (bairro ? ", " + bairro : ""));
      } else if (m[chave]) el.setAttribute("data-copiar", m[chave]);
    });
    // endereço novo: o mapa e as rotas passam a procurar por ele
    if (rua) {
      var q = encodeURIComponent(rua + (bairro ? ", " + bairro : ", Recife/PE"));
      todos('iframe[src*="google.com/maps"]').forEach(function (el) { el.src = "https://www.google.com/maps?q=" + q + "&output=embed"; });
      todos('a[href*="google.com/maps/dir"]').forEach(function (el) { el.href = "https://www.google.com/maps/dir/?api=1&destination=" + q; });
      todos('a[href*="google.com/maps/search"]').forEach(function (el) { el.href = "https://www.google.com/maps/search/?api=1&query=" + q; });
    }
  }

  var guardado = null;
  try { guardado = localStorage.getItem(CACHE); } catch (e) {}
  if (guardado) { try { aplicar(JSON.parse(guardado)); } catch (e) { guardado = null; } }
  fetch(BASE + "textos?select=chave,valor", { headers: { apikey: BANCO.chave } })
    .then(function (r) { return r.ok ? r.json() : Promise.reject(); })
    .then(function (linhas) {
      var m = {};
      linhas.forEach(function (l) { m[l.chave] = l.valor; });
      var texto = JSON.stringify(m);
      if (texto === guardado) return;
      try { localStorage.setItem(CACHE, texto); } catch (e) {}
      aplicar(m);
    }).catch(function () {});   // sem conexão ou sem a tabela: fica o que está na tela

  /* ---- Envio sem precisar de conta (oração, contato, registro de erro) ---- */
  function enviar(tabela, dados) {
    return fetch(BASE + tabela, {
      method: "POST", body: JSON.stringify(dados), keepalive: true,
      headers: { apikey: BANCO.chave, "Content-Type": "application/json", Prefer: "return=minimal" }
    }).then(function (r) {
      if (r.ok) return;
      return r.json().catch(function () { return {}; }).then(function (j) {
        throw new Error(j.code === "P0001" ? j.message : "Não deu para enviar agora.");
      });
    }, function () { throw new Error("Sem conexão. Confira a internet e tente de novo."); });
  }
  window.Site = { enviar: enviar };

  /* ---- Erros no aparelho de quem visita ---- */
  // só no site publicado: no computador de quem programa seria barulho
  var publicado = !/^(localhost|127\.0\.0\.1|\[::1\]|)$/.test(location.hostname) || window.IBVS_REGISTRAR;
  if (!publicado || document.body.getAttribute("data-pagina") === "admin") return;
  var mandados = 0, vistos = {};
  function registrar(mensagem) {
    // nunca vai e-mail nem o que vem depois do endereço (os links de entrada levam chaves)
    mensagem = String(mensagem).replace(/[^\s@]+@[^\s@]+/g, "(e-mail)").replace(/[?#]\S*/g, "").slice(0, 300);
    if (mandados >= 3 || vistos[mensagem]) return;
    vistos[mensagem] = true; mandados++;
    enviar("erros", { pagina: location.pathname.slice(-120), mensagem: mensagem, aparelho: navigator.userAgent.slice(0, 200) }).catch(function () {});
  }
  window.addEventListener("error", function (e) {
    var el = e.target;
    if (el && el.tagName) {
      var url = el.currentSrc || el.src || "";
      if (url.indexOf(location.origin) === 0) registrar("não carregou: " + url.slice(location.origin.length));
    } else if (e.message) registrar(e.message + (e.filename ? " (" + e.filename.split("/").pop() + ", linha " + e.lineno + ")" : ""));
  }, true);
  window.addEventListener("unhandledrejection", function (e) { registrar("promessa sem tratamento: " + ((e.reason && e.reason.message) || e.reason)); });
})();
