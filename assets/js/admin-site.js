/* Aba "Site" do administrador: textos, fotos, contatos e dados dos ministérios.
   Os campos são descobertos nas próprias páginas (data-texto, data-foto, data-link). */
window.SiteAdmin = (function () {
  "use strict";

  var MINISTERIOS = ["imersao", "arca", "lumi", "mulheres", "louvor", "acao-social"];
  var PAGINAS = ["index.html", "inicio.html"].concat(["ministerios", "agenda", "assista", "oracao", "contribua", "contato"].map(function (n) { return "paginas/" + n + ".html"; }),
    MINISTERIOS.map(function (n) { return "paginas/ministerios/" + n + ".html"; }));
  var NOMES = {
    "contato.endereco": "Endereço", "contato.bairro": "Bairro, cidade e CEP", "contato.email": "E-mail da igreja",
    "contato.grupo": "Link do grupo no WhatsApp", "contato.instagram": "Link do Instagram", "contato.youtube": "Link do YouTube",
    "pix.chave": "Chave PIX", "pix.banco": "Banco", "pix.agencia": "Agência", "pix.conta": "Conta", "pix.cnpj": "CNPJ",
    "pastores.foto": "Foto dos pastores", "sobre.banner": "Faixa no alto do Quem somos"
  };
  var TAGS = { H1: "Título da página", H2: "Título de seção", H3: "Subtítulo" };
  var RAIZ = new URL("../", location.href).href;

  function no(tag, classe, texto) {
    var n = document.createElement(tag);
    if (classe) n.className = classe;
    if (texto) n.textContent = texto;
    return n;
  }
  function grupoDe(chave) {
    if (/^(contato\.(endereco|bairro|email|grupo|instagram|youtube)|pix\.)/.test(chave)) return "contatos";
    return chave === "pastores.foto" ? "sobre" : chave.split(".")[0];
  }
  function nomeDe(c) {
    if (NOMES[c.chave]) return NOMES[c.chave];
    var fim = c.chave.split(".")[1];
    if (fim === "quando") return "Dia e horário";
    if (fim === "quando-obs") return "Observação do horário";
    if (fim === "lider") return "Líder";
    if (c.tipo === "foto") return "Foto " + fim.replace(/\D/g, "");
    return c.rotulo || TAGS[c.tag] || "Texto";
  }
  function grupos() {
    return [["contatos", "Contatos e PIX"], ["sobre", "Quem somos"], ["index", "Página inicial"]].concat(
      MINISTERIOS.map(function (m) { return [m, "Ministério: " + Conta.MINISTERIOS[m]]; }),
      [["ministerios", "Lista de ministérios"], ["agenda", "Agenda"], ["assista", "Assista"], ["oracao", "Oração"], ["contribua", "Contribua"], ["contato", "Contato"]]);
  }

  function descobrir() {
    return Promise.all(PAGINAS.map(function (p) {
      return fetch(RAIZ + p, { cache: "no-cache" }).then(function (r) { return r.ok ? r.text() : ""; });
    })).then(function (htmls) {
      var campos = {}, ordem = [];
      function por(chave, c) {
        if (!campos[chave]) { c.chave = chave; campos[chave] = c; ordem.push(c); }
        return campos[chave];
      }
      htmls.forEach(function (html, i) {
        var doc = new DOMParser().parseFromString(html, "text/html");
        Array.prototype.forEach.call(doc.querySelectorAll("[data-texto], [data-foto], [data-link]"), function (el) {
          if (el.hasAttribute("data-link")) {
            por(el.getAttribute("data-link"), { tipo: "link", padrao: (el.getAttribute("href") || "").replace(/^mailto:/, "") });
          }
          if (el.hasAttribute("data-texto")) {
            var texto = el.textContent.replace(/\s+/g, " ").trim();
            var t = por(el.getAttribute("data-texto"), { tipo: "texto", padrao: texto, tag: el.tagName, rotulo: el.getAttribute("data-rotulo") });
            if (t.tipo === "link") { t.tipo = "texto"; t.padrao = texto; }   // e-mail: o que se escreve é o texto
          }
          if (el.hasAttribute("data-foto")) {
            var src = el.getAttribute("src");
            por(el.getAttribute("data-foto"), { tipo: "foto", padrao: src ? new URL(src, RAIZ + PAGINAS[i]).href : "" });
          }
        });
      });
      return ordem;
    });
  }

  function cartao(c, valores, encolher) {
    var li = no("li"), ficha = no("details", "pessoa cartao"), topo = no("summary"), quem = no("span", "pessoa__quem");
    var titulo = no("b", "", nomeDe(c)), linha = no("span"), forma = no("form", "pessoa__corpo forma-caixa");
    var entrada, previa;
    quem.appendChild(titulo); quem.appendChild(linha); topo.appendChild(quem);

    var caixa = no("label", "campo");
    caixa.appendChild(no("span", "", c.tipo === "foto" ? "Escolher nova foto" : nomeDe(c)));
    if (c.tipo === "foto") {
      previa = no("img", "previa"); previa.alt = "Foto atual"; forma.appendChild(previa);
      entrada = no("input"); entrada.type = "file"; entrada.accept = "image/*";
    } else {
      var longo = c.tipo === "texto" && (c.padrao.length > 60 || /^sobre\.(historia|missao|fe|liderancas)$/.test(c.chave));
      entrada = no(longo ? "textarea" : "input");
      if (longo) entrada.rows = 6; else entrada.type = c.tipo === "link" ? "url" : "text";
      entrada.maxLength = 4000;
      if (c.tipo === "link") entrada.pattern = "https://.*";
    }
    caixa.appendChild(entrada); forma.appendChild(caixa);
    var pe = no("div", "pessoa__pe"), salvar = no("button", "acao acao--sol", "Salvar");
    var original = no("button", "acao acao--linha", "Voltar ao original"), estado = no("p");
    salvar.type = "submit"; original.type = "button"; estado.setAttribute("role", "status");
    pe.appendChild(salvar); pe.appendChild(original); pe.appendChild(estado); forma.appendChild(pe);

    function atual() { return valores[c.chave] !== undefined ? valores[c.chave] : c.padrao; }
    function mostrar() {
      var v = atual();
      linha.textContent = c.tipo === "foto" ? (v ? "Com foto" : "Sem foto") : (v ? (v.length > 70 ? v.slice(0, 67) + "…" : v) : "Vazio: não aparece no site");
      original.hidden = valores[c.chave] === undefined;
      if (previa) { previa.hidden = !v; if (v) previa.src = v; } else entrada.value = v;
    }

    var filtro = "textos?chave=eq." + encodeURIComponent(c.chave);
    function conferir(r) { if (!r || !r.length) throw new Error("O banco não deixou mudar. Saia e entre de novo."); return r; }
    function rodar(botao, passo, feito) {
      botao.disabled = true; estado.textContent = "Salvando…";
      passo().then(function () { mostrar(); estado.textContent = feito; }, function (e) { estado.textContent = e.message; })
        .then(function () { botao.disabled = false; });
    }
    function gravar(valor) {
      var antes = valores[c.chave];
      return (antes === undefined ? Conta.pedir("POST", "textos", { chave: c.chave, valor: valor }) : Conta.pedir("PATCH", filtro, { valor: valor }))
        .then(conferir).then(function () {
          valores[c.chave] = valor;
          if (c.tipo === "foto" && antes) Conta.apagarFoto(antes);
        });
    }
    function voltar() {
      var antes = valores[c.chave];
      return Conta.pedir("DELETE", filtro).then(conferir).then(function () {
        delete valores[c.chave];
        if (c.tipo === "foto") Conta.apagarFoto(antes);
      });
    }
    forma.addEventListener("submit", function (e) {
      e.preventDefault();
      if (c.tipo === "foto") {
        var arquivo = entrada.files[0];
        if (!arquivo) { estado.textContent = "Escolha uma foto primeiro."; return; }
        rodar(salvar, function () { return encolher(arquivo).then(Conta.enviarFoto).then(gravar).then(function () { entrada.value = ""; }); }, "Salvo. Já está no site.");
        return;
      }
      var v = entrada.value.trim();
      if (v === atual()) { estado.textContent = "Nada mudou."; return; }
      if (!v && valores[c.chave] === undefined) { estado.textContent = "Escreva alguma coisa."; return; }
      rodar(salvar, function () { return v ? gravar(v) : voltar(); }, "Salvo. Já está no site.");
    });
    original.onclick = function () { rodar(original, voltar, "Voltou ao original."); };

    ficha.appendChild(topo); ficha.appendChild(forma); li.appendChild(ficha);
    mostrar();
    return li;
  }

  function carregar(encolher) {
    var estado = document.getElementById("site-estado"), lista = document.getElementById("lista-site");
    var qual = document.getElementById("site-grupo");
    estado.textContent = "Carregando…";
    return Promise.all([descobrir(), Conta.pedir("GET", "textos?select=chave,valor")]).then(function (r) {
      var campos = r[0], valores = {};
      r[1].forEach(function (l) { valores[l.chave] = l.valor; });
      qual.textContent = "";
      grupos().forEach(function (g) {
        if (!campos.some(function (c) { return grupoDe(c.chave) === g[0]; })) return;
        var o = no("option", "", g[1]); o.value = g[0]; qual.appendChild(o);
      });
      function desenhar() {
        lista.textContent = "";
        campos.filter(function (c) { return grupoDe(c.chave) === qual.value; })
          .forEach(function (c) { lista.appendChild(cartao(c, valores, encolher)); });
      }
      qual.onchange = desenhar;
      desenhar();
      estado.textContent = "";
    }, function (erro) { estado.textContent = erro.message; throw erro; });
  }

  return { carregar: carregar };
})();
