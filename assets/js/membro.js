/* Área do membro: célula, servir, falar com o pastor e as ferramentas da liderança.
   Carrega depois do area.js. O que cada um pode ver ou mandar é decidido pelo banco. */
(function () {
  "use strict";

  var sessao = Conta.usuario();
  if (!sessao) return;
  var DIAS = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
  var lidera = (!!sessao.papel && sessao.papel !== "membro") || !!sessao.lideraCelula;
  var pastoreia = sessao.papel === "pastor" || sessao.papel === "admin";

  function porId(id) { return document.getElementById(id); }
  function no(tag, classe, texto) {
    var n = document.createElement(tag);
    if (classe) n.className = classe;
    if (texto) n.textContent = texto;
    return n;
  }
  function quandoE(c) { return DIAS[c.dia] + (c.hora ? ", " + c.hora.slice(0, 5).replace(":00", "h").replace(":", "h") : ""); }
  function hojeMais(dias) {
    var d = new Date(Date.now() + dias * 86400000);
    return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2);
  }
  function mandar(dados) {
    return Conta.pedir("POST", "mensagens", dados).then(function (r) {
      if (!r || !r.length) throw new Error("O banco não aceitou. Saia e entre de novo.");
    });
  }
  // formulário de um envio só: trava o botão, diz o que aconteceu e limpa quando dá certo
  function aoEnviar(forma, montar, feito) {
    var estado = forma.querySelector("[role=status]"), botao = forma.querySelector("[type=submit]");
    forma.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!forma.checkValidity()) { forma.reportValidity(); return; }
      botao.disabled = true; estado.textContent = "Enviando…";
      Promise.resolve().then(function () { return montar(forma.elements); })
        .then(function () { forma.reset(); estado.textContent = feito; }, function (erro) { estado.textContent = erro.message; })
        .then(function () { botao.disabled = false; });
    });
  }

  /* ---- Minha agenda: os dias de célula e os dias em que a pessoa serve ---- */
  function iso(d) { return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  function horaCurta(h) { return h ? h.slice(0, 5).replace(":00", "h").replace(":", "h") : ""; }
  // item de lista com o dia em destaque
  function linhaDia(d, titulo, detalhe) {
    var li = no("li"), dia = no("b", "", String(d.getDate())), texto = no("div");
    // de outro mês, mostra o mês no lugar do dia da semana: "1" sozinho não diz se é janeiro
    dia.appendChild(no("small", "", d.getMonth() === new Date().getMonth() ? DIAS[d.getDay()].slice(0, 3)
      : d.toLocaleDateString("pt-BR", { month: "short" }).replace(".", "")));
    texto.appendChild(no("p", "", titulo));
    if (detalhe) texto.appendChild(no("p", "painel__email", detalhe));
    li.appendChild(dia); li.appendChild(texto);
    return li;
  }
  var hoje = new Date(); hoje.setHours(0, 0, 0, 0);
  var cal = { visto: new Date(hoje.getFullYear(), hoje.getMonth(), 1), escolhido: null, celulas: [], escala: [] };
  function diaDoCalendario(d) {
    var chave = iso(d), itens = [];
    cal.escala.forEach(function (e) {
      if (e.data === chave) itens.push({ serve: true, titulo: "Você serve: " + (Conta.MINISTERIOS[e.ministerio] || e.ministerio), detalhe: horaCurta(e.hora) });
    });
    // a célula se repete toda semana; só dali de hoje em diante, para não encher o que já passou
    if (d >= hoje) cal.celulas.forEach(function (c) {
      if (c.dia === d.getDay()) itens.push({ titulo: "Célula " + c.nome, detalhe: [horaCurta(c.hora), c.local || c.bairro].filter(Boolean).join(", ") });
    });
    return itens;
  }
  function desenharCalendario() {
    var grade = porId("cal-grade"), lista = porId("cal-lista"), ano = cal.visto.getFullYear(), mes = cal.visto.getMonth();
    porId("cal-mes").textContent = cal.visto.toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
    grade.textContent = "";
    for (var v = 0; v < cal.visto.getDay(); v++) grade.appendChild(no("span"));
    var total = new Date(ano, mes + 1, 0).getDate();
    for (var n = 1; n <= total; n++) (function (d) {
      var itens = diaDoCalendario(d), serve = itens.some(function (i) { return i.serve; }), celula = itens.some(function (i) { return !i.serve; });
      var b = no("button", "cal__dia" + (serve ? " cal__dia--serve" : "") + (celula ? " cal__dia--celula" : "") +
        (+d === +hoje ? " cal__dia--hoje" : "") + (d < hoje ? " cal__dia--passou" : ""));
      b.type = "button";
      b.appendChild(no("span", "", String(d.getDate())));
      b.setAttribute("aria-label", d.getDate() + (serve ? ", você serve" : "") + (celula ? ", célula" : ""));
      b.setAttribute("aria-pressed", cal.escolhido && +cal.escolhido === +d ? "true" : "false");
      // tocar de novo no mesmo dia volta para os próximos
      b.onclick = function () { cal.escolhido = cal.escolhido && +cal.escolhido === +d ? null : d; desenharCalendario(); };
      grade.appendChild(b);
    })(new Date(ano, mes, n));

    lista.textContent = "";
    var dias = [];
    if (cal.escolhido) dias = [cal.escolhido];
    else for (var k = 0; k < 60; k++) dias.push(new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() + k));
    var feitos = 0;
    dias.forEach(function (d) {
      diaDoCalendario(d).forEach(function (i) {
        if (feitos++ < 5 || cal.escolhido) lista.appendChild(linhaDia(d, i.titulo, i.detalhe));
      });
    });
    porId("cal-titulo").textContent = cal.escolhido
      ? cal.escolhido.toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" }) : "Seus próximos dias";
    if (!feitos) lista.appendChild(no("li", "", cal.escolhido ? "Nada seu neste dia."
      : "Nada marcado ainda. Quando você estiver numa célula ou numa escala, os dias aparecem aqui."));
  }
  function carregarAgenda() {
    var nada = function () { return []; };
    Promise.all([
      Conta.rpc("celulas_onde_estou").catch(nada), Conta.rpc("minhas_celulas").catch(nada),
      Conta.pedir("GET", "escalas?select=*&usuario=eq." + encodeURIComponent(sessao.id) + "&data=gte." + iso(new Date(hoje.getFullYear(), hoje.getMonth(), 1)) + "&order=data").catch(nada)
    ]).then(function (r) {
      var ids = r[0] || [];
      cal.celulas = (r[1] || []).filter(function (c) { return ids.indexOf(c.id) > -1; });
      cal.escala = r[2] || [];
      desenharCalendario();
    });
  }
  function agendaPessoal() {
    [["cal-ant", -1], ["cal-prox", 1]].forEach(function (p) {
      porId(p[0]).onclick = function () {
        cal.visto = new Date(cal.visto.getFullYear(), cal.visto.getMonth() + p[1], 1); cal.escolhido = null; desenharCalendario();
      };
    });
    desenharCalendario();
    carregarAgenda();
  }

  /* ---- Escala: quem serve em cada dia (líder de ministério e pastor) ---- */
  function escala(aba) {
    var forma = porId("forma-escala"), qual = forma.elements.ministerio, equipe = porId("escala-equipe");
    var estado = forma.querySelector("[role=status]"), botao = forma.querySelector("[type=submit]"), lista = porId("escala-lista");
    var gente = [], marcadas = [];
    function nomeDe(id) { var p = gente.filter(function (x) { return x.id === id; })[0]; return p ? p.nome : "(saiu do ministério)"; }
    function marcar() {
      var no_dia = marcadas.filter(function (e) { return e.data === forma.elements.data.value; });
      Array.prototype.forEach.call(equipe.querySelectorAll("input"), function (i) {
        i.checked = no_dia.some(function (e) { return e.usuario === i.value; });
      });
      if (no_dia.length && no_dia[0].hora) forma.elements.hora.value = no_dia[0].hora.slice(0, 5);
    }
    function listar() {
      return Conta.pedir("GET", "escalas?select=*&ministerio=eq." + qual.value + "&data=gte." + iso(hoje) + "&order=data").then(function (r) {
        marcadas = r;
        lista.textContent = "";
        r.map(function (e) { return e.data; }).filter(function (d, i, todas) { return todas.indexOf(d) === i; }).forEach(function (data) {
          var doDia = r.filter(function (e) { return e.data === data; });
          var li = linhaDia(new Date(data + "T00:00:00"), doDia.map(function (e) { return nomeDe(e.usuario); }).join(", "),
            [data.split("-").reverse().slice(0, 2).join("/"), horaCurta(doDia[0].hora)].filter(Boolean).join(", "));
          var mudar = no("button", "area-link", "Mudar");
          mudar.type = "button";
          mudar.onclick = function () { forma.elements.data.value = data; marcar(); forma.scrollIntoView({ behavior: "smooth" }); };
          li.appendChild(mudar); lista.appendChild(li);
        });
        marcar();
      });
    }
    function trocar() {
      equipe.textContent = "";
      var doMinisterio = gente.filter(function (p) { return p.ministerio === qual.value; });
      doMinisterio.forEach(function (p) {
        var l = no("label", "escolher-um"), i = no("input");
        i.type = "checkbox"; i.value = p.id;
        l.appendChild(i); l.appendChild(no("span", "", p.nome)); equipe.appendChild(l);
      });
      if (!doMinisterio.length) equipe.appendChild(no("p", "painel__email", "Ninguém marcado neste ministério ainda."));
      listar().catch(function (erro) { estado.textContent = erro.message; });
    }
    Conta.rpc("equipe_ministerios").then(function (r) {
      gente = r || [];
      var meus = pastoreia ? Object.keys(Conta.MINISTERIOS)
        : (sessao.ministerios || []).filter(function (m) { return Conta.MINISTERIOS.hasOwnProperty(m); });
      if (!meus.length) return;
      meus.forEach(function (m) { var op = no("option", "", Conta.MINISTERIOS[m]); op.value = m; qual.appendChild(op); });
      forma.elements.data.min = iso(hoje);
      aba.hidden = false;
      trocar();
    }).catch(function () {});
    qual.onchange = function () { estado.textContent = ""; trocar(); };
    forma.elements.data.onchange = function () { estado.textContent = ""; marcar(); };
    forma.addEventListener("submit", function (e) {
      e.preventDefault();
      var data = forma.elements.data.value, hora = forma.elements.hora.value || null;
      if (!data) { forma.reportValidity(); return; }
      var quem = Array.prototype.map.call(equipe.querySelectorAll("input:checked"), function (i) { return i.value; });
      botao.disabled = true; estado.textContent = "Salvando…";
      // o dia é regravado inteiro (desmarcar alguém tira da escala), numa transação só
      Conta.rpc("salvar_escala", { p_ministerio: qual.value, p_data: data, p_hora: hora, p_usuarios: quem })
        .then(listar).then(function () {
        estado.textContent = quem.length ? "Escala salva. Cada um vê o dia na própria agenda." : "Dia sem ninguém na escala.";
        carregarAgenda();
      }, function (erro) { estado.textContent = erro.message; }).then(function () { botao.disabled = false; });
    });
  }

  /* ---- Célula ---- */
  function fichaCelula(c) {
    var caixa = no("div", "cartao");
    caixa.appendChild(no("h2", "", c.nome));
    caixa.appendChild(no("p", "", quandoE(c) + (c.bairro ? ", " + c.bairro : "")));
    if (c.local) caixa.appendChild(no("p", "", c.local));
    caixa.appendChild(no("p", "painel__email", c.sou_lider ? "Você lidera esta célula." : c.lider ? "Líder: " + c.lider : "Líder ainda não definido."));
    if (c.membros) listaNomes(caixa, c.membros);
    return caixa;
  }
  function listaNomes(caixa, nomes) {
    caixa.appendChild(no("h3", "", nomes.length === 1 ? "1 participante" : nomes.length + " participantes"));
    var ul = no("ul", "painel__lista painel__lista--nomes");
    nomes.forEach(function (n) { ul.appendChild(no("li", "", n || "(sem nome)")); });
    caixa.appendChild(ul);
  }
  // c vazio: ainda não há célula cadastrada, o pedido vai para o pastor
  function pedirCelula(botao, c, estado) {
    var nome = c ? c.nome : "";
    botao.disabled = true; estado.textContent = "Enviando…";
    mandar({ tipo: "celula", celula: c ? c.id : null, assunto: nome.slice(0, 80), texto: nome ? "Quero participar da célula " + nome + "." : "Quero participar de uma célula." })
      .then(function () { estado.textContent = "Pedido enviado. Alguém vai falar com você."; },
        function (erro) { botao.disabled = false; estado.textContent = erro.message; });
  }
  function escolherCelula(alvo, abertas) {
    var caixa = no("div", "cartao"), estado = no("p", "painel__estado");
    estado.setAttribute("role", "status");
    caixa.appendChild(no("h2", "", "Célula"));
    caixa.appendChild(no("p", "", abertas.length ? "Você ainda não está em uma célula. Escolha uma e peça para participar."
      : "Você ainda não está em uma célula. Peça para participar e a igreja fala com você."));
    var opcoes = abertas.length ? abertas : [null];
    opcoes.forEach(function (c) {
      var linha = no("div", "celula-aberta");
      if (c) linha.appendChild(no("p", "", c.nome + ": " + quandoE(c) + (c.bairro ? ", " + c.bairro : "")));
      var b = no("button", "acao acao--linha", "Quero participar");
      b.type = "button";
      b.onclick = function () { pedirCelula(b, c, estado); };
      linha.appendChild(b); caixa.appendChild(linha);
    });
    caixa.appendChild(estado);
    alvo.appendChild(caixa);
  }
  // o próximo dia de encontro: hoje vale até duas horas depois de começar
  function proximoEncontro(c) {
    var agora = new Date(), h = (c.hora || "23:59").split(":");
    var d = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate() + (c.dia - agora.getDay() + 7) % 7, +h[0] + 2, +h[1]);
    if (d < agora) d.setDate(d.getDate() + 7);
    d.setHours(0, 0, 0, 0);
    return d;
  }
  function cartaoCom(titulo) {
    var caixa = no("div", "cartao");
    if (titulo) caixa.appendChild(no("h3", "", titulo));
    return caixa;
  }
  // uma parte que só abre quando a pessoa toca, para a tela não ficar cheia
  function dobra(titulo) {
    var d = no("details", "cartao dobra");
    d.appendChild(no("summary", "", titulo));
    return d;
  }
  function formaCurta(rotulo, botao, max) {
    var forma = no("form", "forma-caixa"), l = no("label", "campo"), i = no("textarea"), estado = no("p", "painel__estado");
    var b = no("button", "acao acao--sol", botao);
    i.name = "texto"; i.rows = 2; i.maxLength = max; b.type = "submit"; estado.setAttribute("role", "status");
    l.appendChild(no("span", "", rotulo)); l.appendChild(i);
    forma.appendChild(l); forma.appendChild(b); forma.appendChild(estado);
    return { forma: forma, texto: i, botao: b, estado: estado };
  }

  function painelCelula(c) {
    var painel = no("section", "celula"), quando = proximoEncontro(c), data = iso(quando);
    var faltam = Math.round((quando - hoje) / 86400000);
    var cabeca = no("header", "celula__cabeca");
    cabeca.appendChild(no("h2", "", c.nome));
    cabeca.appendChild(no("p", "painel__email", c.sou_lider ? "Você lidera esta célula." : c.lider ? "Líder: " + c.lider : "Líder ainda não definido."));
    painel.appendChild(cabeca);

    // duas partes: o encontro e a conversa do grupo
    var partes = no("div", "sub-abas"), encontro = no("div", "celula__parte"), conversa = no("div", "celula__parte");
    var chat = Chat(c), deEncontro = no("button", "", "Encontro"), deConversa = no("button", "", "Conversa");
    function mostrar(qual) {
      encontro.hidden = qual !== encontro; conversa.hidden = qual !== conversa;
      deEncontro.setAttribute("aria-pressed", qual === encontro ? "true" : "false");
      deConversa.setAttribute("aria-pressed", qual === conversa ? "true" : "false");
      if (qual === conversa) { deConversa.textContent = "Conversa"; chat.abrir(); }
    }
    deEncontro.type = deConversa.type = "button";
    deEncontro.onclick = function () { mostrar(encontro); };
    deConversa.onclick = function () { mostrar(conversa); };
    partes.appendChild(deEncontro); partes.appendChild(deConversa);
    conversa.appendChild(chat.elemento);
    painel.appendChild(partes); painel.appendChild(encontro); painel.appendChild(conversa);
    mostrar(encontro);
    chat.naoLidas().then(function (n) { if (n && conversa.hidden) deConversa.textContent = "Conversa (" + n + (n === 20 ? "+" : "") + ")"; });

    var proximo = cartaoCom(), topo = no("div", "celula__quando"), dia = no("p", "celula__dia"), texto = no("div");
    dia.appendChild(no("b", "", String(quando.getDate())));
    dia.appendChild(document.createTextNode(quando.toLocaleDateString("pt-BR", { month: "short" }).replace(".", "")));
    texto.appendChild(no("h3", "", "Próximo encontro"));
    texto.appendChild(no("p", "", DIAS[c.dia] + (c.hora ? ", " + horaCurta(c.hora) : "") + " · " +
      (faltam === 0 ? "é hoje" : faltam === 1 ? "amanhã" : "em " + faltam + " dias")));
    var endereco = [c.local, c.bairro].filter(Boolean).join(", ");
    if (endereco) texto.appendChild(no("p", "painel__email", endereco));
    topo.appendChild(dia); topo.appendChild(texto); proximo.appendChild(topo);

    var tema = no("p", "celula__tema");
    tema.hidden = true; proximo.appendChild(tema);

    var acoes = no("div", "pessoa__pe"), vou = no("button", "acao acao--linha", "Vou"), nao = no("button", "acao acao--linha", "Não vou");
    var estado = no("p", "painel__estado");
    estado.setAttribute("role", "status");
    vou.type = nao.type = "button"; vou.setAttribute("aria-pressed", "false"); nao.setAttribute("aria-pressed", "false");
    if (!c.sou_lider) { acoes.appendChild(vou); acoes.appendChild(nao); }
    if (c.local) {
      var rota = no("a", "vinculo", "Como chegar");
      rota.href = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(endereco);
      rota.target = "_blank"; rota.rel = "noopener"; acoes.appendChild(rota);
    }
    proximo.appendChild(acoes); proximo.appendChild(estado);
    encontro.appendChild(proximo);

    var quem = null, escrever = null;
    if (c.sou_lider) {
      quem = cartaoCom("Quem vai"); encontro.appendChild(quem);
      var doTema = dobra("Escrever o tema deste encontro");
      escrever = formaCurta("Assunto ou passagem", "Salvar tema", 200);
      doTema.appendChild(escrever.forma); encontro.appendChild(doTema);
      escrever.forma.addEventListener("submit", function (e) {
        e.preventDefault();
        escrever.botao.disabled = true; escrever.estado.textContent = "Salvando…";
        Conta.rpc("definir_tema", { p_celula: c.id, p_data: data, p_tema: escrever.texto.value.trim() }).then(function () {
          escrever.estado.textContent = "Tema salvo. A célula já vê."; return atualizar();
        }, function (erro) { escrever.estado.textContent = erro.message; }).then(function () { escrever.botao.disabled = false; });
      });
    }

    var avisos = cartaoCom("Avisos da célula");
    avisos.hidden = true; encontro.appendChild(avisos);
    Conta.pedir("GET", "avisos?select=titulo,texto&celula=eq." + c.id + "&ate=gte." + iso(hoje) + "&order=criado.desc&limit=5").then(function (r) {
      r.forEach(function (a) {
        var item = no("div", "meu-pedido");
        item.appendChild(no("p", "celula__titulo", a.titulo));
        if (a.texto) item.appendChild(no("p", "", a.texto));
        avisos.appendChild(item);
      });
      avisos.hidden = !r.length;
    }).catch(function () {});

    if (!c.sou_lider && c.lider) {
      var falar = dobra("Falar com o líder"), recado = formaCurta("Sua mensagem para " + c.lider, "Enviar", 1000);
      falar.appendChild(recado.forma); encontro.appendChild(falar);
      recado.forma.addEventListener("submit", function (e) {
        e.preventDefault();
        var v = recado.texto.value.trim();
        if (!v) { recado.estado.textContent = "Escreva a mensagem."; return; }
        recado.botao.disabled = true; recado.estado.textContent = "Enviando…";
        mandar({ tipo: "celula", celula: c.id, assunto: Caixa.RECADO, texto: v }).then(function () {
          recado.texto.value = ""; recado.estado.textContent = "Enviado. A resposta aparece no Início, em Seus pedidos.";
        }, function (erro) { recado.estado.textContent = erro.message; }).then(function () { recado.botao.disabled = false; });
      });
    }

    function atualizar() {
      return Conta.rpc("encontro_celula", { p_celula: c.id, p_data: data }).then(function (e) {
        tema.hidden = !e.tema; tema.textContent = e.tema ? "Tema: " + e.tema : "";
        if (escrever && !escrever.texto.value) escrever.texto.value = e.tema || "";
        // a resposta escolhida fica cheia
        [[vou, true], [nao, false]].forEach(function (p) {
          p[0].setAttribute("aria-pressed", e.minha === p[1] ? "true" : "false");
          p[0].className = "acao acao--" + (e.minha === p[1] ? "sol" : "linha");
        });
        estado.textContent = e.confirmados === 0 ? "Ninguém confirmou ainda." : e.confirmados === 1 ? "1 pessoa confirmou." : e.confirmados + " pessoas confirmaram.";
        if (quem && e.lista) {
          while (quem.children.length > 1) quem.removeChild(quem.lastChild);
          if (!e.lista.length) quem.appendChild(no("p", "painel__email", "Ninguém nesta célula ainda."));
          var ul = no("ul", "celula__presenca");
          e.lista.forEach(function (p) {
            var li = no("li");
            li.appendChild(no("span", "", p.nome || "(sem nome)"));
            li.appendChild(no("span", "nivel" + (p.vai ? " nivel--vai" : ""), p.vai === true ? "Vai" : p.vai === false ? "Não vai" : "Sem resposta"));
            ul.appendChild(li);
          });
          quem.appendChild(ul);
        }
      }).catch(function (erro) { estado.textContent = erro.message; });
    }
    function responder(vai) {
      vou.disabled = nao.disabled = true;
      Conta.rpc("responder_presenca", { p_celula: c.id, p_data: data, p_vai: vai }).then(atualizar, function (erro) { estado.textContent = erro.message; })
        .then(function () { vou.disabled = nao.disabled = false; });
    }
    vou.onclick = function () { responder(true); };
    nao.onclick = function () { responder(false); };
    atualizar();
    return painel;
  }

  // só as células em que a pessoa está ou que lidera (o pastor recebe todas do banco)
  function carregarCelula() {
    var alvo = porId("aba-celula"), inicio = porId("cartao-celula");
    Promise.all([Conta.rpc("minhas_celulas"), Conta.rpc("celulas_onde_estou")]).then(function (r) {
      var ids = r[1] || [], minhas = r[0].filter(function (c) { return ids.indexOf(c.id) > -1; });
      var texto = inicio.querySelector("p"), atalho = inicio.querySelector("a");
      if (minhas.length) {
        alvo.textContent = "";
        minhas.forEach(function (c) { alvo.appendChild(painelCelula(c)); });
        texto.textContent = minhas[0].nome + ": " + quandoE(minhas[0]) + (minhas[0].bairro ? ", " + minhas[0].bairro : "");
        atalho.textContent = "Ver a célula";
        return null;
      }
      return Conta.rpc("celulas_abertas").then(function (abertas) { alvo.textContent = ""; escolherCelula(alvo, abertas); });
    }).catch(function (erro) { alvo.querySelector("p").textContent = erro.message; });
  }

  /* ---- Servir ---- */
  // para quem é e uma frase, iguais aos cartões de ministerios.html
  var SOBRE = {
    imersao: ["Adolescentes e jovens", "Uma geração chamada à profundidade."],
    arca: ["Homens", "Homens de fé construindo caráter, propósito e comunhão."],
    lumi: ["Crianças", "Amor, fé e alegria para os pequenos."],
    mulheres: ["Mulheres", "Mulheres que vivem, servem e florescem em Deus."],
    louvor: ["Música", "Músicos e cantores que conduzem os cultos."],
    "acao-social": ["Bairro", "O cuidado da igreja com o bairro."]
  };
  function servir() {
    var forma = porId("forma-servir"), opcoes = porId("servir-opcoes"), intencao = null;
    try { intencao = localStorage.getItem("ibvs-servir"); } catch (e) {}
    Object.keys(Conta.MINISTERIOS).forEach(function (m) {
      var l = no("label", "servir__op"), i = no("input"), cartao = no("span"), sobre = SOBRE[m] || [];
      i.type = "radio"; i.name = "ministerio"; i.value = m; i.required = true; i.defaultChecked = m === intencao;
      cartao.appendChild(no("small", "", sobre[0])); cartao.appendChild(no("b", "", Conta.MINISTERIOS[m])); cartao.appendChild(no("span", "", sobre[1]));
      l.appendChild(i); l.appendChild(cartao);
      opcoes.appendChild(l);
    });
    aoEnviar(forma, function (f) {
      var m = f.ministerio.value;
      return mandar({ tipo: "servir", ministerio: m, texto: f.texto.value.trim() || "Quero servir em " + Conta.MINISTERIOS[m] + "." }).then(function () {
        try { localStorage.removeItem("ibvs-servir"); } catch (e) {}
        porId("servir").hidden = true;
      });
    }, "Pedido enviado. A liderança do ministério vai falar com você.");
  }

  /* ---- Falar com o pastor ---- */
  function pastor() {
    aoEnviar(porId("forma-pastor"), function (f) {
      var dados = { tipo: "pastor", texto: f.texto.value.trim() };
      if (f.telefone.value.trim()) dados.contato = f.telefone.value.trim();
      return mandar(dados);
    }, "Mensagem enviada. O pastor vai falar com você.");
  }

  /* ---- Liderança ----
     Dois tipos de líder: o de ministério (papel "lider") e o de célula (marcado na célula).
     A mesma pessoa pode ser os dois; pastor e administrador veem os pedidos de todos. */
  function lideranca() {
    var sub = porId("aba-lider").querySelector(".sub-abas");
    function parte(nome) { return sub.querySelector('[data-sub="' + nome + '"]'); }
    sub.addEventListener("click", function (e) {
      var b = e.target.closest("button");
      if (!b) return;
      Array.prototype.forEach.call(sub.children, function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
      Array.prototype.forEach.call(porId("aba-lider").querySelectorAll("[data-painel]"), function (p) {
        p.hidden = p.getAttribute("data-painel") !== b.getAttribute("data-sub");
      });
    });
    var deMinisterio = sessao.papel === "lider";
    if (deMinisterio || pastoreia) escala(parte("escala"));
    var ministerios = (sessao.ministerios || []).filter(function (m) { return Conta.MINISTERIOS.hasOwnProperty(m); });
    var tipos = pastoreia ? ["oracao", "pastor", "servir", "celula"]
      : [].concat(deMinisterio ? ["servir"] : [], sessao.lideraCelula ? ["celula"] : []);   // oração é só de pastor
    Caixa.listar(porId("lista-pedidos"), porId("pedidos-estado"), {
      marcar: true, apagar: pastoreia, responder: true, aceitou: function () { montarTurma(); },
      contar: function (n) { parte("pedidos").textContent = n ? "Pedidos (" + n + ")" : "Pedidos"; }, vazio: "Nenhum pedido por enquanto.", filtro: "&tipo=in.(" + tipos.join(",") + ")"
    }).catch(function () {});

    var turma = porId("minha-turma");
    function montarTurma() {
    turma.textContent = "";
    function cartaoTurma(titulo) {
      var caixa = no("div", "cartao");
      caixa.appendChild(no("h2", "", titulo));
      turma.appendChild(caixa);
      parte("grupo").hidden = false;
      return caixa;
    }
    function naoCarregou(erro) { turma.appendChild(no("p", "painel__estado", erro.message)); }
    if (deMinisterio && !ministerios.length) {
      cartaoTurma("Meu ministério").appendChild(no("p", "", "Nenhum ministério marcado na sua conta. Peça ao administrador."));
    } else if (deMinisterio) {
      Conta.rpc("participantes_ministerios").then(function (nomes) {
        ministerios.forEach(function (m) { listaNomes(cartaoTurma("Ministério " + Conta.MINISTERIOS[m]), nomes[m] || []); });
      }).catch(naoCarregou);
    }

    var lideradasAgora = Conta.rpc("minhas_celulas").then(function (r) {
      r.filter(function (c) { return c.sou_lider; }).forEach(function (c) { turma.appendChild(fichaCelula(c)); parte("grupo").hidden = false; });
      return r;
    });
    lideradasAgora.catch(naoCarregou);
    return lideradasAgora;
    }
    var primeira = montarTurma();

    var forma = porId("forma-aviso-lider"), para = forma.elements.grupo, celulas = {};
    // para quem o aviso pode ir: [valor, nome]; célula vai como "c:número"
    var minhas = primeira.then(function (r) {
      return pastoreia ? r : r.filter(function (c) { return c.sou_lider; });
    }, function () { return []; });
    var publicaveis = minhas.then(function (lista) {
      var opcoes = (pastoreia ? [["", "Todos os membros"]] : []).concat(
        (pastoreia ? Object.keys(Conta.MINISTERIOS) : deMinisterio ? ministerios : []).map(function (m) { return [m, "Ministério " + Conta.MINISTERIOS[m]]; }),
        lista.map(function (c) { celulas[c.id] = c.nome; return ["c:" + c.id, "Célula " + c.nome]; }));
      opcoes.forEach(function (o) { var op = no("option", "", o[1]); op.value = o[0]; para.appendChild(op); });
      parte("avisar").hidden = !opcoes.length;
    });
    forma.elements.ate.defaultValue = hojeMais(15);
    forma.elements.ate.min = hojeMais(0);

    var meus = porId("meus-avisos");
    function listar() {
      Conta.pedir("GET", "avisos?select=id,titulo,ate,grupo,celula&autor=eq." + encodeURIComponent(sessao.id) + "&order=criado.desc&limit=20").then(function (r) {
        meus.textContent = "";
        r.forEach(function (a) {
          var li = no("li"), b = no("button", "area-link", "Apagar"), confirmando;
          li.appendChild(no("span", "", a.titulo + " (" + (a.celula ? "célula " + (celulas[a.celula] || "") : Conta.MINISTERIOS[a.grupo] || "todos os membros") + ", até " + a.ate.split("-").reverse().join("/") + ")"));
          b.type = "button";
          b.onclick = function () {
            if (!confirmando) { b.textContent = "Tocar de novo para apagar"; confirmando = setTimeout(function () { confirmando = null; b.textContent = "Apagar"; }, 4000); return; }
            clearTimeout(confirmando); b.disabled = true;
            Conta.pedir("DELETE", "avisos?id=eq." + a.id).then(listar, function () { b.disabled = false; });
          };
          li.appendChild(b); meus.appendChild(li);
        });
      }).catch(function () {});
    }
    aoEnviar(forma, function (f) {
      var v = f.grupo.value, celula = v.indexOf("c:") === 0 ? +v.slice(2) : null;
      return Conta.pedir("POST", "avisos", { titulo: f.titulo.value.trim(), texto: f.texto.value.trim(), ate: f.ate.value,
        grupo: celula ? "" : v, celula: celula, publico: "membros", imagem: "", link: "" }).then(function (r) {
        if (!r || !r.length) throw new Error("O banco não aceitou esse aviso.");
        listar();
      });
    }, "Aviso publicado para quem tem conta.");
    publicaveis.then(listar);
  }

  /* ---- Os pedidos que a própria pessoa mandou, com a resposta ---- */
  function meusPedidos() {
    var alvo = porId("meus-pedidos");
    Conta.pedir("GET", "mensagens?select=*&usuario=eq." + encodeURIComponent(sessao.id) + "&order=criado.desc&limit=8").then(function (r) {
      if (!r.length) return;
      var caixa = no("div", "cartao");
      caixa.appendChild(no("h2", "", "Seus pedidos"));
      r.forEach(function (p) {
        var item = no("div", "meu-pedido"), titulo = p.tipo === "servir" ? "Servir em " + (Conta.MINISTERIOS[p.ministerio] || p.ministerio)
          : p.assunto === Caixa.RECADO ? "Mensagem ao líder da célula" : p.tipo === "celula" ? "Célula " + (p.assunto || "") : p.tipo === "pastor" ? "Conversa com o pastor" : Caixa.TIPOS[p.tipo];
        item.appendChild(no("h3", "", titulo));
        if (p.aceito) item.appendChild(no("p", "", "Aceito. Você já faz parte."));
        if (p.resposta) item.appendChild(no("p", "texto-livre", (p.respondido_por || "Liderança") + " respondeu: " + p.resposta));
        if (!p.aceito && !p.resposta) item.appendChild(no("p", "painel__email", "Aguardando resposta."));
        caixa.appendChild(item);
      });
      alvo.appendChild(caixa);
    }).catch(function () {});
  }

  /* ---- Conta nova, ainda sem aprovação ---- */
  function avisarEspera() {
    Conta.pedir("GET", "perfis?select=aprovado,papel&id=eq." + encodeURIComponent(sessao.id)).then(function (r) {
      if (!r || !r[0] || r[0].aprovado !== false || r[0].papel === "admin") return;
      var caixa = no("div", "cartao"), alvo = porId("meus-pedidos");
      caixa.appendChild(no("h2", "", "Sua conta está esperando aprovação"));
      caixa.appendChild(no("p", "", "Alguém da igreja confere cada conta nova. Depois disso, os avisos dos membros e as células aparecem aqui."));
      alvo.insertBefore(caixa, alvo.firstChild);
    }).catch(function () {});
  }

  avisarEspera();
  meusPedidos();
  carregarCelula();
  agendaPessoal();
  servir();
  pastor();
  if (lidera) lideranca();
})();
