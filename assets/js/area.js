/* Área do membro (fase 2) — PROTÓTIPO DE DEMONSTRAÇÃO.
   Tudo é fictício e fica só no aparelho (localStorage). Nada sai daqui.
   Quando houver servidor, só a camada "Dados" (logo abaixo) precisa ser trocada:
   o resto da tela conversa com ela por funções simples. */
(function () {
  "use strict";

  var CHAVE = "ibvs-area-v2";
  var pagina = document.body.getAttribute("data-pagina");

  /* ------------------------------------------------------------------
     Dados de exemplo (inventados)
     ------------------------------------------------------------------ */
  function hojeMenos(dias) {
    var d = new Date(); d.setDate(d.getDate() - dias);
    return d.toISOString().slice(0, 10);
  }

  function semente() {
    return {
      usuarios: [
        { id: "u1", nome: "Marta Souza", email: "marta@exemplo.invalido", papel: "membro", celula: "c1", conv: hojeMenos(365 * 2 + 20), tempo: "1 a 5 anos", idade: 34, bairro: "Dois Unidos", status: "ativo", voluntario: [] },
        { id: "u2", nome: "Carlos Lima", email: "carlos@exemplo.invalido", papel: "lider", celula: "c1", conv: hojeMenos(365 * 6), tempo: "mais de 5 anos", idade: 41, bairro: "Dois Unidos", status: "ativo", voluntario: ["Louvor"] },
        { id: "u3", nome: "Pastor", email: "pastor@exemplo.invalido", papel: "pastor", celula: null, conv: null, tempo: "mais de 5 anos", idade: null, bairro: "", status: "ativo", voluntario: [] },
        { id: "u4", nome: "Ana Paula", email: "ana@exemplo.invalido", papel: "membro", celula: "c1", conv: hojeMenos(40), tempo: "novo convertido", idade: 22, bairro: "Alto José do Pinho", status: "ativo", voluntario: ["Recepção"] },
        { id: "u5", nome: "Jonas Pereira", email: "jonas@exemplo.invalido", papel: "membro", celula: "c2", conv: hojeMenos(365 + 3), tempo: "1 a 5 anos", idade: 28, bairro: "Casa Amarela", status: "ativo", voluntario: [] }
      ],
      celulas: [
        { id: "c1", nome: "Célula Dois Unidos", lider: "u2", dia: "Quinta, 19h30", bairro: "Dois Unidos" },
        { id: "c2", nome: "Célula Casa Amarela", lider: "u2", dia: "Sexta, 19h30", bairro: "Casa Amarela" },
        { id: "c3", nome: "Célula Jovens", lider: "u2", dia: "Sábado, 16h", bairro: "Dois Unidos" }
      ],
      salas: [
        { id: "p-novos", nome: "Novos convertidos", descr: "Primeiros passos na fé, com o pastor." },
        { id: "p-casais", nome: "Casais", descr: "Conversa sobre casamento e família." },
        { id: "p-jovens", nome: "Jovens", descr: "Perguntas da juventude." },
        { id: "voluntarios", nome: "Voluntários e líder", descr: "Avisos e combinados das escalas." }
      ],
      pedidos: [
        { id: "r1", usuario: "u4", sala: "p-novos", motivo: "Quero tirar dúvidas sobre o batismo.", status: "aprovado" }
      ],
      msgs: [
        { sala: "p-novos", autor: "u3", texto: "Que a paz do Senhor esteja com vocês. Podem perguntar à vontade.", quando: Date.now() - 86400000 },
        { sala: "p-novos", autor: "u4", texto: "Pastor, como faço para me preparar para o batismo?", quando: Date.now() - 80000000 },
        { sala: "voluntarios", autor: "u2", texto: "Pessoal, domingo a equipe chega às 9h30 para o ensaio.", quando: Date.now() - 3600000 * 5 }
      ],
      escalas: [
        { id: "e1", ministerio: "Louvor", dia: 0, hora: "10h30", funcao: "Violão", pessoas: ["u2"], confirmou: [] },
        { id: "e2", ministerio: "Recepção", dia: 0, hora: "10h30", funcao: "Portaria", pessoas: ["u4"], confirmou: [] },
        { id: "e3", ministerio: "Recepção", dia: 3, hora: "19h30", funcao: "Portaria", pessoas: ["u4"], confirmou: [] }
      ],
      preferencia: {},
      sessao: null
    };
  }

  /* ------------------------------------------------------------------
     Camada de dados (trocar por servidor na fase real)
     ------------------------------------------------------------------ */
  var Dados = {
    estado: null,
    carregar: function () {
      try { this.estado = JSON.parse(localStorage.getItem(CHAVE)); } catch (e) { this.estado = null; }
      if (!this.estado || !this.estado.usuarios) { this.estado = semente(); this.salvar(); }
      return this.estado;
    },
    salvar: function () { try { localStorage.setItem(CHAVE, JSON.stringify(this.estado)); } catch (e) {} },
    reiniciar: function () { this.estado = semente(); this.salvar(); },
    usuario: function (id) { return this.estado.usuarios.filter(function (u) { return u.id === id; })[0] || null; },
    celula: function (id) { return this.estado.celulas.filter(function (c) { return c.id === id; })[0] || null; },
    atual: function () { return this.estado.sessao ? this.usuario(this.estado.sessao) : null; },
    novoId: function (p) { return p + Date.now().toString(36) + Math.floor(Math.random() * 99); }
  };

  /* ------------------------------------------------------------------
     Utilidades
     ------------------------------------------------------------------ */
  function el(tag, attrs) {
    var n = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      if (k === "texto") n.textContent = attrs[k];
      else if (k === "classe") n.className = attrs[k];
      else if (k.slice(0, 2) === "on") n.addEventListener(k.slice(2), attrs[k]);
      else n.setAttribute(k, attrs[k]);
    });
    for (var i = 2; i < arguments.length; i++) {
      var c = arguments[i];
      if (c == null || c === false) continue;
      n.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
    }
    return n;
  }
  function limpar(n) { while (n.firstChild) n.removeChild(n.firstChild); return n; }
  function primeiroNome(nome) { return String(nome || "").split(" ")[0]; }
  function emailOk(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v); }
  function soDigitos(v) { return String(v || "").replace(/\D/g, ""); }
  function hora(ts) {
    return new Date(ts).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
  }
  function anosDesde(iso) {
    var d = new Date(iso + "T12:00:00"), h = new Date();
    var a = h.getFullYear() - d.getFullYear();
    if (h.getMonth() < d.getMonth() || (h.getMonth() === d.getMonth() && h.getDate() < d.getDate())) a--;
    return a;
  }
  var DIAS = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
  var MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

  function aviso(texto, tipo) {
    var r = document.querySelector(".recado");
    if (!r) return;
    r.textContent = texto;
    r.className = "recado is-visivel recado--" + (tipo || "ok");
  }

  /* ------------------------------------------------------------------
     Conteúdo fixo
     ------------------------------------------------------------------ */
  /* Só versículos já conferidos na NVI e usados no site. */
  var MENSAGENS = [
    { t: "Eu sou a luz do mundo. Quem me segue nunca andará em trevas, mas terá a luz da vida.", r: "João 8:12" },
    { t: "Lâmpada para os meus pés é a tua palavra, e luz para o meu caminho.", r: "Salmos 119:105" },
    { t: "Não andem ansiosos por coisa alguma, mas em tudo, por meio da oração e da súplica, com ação de graças, apresentem os seus pedidos a Deus.", r: "Filipenses 4:6" },
    { t: "Vocês são a luz do mundo.", r: "Mateus 5:14" },
    { t: "Eu, porém, e a minha família serviremos ao Senhor.", r: "Josué 24:15" },
    { t: "Todo ser que respira louve ao Senhor!", r: "Salmos 150:6" },
    { t: "Eu sou a porta; quem entra por mim será salvo.", r: "João 10:9" }
  ];

  var CULTOS = [
    { dia: 0, hora: "10h30", nome: "Culto de domingo" }, { dia: 0, hora: "18h30", nome: "Culto de domingo" },
    { dia: 2, hora: "14h", nome: "Círculo de oração" }, { dia: 3, hora: "19h30", nome: "Culto de quarta" },
    { dia: 6, hora: "06h", nome: "Consagração" }, { dia: 6, hora: "19h30", nome: "Encontro das Redes" }
  ];

  function proximosEncontros(qtd) {
    var lista = [], hoje = new Date();
    for (var i = 0; i < 8 && lista.length < qtd; i++) {
      var d = new Date(hoje); d.setDate(hoje.getDate() + i);
      CULTOS.forEach(function (c) {
        if (c.dia !== d.getDay() || lista.length >= qtd) return;
        var h = parseInt(c.hora, 10), m = parseInt(c.hora.split("h")[1] || "0", 10) || 0;
        var quando = new Date(d); quando.setHours(h, m, 0, 0);
        if (quando > hoje) lista.push({ nome: c.nome, quando: quando, hora: c.hora });
      });
    }
    return lista;
  }

  function acessoSala(u, salaId) {
    if (salaId === "voluntarios") return u.papel !== "membro" || u.voluntario.length > 0;
    if (u.papel === "pastor" || u.papel === "lider") return true;
    return Dados.estado.pedidos.some(function (p) { return p.usuario === u.id && p.sala === salaId && p.status === "aprovado"; });
  }
  function pedidoSala(u, salaId) {
    return Dados.estado.pedidos.filter(function (p) { return p.usuario === u.id && p.sala === salaId; }).pop() || null;
  }

  /* ------------------------------------------------------------------
     Página: entrar
     ------------------------------------------------------------------ */
  function paginaEntrar() {
    var e = Dados.carregar();
    if (e.sessao && Dados.atual()) { location.replace("membro.html"); return; }

    var lista = document.getElementById("personas");
    var rotulo = { membro: "Membro", lider: "Líder de célula", pastor: "Pastor" };
    e.usuarios.filter(function (u) { return ["u1", "u2", "u3", "u4"].indexOf(u.id) > -1; }).forEach(function (u) {
      var extra = u.voluntario.length ? " e voluntário" : "";
      lista.appendChild(el("li", null,
        el("button", { type: "button", classe: "persona", onclick: function () { entrarComo(u.id); } },
          el("b", { texto: u.nome }),
          el("span", { texto: rotulo[u.papel] + extra })
        )));
    });

    var forma = document.getElementById("primeiro-acesso");
    var selCel = forma.querySelector("[name=celula]");
    e.celulas.forEach(function (c) { selCel.appendChild(el("option", { value: c.id, texto: c.nome + " — " + c.dia })); });

    var tempo = forma.querySelector("[name=tempo]"), blocoConv = document.getElementById("bloco-conv");
    tempo.addEventListener("change", function () { blocoConv.hidden = tempo.value !== "novo convertido"; });

    forma.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var f = forma.elements, erro = null;
      if (f.nome.value.trim().length < 3) erro = "Escreva seu nome.";
      else if (!emailOk(f.email.value.trim())) erro = "Escreva um e-mail válido.";
      else if (!f.tempo.value) erro = "Diga há quanto tempo você está na igreja.";
      else if (f.tempo.value === "novo convertido" && !f.conv.value) erro = "Diga a data aproximada da sua conversão.";
      else if (!f.celula.value) erro = "Escolha uma célula.";
      else if (!f.aceito.checked) erro = "Marque a caixa para continuar.";
      if (erro) { aviso(erro, "erro"); return; }
      var novo = {
        id: Dados.novoId("u"), nome: f.nome.value.trim(), email: f.email.value.trim(), papel: "membro",
        celula: f.celula.value, conv: f.tempo.value === "novo convertido" ? f.conv.value : null,
        tempo: f.tempo.value, idade: null, bairro: "", status: "pendente", voluntario: []
      };
      Dados.estado.usuarios.push(novo);
      Dados.estado.sessao = novo.id; Dados.salvar();
      location.href = "membro.html";
    });

    function entrarComo(id) { Dados.estado.sessao = id; Dados.salvar(); location.href = "membro.html"; }
  }

  /* ------------------------------------------------------------------
     Página: membro
     ------------------------------------------------------------------ */
  var raiz, u;

  function paginaMembro() {
    Dados.carregar();
    u = Dados.atual();
    if (!u) { location.replace("entrar.html"); return; }
    raiz = document.getElementById("area");

    var abas = [["inicio", "Início"], ["celula", "Minha célula"], ["pastor", "Pastor"], ["voluntarios", "Voluntários"]];
    if (u.papel !== "membro") abas.push(["lider", u.papel === "pastor" ? "Gestão" : "Líder"]);

    var quem = document.getElementById("quem");
    quem.appendChild(el("span", { texto: u.nome }));
    quem.appendChild(el("button", { type: "button", classe: "area-link", onclick: function () { Dados.estado.sessao = null; Dados.salvar(); location.href = "entrar.html"; }, texto: "Sair" }));
    document.getElementById("reiniciar").addEventListener("click", function () {
      if (window.confirm("Apagar os dados guardados neste aparelho e recomeçar?")) { Dados.reiniciar(); location.href = "entrar.html"; }
    });

    var nav = document.getElementById("abas-area");
    abas.forEach(function (a) {
      nav.appendChild(el("a", { href: "#" + a[0], "data-aba": a[0], texto: a[1] }));
    });
    window.addEventListener("hashchange", desenhar);
    desenhar();
  }

  var telas = {};

  function desenhar() {
    var aba = (location.hash || "#inicio").slice(1);
    if (!telas[aba]) aba = "inicio";
    if (aba === "lider" && u.papel === "membro") aba = "inicio";
    if (aba !== "pastor") salaAberta = null;
    Array.prototype.forEach.call(document.querySelectorAll("#abas-area a"), function (a) {
      if (a.getAttribute("data-aba") === aba) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
    limpar(raiz);
    telas[aba]();
  }
  function redesenhar() { desenhar(); }

  function cartao(titulo, sub) {
    var c = el("section", { classe: "area-cartao" }, el("h2", { texto: titulo }));
    if (sub) c.appendChild(el("p", { classe: "area-cartao__sub", texto: sub }));
    raiz.appendChild(c);
    return c;
  }

  /* ----- Início ----- */
  telas.inicio = function () {
    raiz.appendChild(el("h1", { classe: "area-titulo", texto: "Paz, " + primeiroNome(u.nome) + "!" }));

    if (u.status === "pendente") {
      var c = u.celula ? Dados.celula(u.celula) : null;
      var a = cartao("Quase lá", "Seu pedido para entrar na " + (c ? c.nome : "célula") + " foi enviado. Assim que o líder te acrescentar, você passa a receber a agenda da célula e os lembretes.");
      a.classList.add("area-cartao--destaque");
    }

    var msg = MENSAGENS[Math.floor(Date.now() / 86400000) % MENSAGENS.length];
    var cm = cartao("Mensagem de hoje");
    cm.appendChild(el("blockquote", { classe: "area-versiculo" }, el("p", { texto: "“" + msg.t + "”" }), el("cite", { texto: msg.r })));
    var pref = Dados.estado.preferencia[u.id] || "nenhum";
    var sel = el("select", { id: "canal", "aria-label": "Como receber a mensagem diária" });
    [["nenhum", "Não receber"], ["email", "Por e-mail"], ["notificacao", "Por notificação no celular"]].forEach(function (o) {
      var op = el("option", { value: o[0], texto: o[1] }); if (o[0] === pref) op.selected = true; sel.appendChild(op);
    });
    sel.addEventListener("change", function () {
      Dados.estado.preferencia[u.id] = sel.value; Dados.salvar();
      nota.textContent = sel.value === "nenhum" ? "Combinado, você não vai receber." : "Preferência salva.";
    });
    var nota = el("p", { classe: "area-nota", role: "status" });
    cm.appendChild(el("label", { classe: "area-rotulo", for: "canal", texto: "Como você quer receber" }));
    cm.appendChild(sel); cm.appendChild(nota);

    /* aniversário de conversão no mês */
    var mes = new Date().getMonth(), hoje = new Date().getFullYear();
    var quem = Dados.estado.usuarios.filter(function (x) {
      if (!x.conv || x.status !== "ativo") return false;
      var mesmaCelula = x.celula && x.celula === u.celula;
      if (!(mesmaCelula || x.id === u.id || u.papel !== "membro")) return false;
      var d = new Date(x.conv + "T12:00:00");
      return d.getMonth() === mes && d.getFullYear() < hoje;
    });
    var ca = cartao("Aniversário de conversão em " + MESES[mes]);
    if (!quem.length) ca.appendChild(el("p", { texto: "Ninguém da sua célula faz aniversário de conversão neste mês." }));
    else {
      var ul = el("ul", { classe: "area-lista" });
      quem.forEach(function (x) {
        var d = new Date(x.conv + "T12:00:00");
        ul.appendChild(el("li", null, el("b", { texto: x.nome }), el("span", { texto: " — " + anosDesde(x.conv) + (anosDesde(x.conv) === 1 ? " ano" : " anos") + " com Jesus, dia " + d.getDate() })));
      });
      ca.appendChild(ul);
    }

    var cp = cartao("Próximos encontros", "Os horários dos cultos são os da igreja. A agenda completa está em Agenda.");
    var ul2 = el("ul", { classe: "area-lista" });
    proximosEncontros(4).forEach(function (p) {
      ul2.appendChild(el("li", null, el("b", { texto: DIAS[p.quando.getDay()] + ", " + p.quando.getDate() + " de " + MESES[p.quando.getMonth()] + " às " + p.hora }), el("span", { texto: " — " + p.nome })));
    });
    var cel = u.celula ? Dados.celula(u.celula) : null;
    if (cel && u.status === "ativo") ul2.appendChild(el("li", null, el("b", { texto: cel.dia }), el("span", { texto: " — " + cel.nome })));
    cp.appendChild(ul2);
    cp.appendChild(el("a", { classe: "acao acao--sol", href: "agenda.html", texto: "Abrir a agenda" }));
  };

  /* ----- Minha célula ----- */
  telas.celula = function () {
    raiz.appendChild(el("h1", { classe: "area-titulo", texto: "Minha célula" }));
    var cel = u.celula ? Dados.celula(u.celula) : null;
    if (!cel) { cartao("Sem célula", "Peça ao seu líder para te acrescentar a uma célula."); return; }
    var lider = Dados.usuario(cel.lider);
    var c = cartao(cel.nome, "Reunião: " + cel.dia + ". Líder: " + (lider ? lider.nome : "a definir") + ".");
    if (u.status === "pendente") { c.appendChild(el("p", { texto: "Você ainda está aguardando o líder te acrescentar." })); return; }
    var ul = el("ul", { classe: "area-lista" });
    Dados.estado.usuarios.filter(function (x) { return x.celula === cel.id && x.status === "ativo"; }).forEach(function (x) {
      ul.appendChild(el("li", null, el("b", { texto: x.nome }), el("span", { texto: x.id === cel.lider ? " — líder" : "" })));
    });
    c.appendChild(el("h3", { texto: "Quem está na célula" }));
    c.appendChild(ul);
  };

  /* ----- Pastor ----- */
  var salaAberta = null;
  telas.pastor = function () {
    if (salaAberta) { return desenharChat(salaAberta); }
    raiz.appendChild(el("h1", { classe: "area-titulo", texto: "Conversa com o pastor" }));
    raiz.appendChild(el("p", { classe: "area-intro", texto: "A conversa é dividida em seções. Para entrar, você conta o motivo; o pedido vai para o seu líder, que aprova." }));
    var grade = el("div", { classe: "area-grade" });
    Dados.estado.salas.filter(function (s) { return s.id !== "voluntarios"; }).forEach(function (s) {
      var c = el("section", { classe: "area-cartao" }, el("h2", { texto: s.nome }), el("p", { classe: "area-cartao__sub", texto: s.descr }));
      var ped = pedidoSala(u, s.id);
      if (acessoSala(u, s.id)) {
        c.appendChild(el("button", { type: "button", classe: "acao acao--sol", onclick: function () { salaAberta = s.id; redesenhar(); }, texto: "Abrir conversa" }));
      } else if (ped && ped.status === "pendente") {
        c.appendChild(el("p", { classe: "area-estado", texto: "Pedido enviado. Aguardando o líder." }));
      } else {
        if (ped && ped.status === "recusado") c.appendChild(el("p", { classe: "area-estado area-estado--erro", texto: "O pedido anterior não foi aprovado. Você pode tentar de novo." }));
        var id = "motivo-" + s.id;
        var ta = el("textarea", { id: id, rows: "3", maxlength: "300", placeholder: "Por que você quer participar?" });
        var msg = el("p", { classe: "area-nota", role: "status" });
        c.appendChild(el("label", { classe: "area-rotulo", for: id, texto: "Motivo do pedido" }));
        c.appendChild(ta);
        c.appendChild(el("button", {
          type: "button", classe: "acao acao--sol", onclick: function () {
            if (ta.value.trim().length < 10) { msg.textContent = "Explique o motivo com pelo menos uma frase."; return; }
            Dados.estado.pedidos.push({ id: Dados.novoId("r"), usuario: u.id, sala: s.id, motivo: ta.value.trim(), status: "pendente" });
            Dados.salvar(); redesenhar();
          }, texto: "Pedir para entrar"
        }));
        c.appendChild(msg);
      }
      grade.appendChild(c);
    });
    raiz.appendChild(grade);
  };

  function desenharChat(salaId) {
    var sala = Dados.estado.salas.filter(function (s) { return s.id === salaId; })[0];
    var voltar = el("button", { type: "button", classe: "area-link", onclick: function () { salaAberta = null; redesenhar(); }, texto: "‹ Voltar" });
    raiz.appendChild(voltar);
    raiz.appendChild(el("h1", { classe: "area-titulo", texto: sala.nome }));
    var caixa = el("div", { classe: "chat", role: "log", "aria-live": "polite", tabindex: "0", "aria-label": "Mensagens" });
    function pintar() {
      limpar(caixa);
      var ms = Dados.estado.msgs.filter(function (m) { return m.sala === salaId; });
      if (!ms.length) caixa.appendChild(el("p", { classe: "area-nota", texto: "Ainda não há mensagens. Escreva a primeira." }));
      ms.forEach(function (m) {
        var autor = Dados.usuario(m.autor);
        caixa.appendChild(el("div", { classe: "chat__msg" + (m.autor === u.id ? " chat__msg--minha" : "") },
          el("b", { texto: autor ? autor.nome : "Alguém" }),
          el("p", { texto: m.texto }),
          el("small", { texto: hora(m.quando) })));
      });
      caixa.scrollTop = caixa.scrollHeight;
    }
    raiz.appendChild(caixa); pintar();
    var f = el("form", { classe: "chat__form" });
    var campo = el("input", { type: "text", maxlength: "500", "aria-label": "Sua mensagem", placeholder: "Escreva sua mensagem" });
    f.appendChild(campo);
    f.appendChild(el("button", { type: "submit", classe: "acao acao--sol", texto: "Enviar" }));
    f.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var t = campo.value.trim(); if (!t) return;
      Dados.estado.msgs.push({ sala: salaId, autor: u.id, texto: t, quando: Date.now() });
      Dados.salvar(); campo.value = ""; pintar(); campo.focus();
    });
    raiz.appendChild(f);
    raiz.appendChild(el("p", { classe: "area-nota", texto: "As mensagens ficam só neste aparelho. Para ver o outro lado, saia e entre como outro perfil." }));
  }

  /* ----- Voluntários ----- */
  telas.voluntarios = function () {
    raiz.appendChild(el("h1", { classe: "area-titulo", texto: "Voluntários" }));
    var ehVol = u.voluntario.length > 0 || u.papel !== "membro";
    if (!ehVol) {
      var c0 = cartao("Quer servir?", "Escolha onde você pode ajudar. O líder confirma com você depois.");
      var s = el("select", { "aria-label": "Ministério" });
      ["Louvor", "Recepção", "Mídia", "Lumi (crianças)", "Ação social"].forEach(function (m) { s.appendChild(el("option", { value: m, texto: m })); });
      c0.appendChild(s);
      c0.appendChild(el("button", { type: "button", classe: "acao acao--sol", onclick: function () { u.voluntario.push(s.value); Dados.salvar(); redesenhar(); }, texto: "Quero ser voluntário" }));
      return;
    }
    var c = cartao("Escalas da semana", "Confirme sua presença nos dias em que você estiver escalado.");
    var ul = el("ul", { classe: "area-lista area-lista--escala" });
    var tem = false;
    Dados.estado.escalas.forEach(function (e) {
      var minha = e.pessoas.indexOf(u.id) > -1;
      if (!minha && u.papel === "membro") return;
      tem = true;
      var conf = e.confirmou.indexOf(u.id) > -1;
      var quem = e.pessoas.map(function (id) { var x = Dados.usuario(id); return x ? primeiroNome(x.nome) : ""; }).join(", ");
      var li = el("li", null,
        el("b", { texto: e.ministerio + " · " + e.funcao }),
        el("span", { texto: " — " + DIAS[e.dia] + ", " + e.hora + ". Escalados: " + quem + "." }));
      if (minha) li.appendChild(el("button", {
        type: "button", classe: "acao" + (conf ? "" : " acao--sol"), "aria-pressed": conf ? "true" : "false",
        onclick: function () {
          if (conf) e.confirmou = e.confirmou.filter(function (i) { return i !== u.id; }); else e.confirmou.push(u.id);
          Dados.salvar(); redesenhar();
        }, texto: conf ? "Presença confirmada (desfazer)" : "Confirmar presença"
      }));
      ul.appendChild(li);
    });
    if (!tem) ul.appendChild(el("li", { texto: "Você não está em nenhuma escala por enquanto." }));
    c.appendChild(ul);
    c.appendChild(el("button", { type: "button", classe: "acao", onclick: function () { salaAberta = "voluntarios"; location.hash = "#pastor"; redesenhar(); }, texto: "Conversar com o líder" }));
  };

  /* ----- Líder / Gestão ----- */
  telas.lider = function () {
    raiz.appendChild(el("h1", { classe: "area-titulo", texto: u.papel === "pastor" ? "Gestão" : "Painel do líder" }));
    var minhas = Dados.estado.celulas.filter(function (c) { return u.papel === "pastor" || c.lider === u.id; }).map(function (c) { return c.id; });

    /* quem pediu entrada na célula */
    var pend = Dados.estado.usuarios.filter(function (x) { return x.status === "pendente" && minhas.indexOf(x.celula) > -1; });
    var c1 = cartao("Pedidos para entrar na célula");
    if (!pend.length) c1.appendChild(el("p", { texto: "Nenhum pedido no momento." }));
    pend.forEach(function (x) {
      var cel = Dados.celula(x.celula);
      c1.appendChild(el("div", { classe: "area-linha" },
        el("span", null, el("b", { texto: x.nome }), " quer entrar na " + (cel ? cel.nome : "célula") + " (" + x.tempo + ")."),
        el("button", { type: "button", classe: "acao acao--sol", onclick: function () { x.status = "ativo"; Dados.salvar(); redesenhar(); }, texto: "Acrescentar" }),
        el("button", { type: "button", classe: "acao", onclick: function () { x.celula = null; x.status = "ativo"; Dados.salvar(); redesenhar(); }, texto: "Recusar" })));
    });

    /* pedidos de acesso ao pastor */
    var ped = Dados.estado.pedidos.filter(function (p) {
      var x = Dados.usuario(p.usuario);
      return p.status === "pendente" && x && (u.papel === "pastor" || minhas.indexOf(x.celula) > -1);
    });
    var c2 = cartao("Pedidos para conversar com o pastor", "Leia o motivo e decida.");
    if (!ped.length) c2.appendChild(el("p", { texto: "Nenhum pedido no momento." }));
    ped.forEach(function (p) {
      var x = Dados.usuario(p.usuario), s = Dados.estado.salas.filter(function (z) { return z.id === p.sala; })[0];
      c2.appendChild(el("div", { classe: "area-linha" },
        el("span", null, el("b", { texto: x.nome }), " → " + s.nome + ": “" + p.motivo + "”"),
        el("button", { type: "button", classe: "acao acao--sol", onclick: function () { p.status = "aprovado"; Dados.salvar(); redesenhar(); }, texto: "Aprovar" }),
        el("button", { type: "button", classe: "acao", onclick: function () { p.status = "recusado"; Dados.salvar(); redesenhar(); }, texto: "Recusar" })));
    });

    /* cadastrar membro */
    var c3 = cartao("Cadastrar membro na célula", "Preencha os dados de quem você está acrescentando.");
    c3.appendChild(formularioCadastro(minhas));
  };

  function formularioCadastro(minhas) {
    var f = el("form", { classe: "forma", novalidate: "novalidate" });
    var recado = el("p", { classe: "recado", role: "status" });
    f.appendChild(recado);
    function campo(rotulo, nome, tipo, extra) {
      var id = "cad-" + nome;
      var inp = el("input", Object.assign({ type: tipo || "text", id: id, name: nome }, extra || {}));
      f.appendChild(el("div", { classe: "campo" }, el("label", { for: id, texto: rotulo }), inp));
      return inp;
    }
    campo("Nome completo", "nome", "text", { autocomplete: "off" });
    campo("Idade", "idade", "number", { min: "0", max: "120" });
    campo("Onde mora (bairro)", "bairro");
    campo("Data da conversão (se souber)", "conv", "date");
    var selId = "cad-celula";
    var sel = el("select", { id: selId, name: "celula" });
    Dados.estado.celulas.filter(function (c) { return minhas.indexOf(c.id) > -1; }).forEach(function (c) { sel.appendChild(el("option", { value: c.id, texto: c.nome })); });
    f.appendChild(el("div", { classe: "campo" }, el("label", { for: selId, texto: "Célula" }), sel));

    var cpf = campo("CPF", "cpf", "text", { inputmode: "numeric", maxlength: "14", autocomplete: "off", placeholder: "000.000.000-00" });
    var rg = campo("RG", "rg", "text", { maxlength: "14", autocomplete: "off" });
    f.appendChild(el("div", { classe: "area-lgpd" },
      el("b", { texto: "Aviso de privacidade (LGPD)" }),
      el("p", { texto: "O CPF e o RG servem só para o cadastro de membros da igreja. Quem acessa: o líder da célula e a liderança pastoral. O membro pode pedir para ver, corrigir ou apagar os próprios dados a qualquer momento." }),
      el("p", { classe: "area-aviso-demo", texto: "Por enquanto, só os dois últimos dígitos ficam guardados, mascarados, e apenas neste aparelho." })));
    f.appendChild(el("div", { classe: "campo campo--marcar" }, el("label", null, el("input", { type: "checkbox", name: "consentimento" }), " A pessoa cadastrada concordou com o uso dos dados.")));
    f.appendChild(el("button", { type: "submit", classe: "acao acao--sol", texto: "Cadastrar" }));

    function mascara(v, n) { return v.length > n ? "•".repeat(v.length - n) + v.slice(-n) : v; }
    f.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var nome = f.elements.nome.value.trim(), d = soDigitos(cpf.value), erro = null;
      if (nome.length < 3) erro = "Escreva o nome completo.";
      else if (!f.elements.idade.value || +f.elements.idade.value < 0) erro = "Escreva a idade.";
      else if (!f.elements.bairro.value.trim()) erro = "Escreva o bairro.";
      else if (d.length !== 11) erro = "O CPF precisa ter 11 números.";
      else if (soDigitos(rg.value).length < 5) erro = "Confira o RG.";
      else if (!f.elements.consentimento.checked) erro = "Confirme o consentimento da pessoa.";
      if (erro) { recado.textContent = erro; recado.className = "recado is-visivel recado--erro"; return; }
      Dados.estado.usuarios.push({
        id: Dados.novoId("u"), nome: nome, email: "", papel: "membro", celula: f.elements.celula.value,
        conv: f.elements.conv.value || null, tempo: "", idade: +f.elements.idade.value, bairro: f.elements.bairro.value.trim(),
        cpf: mascara(d, 2), rg: mascara(soDigitos(rg.value), 2), status: "ativo", voluntario: []
      });
      Dados.salvar();
      redesenhar();
      aviso(nome + " foi cadastrado na célula.", "ok");
    });
    return f;
  }

  /* ------------------------------------------------------------------ */
  if (pagina === "entrar") paginaEntrar();
  else if (pagina === "membro") paginaMembro();
})();
