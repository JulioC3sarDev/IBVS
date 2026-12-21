/* Conferência técnica do site, para o administrador (aba Problemas de admin.html).
   Só entra aqui o que é defeito de funcionamento: código, arquivo, tela ou banco.
   Pendência de conteúdo (texto, número, evento que falta) não é problema técnico. */
window.Saude = (function () {
  "use strict";

  // páginas abertas de verdade no teste; as de conta ficam de fora (mudam de endereço sozinhas)
  var ABERTAS = ["index.html", "inicio.html"].concat(
    ["ministerios", "agenda", "assista", "oracao", "contribua", "contato"].map(function (n) { return "paginas/" + n + ".html"; }),
    ["imersao", "arca", "lumi", "mulheres", "louvor", "acao-social"].map(function (n) { return "paginas/ministerios/" + n + ".html"; }));
  var PAGINAS = ABERTAS.concat(["404.html", "paginas/entrar.html", "paginas/membro.html", "paginas/admin.html"]);
  var RAIZ = new URL("../", location.href).href;   // admin.html fica em paginas/
  var LARGURA = 390;          // celular
  var PESADO = 400 * 1024;    // imagem acima disto pesa em dados móveis

  // nivel: "problema" (está quebrado), "atencao" (pode dar problema), "ok"
  function achado(nivel, titulo, explicacao, extra) {
    var a = { nivel: nivel, titulo: titulo, explicacao: explicacao };
    for (var k in extra) a[k] = extra[k];
    return a;
  }
  function plural(n, um, varios) { return n + " " + (n === 1 ? um : varios); }
  function curto(url) { return String(url).replace(RAIZ, ""); }
  function texto(caminho) {
    return fetch(RAIZ + caminho, { cache: "no-cache" }).then(function (r) { return r.ok ? r.text() : null; }).catch(function () { return null; });
  }

  function seguranca() {
    var local = /^(localhost|127\.0\.0\.1|\[::1\]|)$/.test(location.hostname);
    return !local && location.protocol !== "https:"
      ? [achado("problema", "O site está sem cadeado (https)", "Senhas não podem trafegar assim. Ligue o https na hospedagem.")] : [];
  }

  /* Abre a página numa moldura do tamanho de um celular e anota o que falha. */
  // o site corta o que sobra para o lado (não arrasta), então procura texto e botão que ficaram cortados
  function cortados(janela) {
    var doc = janela.document, largura = doc.documentElement.clientWidth;
    return Array.prototype.filter.call(doc.querySelectorAll("h1, h2, h3, p, li, button, input, textarea, a"), function (el) {
      var r = el.getBoundingClientRect();
      if (r.width < 2 || r.right <= 0 || (r.right <= largura + 2 && r.left >= -2) || janela.getComputedStyle(el).visibility === "hidden") return false;
      for (var pai = el.parentElement; pai && pai !== doc.body; pai = pai.parentElement)
        if (janela.getComputedStyle(pai).overflowX !== "visible") return false;   // faixa que rola ou enfeite recortado
      return true;
    }).map(function (el) { return (el.textContent || el.name || el.tagName).replace(/\s+/g, " ").trim().slice(0, 40); });
  }

  function abrir(p) {
    return new Promise(function (pronto) {
      var erros = [], quadro = document.createElement("iframe"), fim = false;
      var chave = "__saude" + Math.random().toString(36).slice(2);
      window[chave] = function (e) {
        var el = e.target;
        if (el && el.tagName) {                                   // arquivo que não carregou
          var url = el.currentSrc || el.src || el.href;
          if (url && !/fonts\.(googleapis|gstatic)/.test(url)) erros.push("não carregou: " + curto(url));
        } else {
          var motivo = e.message || (e.reason && (e.reason.message || e.reason)) || "erro sem descrição";
          erros.push("erro de código: " + motivo + (/^https?:/.test(e.filename) ? " (" + curto(e.filename) + ", linha " + e.lineno + ")" : ""));
        }
      };
      var vigia = '<base href="' + RAIZ + p.caminho + '"><script>(function(){var a=parent["' + chave + '"];' +
        'addEventListener("error",a,true);addEventListener("unhandledrejection",a)})()<\/script>';
      function encerrar(travou) {
        if (fim) return;
        fim = true;
        var fora = [];
        try { fora = cortados(quadro.contentWindow); } catch (e) {}
        quadro.remove();
        delete window[chave];
        pronto({ caminho: p.caminho, erros: erros, fora: fora, travou: travou });
      }
      quadro.setAttribute("aria-hidden", "true");
      quadro.tabIndex = -1;
      quadro.style.cssText = "position:fixed;left:-9999px;top:0;width:" + LARGURA + "px;height:800px;border:0;visibility:hidden";
      quadro.onload = function () { setTimeout(function () { encerrar(false); }, 1200); };   // tempo para os scripts e o banco
      quadro.srcdoc = p.html.replace(/<head[^>]*>/i, function (h) { return h + vigia; });
      document.body.appendChild(quadro);
      setTimeout(function () { encerrar(true); }, 12000);
    });
  }
  function funcionamento(paginas) {
    var fila = paginas.filter(function (p) { return p.html && ABERTAS.indexOf(p.caminho) > -1; }), feitas = [];
    function proxima() {
      var p = fila.shift();
      return p ? abrir(p).then(function (r) { feitas.push(r); return proxima(); }) : null;
    }
    return Promise.all([proxima(), proxima(), proxima()]).then(function () {
      var erros = [], largas = [], lentas = [];
      feitas.forEach(function (f) {
        var nome = f.caminho.replace("paginas/", "");
        f.erros.filter(function (e, i) { return f.erros.indexOf(e) === i; }).forEach(function (e) { erros.push(nome + ": " + e); });
        if (f.fora.length) largas.push(nome + ": " + f.fora[0]);
        if (f.travou) lentas.push(nome);
      });
      var a = [];
      if (erros.length) a.push(achado("problema", plural(erros.length, "falha ao abrir as páginas", "falhas ao abrir as páginas"), "Alguma parte da página não funciona ou não aparece.", { itens: erros }));
      if (largas.length) a.push(achado("problema", "Conteúdo cortado na tela do celular", "Algo está mais largo que a tela e some na lateral.", { itens: largas }));
      if (lentas.length) a.push(achado("atencao", "Página que demora demais para abrir", "Passou de 12 segundos.", { itens: lentas }));
      return a.length ? a : [achado("ok", "As páginas abrem sem erro", "Abertas " + feitas.length + " páginas em tela de celular.")];
    });
  }

  // links, imagens, scripts e estilos do próprio site que não abrem, e âncoras que não existem
  function arquivos(paginas) {
    var usados = {}, docs = {}, ancoras = [], imagens = {};
    paginas.forEach(function (p) {
      if (p.html) docs[new URL(RAIZ + p.caminho).pathname] = { doc: new DOMParser().parseFromString(p.html, "text/html"), caminho: p.caminho };
    });
    Object.keys(docs).forEach(function (k) {
      var d = docs[k];
      Array.prototype.forEach.call(d.doc.querySelectorAll("a[href], img[src], script[src], link[rel=stylesheet][href], link[rel=icon][href]"), function (el) {
        var alvo = el.getAttribute("href") || el.getAttribute("src");
        if (!alvo || /^(mailto:|tel:|data:|javascript:)/.test(alvo) || alvo === "#") return;
        var url = new URL(alvo, RAIZ + d.caminho);
        if (url.origin !== location.origin) return;
        usados[url.origin + url.pathname] = d.caminho;
        if (el.tagName === "IMG") imagens[url.origin + url.pathname] = d.caminho;
        var destino = docs[url.pathname];
        // as abas do membro e do administrador usam # sem um elemento de destino próprio
        if (el.tagName === "A" && url.hash && destino && !/(admin|membro)\.html$/.test(destino.caminho) && !destino.doc.getElementById(decodeURIComponent(url.hash.slice(1))))
          ancoras.push(d.caminho.replace("paginas/", "") + ": o link " + alvo + " não leva a lugar nenhum");
      });
    });
    var pesadas = [];
    return Promise.all(Object.keys(usados).map(function (u) {
      return fetch(u, { method: "HEAD", cache: "no-cache" }).then(function (r) {
        var tamanho = +r.headers.get("content-length");
        if (r.ok && imagens[u] && tamanho > PESADO) pesadas.push(curto(u) + " (" + Math.round(tamanho / 1024) + " KB, em " + imagens[u].replace("paginas/", "") + ")");
        return r.ok ? null : u;
      }).catch(function () { return u; });
    })).then(function (r) {
      var quebrados = r.filter(Boolean).map(function (u) { return curto(u) + " (usado em " + usados[u] + ")"; });
      var semPagina = paginas.filter(function (p) { return !p.html; }).map(function (p) { return "página " + p.caminho; });
      quebrados = semPagina.concat(quebrados, ancoras);
      var a = [quebrados.length
        ? achado("problema", plural(quebrados.length, "arquivo ou link quebrado", "arquivos ou links quebrados"), "Quem tocar neles vai dar em nada.", { itens: quebrados })
        : achado("ok", "Nenhum link ou imagem quebrada", "Conferidas " + paginas.length + " páginas.")];
      if (pesadas.length) a.push(achado("atencao", plural(pesadas.length, "imagem pesada", "imagens pesadas"), "Demora a abrir e gasta os dados de quem está no celular.", { itens: pesadas }));
      return a;
    });
  }

  function arquivosDeDados() {
    return Promise.all(["dados/novidades.json", "dados/videos.json", "dados/aovivo.json"].map(function (c) {
      return texto(c).then(function (t) {
        try { return { caminho: c, dado: JSON.parse(t) }; } catch (e) { return { caminho: c }; }
      });
    })).then(function (r) {
      var ruins = r.filter(function (x) { return !x.dado; }).map(function (x) { return x.caminho; });
      var a = ruins.length ? [achado("problema", "Arquivo de dados com defeito", "A parte do site que usa este arquivo fica vazia.", { itens: ruins })] : [];
      // a atualização automática só é cobrada depois que começou a funcionar
      var n = r[0].dado;
      if (n && (n.itens || []).some(function (i) { return !i.semente; })) {
        var dias = Math.floor((Date.now() - new Date(n.atualizado + "T12:00:00")) / 86400000);
        if (dias > 3) a.push(achado("problema", "A busca no Instagram parou há " + dias + " dias", "A atualização automática está falhando."));
      }
      return a;
    });
  }

  /* ---- Banco ---- */
  function banco() {
    var ontem = new Date(Date.now() - 86400000);
    ontem = ontem.getFullYear() + "-" + ("0" + (ontem.getMonth() + 1)).slice(-2) + "-" + ("0" + ontem.getDate()).slice(-2);
    var inicio = Date.now(), falhas = [];
    function pedir(nome, caminho) {
      return Conta.pedir("GET", caminho).catch(function (erro) { falhas.push(nome + ": " + erro.message); return null; });
    }
    return Promise.all([
      pedir("Contas e pessoas", "perfis?select=id,ministerios&limit=1"),
      pedir("Cultos da semana", "encontros?select=id&limit=1"),
      pedir("Eventos", "eventos?select=data,fim"),
      pedir("Avisos", "avisos?select=titulo,imagem"),
      pedir("Registro de erros", "erros?select=pagina,mensagem,criado&order=criado.desc&limit=200"),
      pedir("Mensagens", "mensagens?select=id&limit=1"),
      fetch(window.BANCO.url + "/auth/v1/health", { headers: { apikey: window.BANCO.chave } })
        .then(function (r) { if (!r.ok) falhas.push("Entrar e criar conta: o serviço respondeu " + r.status); })
        .catch(function () { falhas.push("Entrar e criar conta: o serviço não responde"); })
    ]).then(function (r) {
      var demora = (Date.now() - inicio) / 1000, a = [];
      if (falhas.length) a.push(achado("problema", "O banco está com falha", "O que depende dele não funciona agora.", { itens: falhas }));
      else if (demora > 4) a.push(achado("atencao", "O banco está lento", "Levou " + Math.round(demora) + " segundos para responder."));
      else a.push(achado("ok", "Banco e entrada de contas respondendo", ""));
      if ((r[2] || []).some(function (e) { return (e.fim || e.data) < ontem; }))
        a.push(achado("problema", "A limpeza automática de eventos não rodou", "Há evento vencido guardado há mais de um dia.", { aba: "agenda" }));
      // o que quebrou no aparelho de quem visitou, na última semana, sem repetir
      var semana = Date.now() - 7 * 86400000, vistos = {};
      (r[4] || []).forEach(function (e) {
        if (new Date(e.criado) < semana) return;
        var chave = e.pagina + ": " + e.mensagem;
        vistos[chave] = (vistos[chave] || 0) + 1;
      });
      var erros = Object.keys(vistos).map(function (k) { return k + (vistos[k] > 1 ? " (" + vistos[k] + " vezes)" : ""); });
      if (erros.length) a.push(achado("problema", "Erros no aparelho de quem visitou", "Dos últimos 7 dias.", { itens: erros }));
      return Promise.all((r[3] || []).filter(function (x) { return x.imagem; }).map(function (x) {
        return fetch(x.imagem, { method: "HEAD" }).then(function (y) { return y.ok ? null : x.titulo; }).catch(function () { return x.titulo; });
      })).then(function (ruins) {
        ruins = ruins.filter(Boolean);
        if (ruins.length) a.push(achado("problema", "Cartaz de aviso que não abre", "Envie a imagem de novo.", { itens: ruins, aba: "avisos" }));
        return a;
      });
    });
  }

  return {
    conferir: function () {
      return Promise.all(PAGINAS.map(function (c) { return texto(c).then(function (h) { return { caminho: c, html: h }; }); }))
        .then(function (paginas) {
          return Promise.all([seguranca(), funcionamento(paginas), arquivos(paginas), banco(), arquivosDeDados()]);
        }).then(function (r) {
          var ordem = { problema: 0, atencao: 1, ok: 2 };
          return [].concat.apply([], r).sort(function (a, b) { return ordem[a.nivel] - ordem[b.nivel]; });
        });
    }
  };
})();
