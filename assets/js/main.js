/* ==========================================================
   IBVS — Igreja Batista Vale do Senhor
   ========================================================== */
(function () {
  "use strict";

  /* ---- Movimento: barra de leitura, cabeçalho, inclinação ---- */
  document.documentElement.classList.add("js");
  var reduzido = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Barra de leitura, cabeçalho que ganha corpo e 
  var barra = document.createElement("div");
  barra.className = "progresso";
  barra.setAttribute("aria-hidden", "true");
  document.body.appendChild(barra);
  var topo = document.querySelector(".topo");
  var agendado = false;
  var atualizarRolagem = function () {
    agendado = false;
    var y = window.pageYOffset || 0;
    var total = document.documentElement.scrollHeight - window.innerHeight;
    barra.style.setProperty("--prog", total > 0 ? Math.min(1, y / total).toFixed(4) : 0);
    if (topo) topo.classList.toggle("topo--rolou", y > 24);
  };
  window.addEventListener("scroll", function () {
    if (!agendado) { agendado = true; requestAnimationFrame(atualizarRolagem); }
  }, { passive: true });
  // no quadro seguinte: medir a página aqui obrigaria o navegador a calcular o layout duas vezes
  requestAnimationFrame(atualizarRolagem);

  /* ---- Economia: animações que repetem para sempre ficam paradas quando a seção está fora da tela ---- */
  if ("IntersectionObserver" in window) {
    var observaTela = new IntersectionObserver(function (itens) {
      itens.forEach(function (i) { i.target.classList.toggle("pausada", !i.isIntersecting); });
    }, { rootMargin: "80px 0px" });
    Array.prototype.forEach.call(document.querySelectorAll("main > *"), function (el) { observaTela.observe(el); });
  }

  /* ---- Menu no celular ---- */
  var botao = document.querySelector(".abre-menu");
  var menu = document.getElementById("menu");

  if (botao && menu) {
    botao.addEventListener("click", function () {
      menu.classList.toggle("aberto");
    });

    menu.addEventListener("click", function (e) {
      if (e.target.closest("a")) menu.classList.remove("aberto");
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && menu.classList.contains("aberto")) {
        menu.classList.remove("aberto");
        botao.focus();
      }
    });
  }

  /* ---- Menu: gaveta no celular (fundo escurecido, itens em cascata) ---- */
  if (botao && menu) {
    var fundo = document.createElement("div");
    fundo.className = "menu-fundo";
    fundo.setAttribute("aria-hidden", "true");
    document.body.appendChild(fundo);
    Array.prototype.forEach.call(menu.querySelectorAll("ul > li"), function (li, i) { li.style.setProperty("--i", i); });
    var sincronizaFundo = function () {
      var aberto = menu.classList.contains("aberto");
      fundo.classList.toggle("ativo", aberto);
      botao.setAttribute("aria-expanded", aberto ? "true" : "false");
      // vale para qualquer forma de fechar (Esc, link, fundo): o leitor de tela não fica com o texto antigo
      botao.querySelector(".so-leitor").textContent = aberto ? "Fechar o menu" : "Abrir o menu";
    };
    new MutationObserver(sincronizaFundo).observe(menu, { attributes: true, attributeFilter: ["class"] });
    fundo.addEventListener("click", function () { menu.classList.remove("aberto"); });
  }

  /* ---- Menu no computador: traço laranja que desliza entre os links ---- */
  var lista = menu && menu.querySelector("ul");
  if (lista && window.matchMedia) {
    var trilho = document.createElement("span");
    trilho.className = "menu__trilho menu__trilho--sem-anima";
    trilho.setAttribute("aria-hidden", "true");
    lista.appendChild(trilho);
    var largo = window.matchMedia("(min-width: 921px)");
    var linksMenu = function () {
      return Array.prototype.filter.call(lista.querySelectorAll("a"), function (a) {
        return !a.classList.contains("menu__cta") && !a.classList.contains("menu__rede");
      });
    };
    var vaiPara = function (a, animado) {
      if (!a || !largo.matches) { trilho.classList.remove("menu__trilho--ativo"); return; }
      trilho.classList.toggle("menu__trilho--sem-anima", !animado);
      var r = a.getBoundingClientRect(), l = lista.getBoundingClientRect();
      var pad = 0;
      trilho.style.setProperty("--x", (r.left - l.left + pad) + "px");
      trilho.style.setProperty("--w", Math.max(0, r.width - pad * 2) + "px");
      trilho.classList.add("menu__trilho--ativo");
    };
    var linkAtualMenu = function () { return lista.querySelector('a[aria-current="page"]'); };
    var voltaAoAtual = function (animado) { vaiPara(linkAtualMenu(), animado); };
    linksMenu().forEach(function (a) {
      a.addEventListener("mouseenter", function () { vaiPara(a, true); });
      a.addEventListener("focus", function () { vaiPara(a, true); });
    });
    lista.addEventListener("mouseleave", function () { voltaAoAtual(true); });
    lista.addEventListener("focusout", function () { voltaAoAtual(true); });
    window.addEventListener("resize", function () { voltaAoAtual(false); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { voltaAoAtual(false); });
    window.addEventListener("load", function () { voltaAoAtual(false); });
    window.__menuTrilho = voltaAoAtual;
  }

  /* ---- Marca a página atual no menu ---- */
  var arquivo = location.pathname.split("/").pop() || "index.html";
  // dentro de /ministerios/, o item "Ministérios" do menu fica marcado
  if (location.pathname.indexOf("/ministerios/") > -1) arquivo = "../ministerios.html";
  Array.prototype.forEach.call(document.querySelectorAll("#menu a"), function (link) {
    if (link.getAttribute("href") === arquivo) link.setAttribute("aria-current", "page");
  });
  /* Quem já entrou vê "Minha área" no lugar de "Entrar" (a sessão é gravada pelo conta.js). */
  var botaoConta = document.querySelector("#menu .menu__cta");
  var logado = false;
  try { logado = !!localStorage.getItem("ibvs-sessao"); } catch (e) {}
  if (botaoConta && logado) {
    botaoConta.textContent = "Minha área";
    botaoConta.setAttribute("href", botaoConta.getAttribute("href").replace("entrar.html", "membro.html"));
  }
  if (window.__menuTrilho) window.__menuTrilho(false);

  /* ---- Agenda: abas (semana, mês, ano) e calendário ----
     Os eventos ficam em <ul id="eventos-dados"> no agenda.html, um <li>
     com data-data="AAAA-MM-DD" por evento. O script só lê essa lista. */
  document.documentElement.classList.add("js");

  var abas = document.querySelectorAll(".abas__aba");
  if (abas.length) {
    var marca = document.querySelector(".abas__marca");
    var palco = document.querySelector(".palco");
    var atual = null;       // id do painel visível
    var trocando = false, tSai = 0, tEntra = 0;
    var reduz = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // a pílula laranja desliza até a aba escolhida
    var moverMarca = function () {
      var sel = document.querySelector('.abas__aba[aria-selected="true"]');
      if (!marca || !sel) return;
      marca.style.width = sel.offsetWidth + "px";
      marca.style.transform = "translateX(" + sel.offsetLeft + "px)";
    };
    // Troca de painel em três tempos: o atual some (.2s), a altura do palco
    // acompanha o novo conteúdo e o novo entra. Nunca há dois painéis ao mesmo tempo.
    var mostrar = function (id, foco, semAnimar) {
      // clicou de novo no meio da troca: encerra a animação e vai direto para a aba pedida
      if (trocando) {
        clearTimeout(tSai); clearTimeout(tEntra);
        trocando = false; semAnimar = true; atual = null;
        palco.style.height = "";
        Array.prototype.forEach.call(abas, function (aba) {
          var p = document.getElementById(aba.getAttribute("aria-controls"));
          p.classList.remove("painel--sai", "painel--entra");
          p.hidden = p.id !== id;
        });
      }
      if (id === atual) return;
      var ordem = Array.prototype.map.call(abas, function (a) { return a.getAttribute("aria-controls"); });
      var dir = atual ? (ordem.indexOf(id) > ordem.indexOf(atual) ? 1 : -1) : 1;
      Array.prototype.forEach.call(abas, function (aba) {
        var ativa = aba.getAttribute("aria-controls") === id;
        aba.setAttribute("aria-selected", ativa ? "true" : "false");
        aba.tabIndex = ativa ? 0 : -1;
        if (ativa && foco) aba.focus();
      });
      moverMarca();
      var novo = document.getElementById(id);
      var velho = atual ? document.getElementById(atual) : null;
      Array.prototype.forEach.call(abas, function (aba) {
        var p = document.getElementById(aba.getAttribute("aria-controls"));
        if (p !== novo && p !== velho) p.hidden = true;
      });
      /* troca na hora, sem espera (a pedido): o painel antigo some e o novo aparece no mesmo instante */
      if (true || !velho || semAnimar || reduz || !palco) {
        if (velho) velho.hidden = true;
        novo.hidden = false;
        atual = id;
        return;
      }
      trocando = true;
      palco.style.height = palco.offsetHeight + "px";
      palco.style.setProperty("--dir", dir);
      velho.classList.add("painel--sai");
      tSai = setTimeout(function () {
        velho.hidden = true;
        velho.classList.remove("painel--sai");
        novo.hidden = false;
        var alvo = novo.offsetHeight;
        novo.classList.add("painel--entra");
        void palco.offsetHeight;
        palco.style.height = alvo + "px";
        atual = id;
        tEntra = setTimeout(function () {
          novo.classList.remove("painel--entra");
          palco.style.height = "";
          trocando = false;
        }, 560);
      }, 140);
    };
    Array.prototype.forEach.call(abas, function (aba, i) {
      aba.addEventListener("click", function () {
        var id = aba.getAttribute("aria-controls");
        mostrar(id);
        history.replaceState(null, "", "#" + id);
      });
      aba.addEventListener("keydown", function (e) {
        var d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
        if (!d) return;
        e.preventDefault();
        var prox = abas[(i + d + abas.length) % abas.length];
        mostrar(prox.getAttribute("aria-controls"), true);
      });
    });
    var inicial = location.hash.slice(1);
    mostrar(document.getElementById(inicial) && document.querySelector('[aria-controls="' + inicial + '"]') ? inicial : "painel-semana", false, true);
    window.addEventListener("resize", moverMarca);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(moverMarca);
    setTimeout(moverMarca, 60);
  }

  var dados = document.getElementById("eventos-dados");
  if (dados) {
    var MESES = ["janeiro","fevereiro","março","abril","maio","junho","julho","agosto","setembro","outubro","novembro","dezembro"];
    var DIAS = ["Domingo","Segunda","Terça","Quarta","Quinta","Sexta","Sábado"];
    var eventos, fixos;
    var lerDados = function () {
    eventos = Array.prototype.map.call(dados.querySelectorAll("li[data-data]"), function (li) {
      var p = li.getAttribute("data-data").split("-");
      return { ano: +p[0], mes: +p[1] - 1, dia: +p[2], texto: li.textContent.trim(), ultimo: li.getAttribute("data-fim") || li.getAttribute("data-data") };
    });
    // evento que já acabou não aparece (o banco também o apaga de madrugada)
    var d = new Date(), hojeIso = d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2);
    eventos = eventos.filter(function (e) { return e.ultimo >= hojeIso; });
    // os cultos fixos da semana, lidos da aba Semana (data-dia: 0 = domingo)
    fixos = Array.prototype.map.call(document.querySelectorAll("#painel-semana .encontro[data-dia]"), function (l) {
      var nomeEl = l.querySelector(".encontro__nome");
      return {
        dia: +l.getAttribute("data-dia"),
        nome: nomeEl ? nomeEl.firstChild.textContent.trim() : "",
        nota: nomeEl && nomeEl.querySelector("small") ? nomeEl.querySelector("small").textContent.trim() : "",
        hora: (l.querySelector(".encontro__hora") || {}).textContent.trim()
      };
    });
    };
    lerDados();
    var hoje = new Date();

    var vistoAno = hoje.getFullYear(), vistoMes = hoje.getMonth();
    var escolhido = hoje.getDate();

    var calendario = document.getElementById("calendario");
    var listaMes = document.getElementById("lista-mes");
    var tituloMes = document.getElementById("mes-titulo");

    var limpo = function (t) { return String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); };
    var desenharDetalhe = function () {
      var data = new Date(vistoAno, vistoMes, escolhido);
      var cultos = fixos.filter(function (f) { return f.dia === data.getDay(); });
      var especiais = eventos.filter(function (e) { return e.ano === vistoAno && e.mes === vistoMes && e.dia === escolhido; });
      var html = '<p class="detalhe__data"><b>' + escolhido + "</b><span>" + DIAS[data.getDay()] + ", " + MESES[vistoMes] + "</span></p>";
      html += especiais.map(function (e) { return '<div class="detalhe__item detalhe__item--evento"><p>' + limpo(e.texto) + "</p></div>"; }).join("");
      html += cultos.map(function (c) {
        return '<div class="detalhe__item"><b>' + limpo(c.hora) + "</b><p>" + limpo(c.nome) + (c.nota ? " <small>" + limpo(c.nota) + "</small>" : "") + "</p></div>";
      }).join("");
      if (!cultos.length && !especiais.length) html += '<p class="vazio">Nenhum encontro neste dia.</p>';
      listaMes.innerHTML = html;
      listaMes.classList.remove("detalhe--troca"); void listaMes.offsetWidth; listaMes.classList.add("detalhe--troca");
    };

    var desenharMes = function (dir) {
      if (!calendario) return;
      tituloMes.textContent = MESES[vistoMes] + " de " + vistoAno;
      var html = ["dom","seg","ter","qua","qui","sex","sáb"].map(function (n) {
        return '<span class="mes__sem" aria-hidden="true">' + n + "</span>";
      }).join("");
      var primeiro = new Date(vistoAno, vistoMes, 1).getDay();
      var total = new Date(vistoAno, vistoMes + 1, 0).getDate();
      for (var v = 0; v < primeiro; v++) html += "<span></span>";
      if (escolhido > total) escolhido = total;
      var diasFixos = {};
      fixos.forEach(function (f) { diasFixos[f.dia] = true; });
      for (var d = 1; d <= total; d++) {
        var semana = new Date(vistoAno, vistoMes, d).getDay();
        var cls = "mes__dia";
        if (d === hoje.getDate() && vistoMes === hoje.getMonth() && vistoAno === hoje.getFullYear()) cls += " mes__dia--hoje";
        if (diasFixos[semana]) cls += " mes__dia--culto";
        if (eventos.some(function (e) { return e.ano === vistoAno && e.mes === vistoMes && e.dia === d; })) cls += " mes__dia--evento";
        if (d === escolhido) cls += " mes__dia--escolhido";
        html += '<button type="button" class="' + cls + '" data-d="' + d + '" style="--i:' + d + '" aria-label="' + d + " de " + MESES[vistoMes] + '">' + d + "</button>";
      }
      calendario.innerHTML = html;
      calendario.style.setProperty("--dir", dir || 1);
      calendario.classList.remove("mes__grade--troca"); void calendario.offsetWidth; calendario.classList.add("mes__grade--troca");
      desenharDetalhe();
    };
    if (calendario) calendario.addEventListener("click", function (e) {
      var b = e.target.closest("[data-d]");
      if (!b) return;
      escolhido = +b.getAttribute("data-d");
      Array.prototype.forEach.call(calendario.querySelectorAll(".mes__dia"), function (x) {
        x.classList.toggle("mes__dia--escolhido", x === b);
      });
      desenharDetalhe();
    });
    var passar = function (n) {
      vistoMes += n;
      if (vistoMes < 0) { vistoMes = 11; vistoAno--; }
      if (vistoMes > 11) { vistoMes = 0; vistoAno++; }
      escolhido = (vistoMes === hoje.getMonth() && vistoAno === hoje.getFullYear()) ? hoje.getDate() : 1;
      desenharMes(n);
    };
    var ant = document.getElementById("mes-anterior"), pro = document.getElementById("mes-proximo");
    if (ant) ant.addEventListener("click", function () { passar(-1); });
    if (pro) pro.addEventListener("click", function () { passar(1); });
    desenharMes(1);

    var gradeAno = document.getElementById("ano-grade");
    var desenharAno = function () {
      if (!gradeAno) return;
      var anoAtual = hoje.getFullYear();
      // o ano em curso e os seguintes que já tenham evento: em dezembro, janeiro aparece aqui
      var anos = [anoAtual];
      eventos.forEach(function (e) { if (e.ano > anoAtual && anos.indexOf(e.ano) < 0) anos.push(e.ano); });
      anos.sort();
      document.getElementById("ano-titulo").textContent = "Agenda de " + anos.join(" e ");
      var i = 0, mesesCom = "";
      anos.forEach(function (ano) {
        mesesCom += MESES.map(function (nome, m) {
          var itens = eventos.filter(function (e) { return e.ano === ano && e.mes === m; })
                             .sort(function (a, b) { return a.dia - b.dia; });
          if (!itens.length) return "";
          var num = (m + 1 < 10 ? "0" : "") + (m + 1);
          return '<section class="ano__mes' + (ano === anoAtual && m === hoje.getMonth() ? " ano__mes--agora" : "") + '" style="--i:' + (i++) + '">' +
            '<span class="ano__num" aria-hidden="true">' + num + "</span><h3>" + nome + (ano === anoAtual ? "" : " de " + ano) + "</h3>" +
            "<ul>" + itens.map(function (e) { return "<li><b>" + e.dia + "</b>" + limpo(e.texto) + "</li>"; }).join("") + "</ul></section>";
        }).join("");
      });
      var vemAi = eventos.some(function (e) { return e.ano > anoAtual || (e.ano === anoAtual && (e.mes > hoje.getMonth() || (e.mes === hoje.getMonth() && e.dia >= hoje.getDate()))); });
      gradeAno.innerHTML = (vemAi ? "" : '<p class="ano__aviso">Por enquanto não há evento especial marcado. Os encontros da semana seguem nos mesmos horários.</p>') + mesesCom;
    };
    desenharAno();
    document.addEventListener("ibvs:agenda", function () { lerDados(); desenharMes(1); desenharAno(); });
  }

  /* ---- Próximo encontro (home) ----
     Lê as linhas .encontro[data-dia] da programação da semana, acha a
     próxima ocorrência e preenche o cartão [data-proximo]. data-dia usa
     0 = domingo ... 6 = sábado. Horário 00h00 conta como "ainda não
     preenchido": só o dia é considerado. */
  var cartao = document.querySelector("[data-proximo]");
  var relogio, icsLigado = false, proximo = null;
  function desenharProximo() {
    var linhas = document.querySelectorAll(".encontro[data-dia]");
    clearInterval(relogio);
    if (!cartao || !linhas.length) return;
    var NOMES = ["Domingo","Segunda","Terça","Quarta","Quinta","Sexta","Sábado"];
    var agora = new Date();
    var melhor = null;
    Array.prototype.forEach.call(linhas, function (linha) {
      var dia = +linha.getAttribute("data-dia");
      var textoHora = (linha.querySelector(".encontro__hora") || {}).textContent || "";
      var m = textoHora.match(/(\d{1,2})h(\d{2})?/);
      var h = m ? +m[1] : 0, min = m && m[2] ? +m[2] : 0;
      var conhecida = h !== 0 || min !== 0;
      for (var s = 0; s < 8; s++) {
        var quando = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate() + s, h, min);
        if (quando.getDay() !== dia) continue;
        // hora conhecida e já passou: vale a semana que vem; sem hora: o dia de hoje ainda vale
        var limite = conhecida ? agora : new Date(agora.getFullYear(), agora.getMonth(), agora.getDate());
        if (quando < limite) continue;
        if (!melhor || quando < melhor.quando) melhor = { quando: quando, linha: linha, dia: dia, hora: textoHora.trim(), conhecida: conhecida };
        break;
      }
    });
    if (melhor) {
      var inicioHoje = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate());
      var inicioDia = new Date(melhor.quando.getFullYear(), melhor.quando.getMonth(), melhor.quando.getDate());
      var dias = Math.round((inicioDia - inicioHoje) / 86400000);
      var nomeEl = melhor.linha.querySelector(".encontro__nome");
      var nome = nomeEl ? nomeEl.firstChild.textContent.trim() : "";
      var preencher = function (sel, texto) { var el = cartao.querySelector(sel); if (el && texto) el.textContent = texto; };
      var MESES_CURTOS = ["jan","fev","mar","abr","mai","jun","jul","ago","set","out","nov","dez"];
      preencher("[data-p-nome]", nome);
      preencher("[data-p-dia]", NOMES[melhor.dia]);
      preencher("[data-p-hora]", melhor.hora);
      preencher("[data-p-num]", String(melhor.quando.getDate()));
      preencher("[data-p-mes]", MESES_CURTOS[melhor.quando.getMonth()]);
      cartao.classList.toggle("proximo--hoje", dias === 0);
      proximo = { quando: melhor.quando, conhecida: melhor.conhecida, dia: melhor.dia, nome: nome };
      melhor.linha.classList.add("encontro--proximo");

      // sem contador (a pedido): o selo só muda quando o encontro começa
      var atualizarSelo = function () {
        var agora = melhor.conhecida && melhor.quando <= new Date();
        preencher("[data-p-quando]", agora ? "Acontecendo agora" : "Próximo encontro");
      };
      atualizarSelo();
      if (melhor.conhecida) relogio = setInterval(atualizarSelo, 30000);

      // a semana numa linha: dias com encontro e o próximo
      var faixa = cartao.querySelector("[data-p-semana]");
      if (faixa) {
        var comEncontro = {};
        Array.prototype.forEach.call(linhas, function (l) { comEncontro[l.getAttribute("data-dia")] = true; });
        faixa.innerHTML = "";
        ["D","S","T","Q","Q","S","S"].forEach(function (letra, i) {
          var li = document.createElement("li");
          li.textContent = letra;
          li.setAttribute("title", NOMES[i]);
          if (comEncontro[i]) li.className = "tem";
          if (i === melhor.dia) li.className = "tem agora";
          var leitor = document.createElement("span");
          leitor.className = "so-leitor";
          leitor.textContent = NOMES[i] + (i === melhor.dia ? ", próximo encontro" : comEncontro[i] ? ", tem encontro" : "");
          li.appendChild(leitor);
          faixa.appendChild(li);
        });
      }

      // botão "Adicionar ao calendário": gera o arquivo .ics no próprio navegador
      var botaoIcs = cartao.querySelector("[data-p-ics]");
      if (botaoIcs && !icsLigado) {
        icsLigado = true;
        botaoIcs.hidden = false;
        botaoIcs.addEventListener("click", function () {
          var d2 = function (n) { return (n < 10 ? "0" : "") + n; };
          var melhor = proximo, q = melhor.quando;
          var dia = q.getFullYear() + d2(q.getMonth() + 1) + d2(q.getDate());
          var inicio, fim;
          if (melhor.conhecida) {
            inicio = "DTSTART:" + dia + "T" + d2(q.getHours()) + d2(q.getMinutes()) + "00";
            var f = new Date(q.getTime() + 2 * 3600000);
            fim = "DTEND:" + f.getFullYear() + d2(f.getMonth() + 1) + d2(f.getDate()) + "T" + d2(f.getHours()) + d2(f.getMinutes()) + "00";
          } else {
            inicio = "DTSTART;VALUE=DATE:" + dia;
            fim = "DTEND;VALUE=DATE:" + dia;
          }
          var ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//IBVS//Site//PT", "BEGIN:VEVENT",
            "UID:" + dia + "-" + melhor.dia + "@ibvs", "DTSTAMP:" + dia + "T000000Z", inicio, fim,
            "RRULE:FREQ=WEEKLY", "SUMMARY:" + (melhor.nome || "Encontro") + " - IBVS",
            "LOCATION:Rua Compositor Raul Valença\\, 73\\, Dois Unidos\\, Recife - PE",
            "END:VEVENT", "END:VCALENDAR"].join("\r\n");
          var blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
          var url = URL.createObjectURL(blob);
          var a = document.createElement("a");
          a.href = url; a.download = "ibvs-encontro.ics";
          document.body.appendChild(a); a.click(); a.remove();
          setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
        });
      }
    }
  }
  desenharProximo();
  document.addEventListener("ibvs:agenda", desenharProximo);

  /* ---- Ano no rodapé ---- */
  var ano = document.querySelector("[data-ano]");
  if (ano) ano.textContent = new Date().getFullYear();

  /* ---- Formulários (oração e contato) ----
     Vão para a caixa de entrada do administrador (tabela mensagens, pelo conteudo.js). */
  Array.prototype.forEach.call(document.querySelectorAll("form[data-forma]"), function (forma) {
    forma.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!forma.checkValidity()) { forma.reportValidity(); return; }
      var recado = forma.querySelector(".recado"), botao = forma.querySelector("[type=submit]");
      var dizer = function (texto, certo) {
        if (!recado) return;
        recado.className = "recado is-visivel recado--" + (certo ? "ok" : "erro");
        recado.textContent = texto;
      };
      var f = forma.elements;
      var valor = function (nome) { return f[nome] ? String(f[nome].value || "").trim() : ""; };
      var oracao = forma.getAttribute("data-forma") === "oracao";
      var dados = {
        tipo: oracao ? "oracao" : "contato",
        nome: valor("nome"), contato: valor("contato") || valor("email"),
        assunto: valor("assunto"), texto: valor(oracao ? "pedido" : "mensagem")
      };
      if (!window.Site) { dizer("Não deu para enviar. Fale pelo grupo da igreja no WhatsApp."); return; }
      if (botao) botao.disabled = true;
      dizer("Enviando…", true);
      Site.enviar("mensagens", dados).then(function () {
        forma.reset();
        var feito = oracao && forma.parentNode.querySelector(".carta__feito");
        if (feito) {
          dizer("", true); recado.className = "recado";
          forma.hidden = true; feito.hidden = false;
          feito.focus({ preventScroll: true });
          feito.scrollIntoView({ block: "center" });
          return;
        }
        dizer(oracao ? "Recebemos o seu pedido. Vamos orar por você." : "Recebemos a sua mensagem. Obrigado por escrever.", true);
      }, function (erro) { dizer(erro.message + " Seu texto continua na tela."); })
        .then(function () { if (botao) botao.disabled = false; });
    });
  });

  Array.prototype.forEach.call(document.querySelectorAll("[data-outro-pedido]"), function (b) {
    b.addEventListener("click", function () {
      var carta = b.closest(".carta");
      carta.querySelector(".carta__feito").hidden = true;
      carta.querySelector("form").hidden = false;
      carta.querySelector("textarea").focus();
    });
  });

  /* ---- Copiar (chave PIX, endereço) ---- */
  Array.prototype.forEach.call(document.querySelectorAll("[data-copiar]"), function (botao) {
    botao.addEventListener("click", function () {
      var valor = botao.getAttribute("data-copiar");
      var antes = botao.textContent;
      var semCopia = botao.getAttribute("data-sem-copia") || "Copie a chave acima";
      var avisa = function (texto) {
        botao.textContent = texto;
        setTimeout(function () { botao.textContent = antes; }, 2500);
      };
      if (!navigator.clipboard) { avisa(semCopia); return; }
      navigator.clipboard.writeText(valor).then(function () {
        avisa(botao.getAttribute("data-copiado") || "Chave copiada");
      }, function () { avisa(semCopia); });
    });
  });
  /* Vídeos do YouTube: o player só carrega ao tocar (poupa dados) e cresce a partir do cartão até o
     centro da tela. Ao fechar (X, Esc, toque fora ou o "voltar"), volta para o cartão. */
  var janelaYt = null;
  function caminhoYt(cartao, caixa) {
    var de = cartao.getBoundingClientRect(), para = caixa.getBoundingClientRect();
    return 'translate(' + (de.left - para.left) + 'px,' + (de.top - para.top) + 'px) scale(' + (de.width / para.width) + ',' + (de.height / para.height) + ')';
  }
  function podeAnimarYt() {
    return !!document.body.animate && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }
  function teclaYt(e) {
    if (!janelaYt) return;
    if (e.key === 'Escape') { e.preventDefault(); fechaYt(); }
  }
  function fechaYt(peloVoltar) {
    var y = janelaYt;
    if (!y) return;
    janelaYt = null;
    document.removeEventListener('keydown', teclaYt);
    if (peloVoltar !== true && history.state && history.state.video) history.back();
    var acabar = function () {
      y.janela.remove();
      y.botao.style.visibility = '';
      document.documentElement.classList.remove('reel-aberto');
      y.botao.focus({ preventScroll: true });
    };
    y.quadro.remove();
    if (!podeAnimarYt() || !y.botao.isConnected) { acabar(); return; }
    y.janela.classList.add('yt--saindo');
    y.caixa.animate([{ transform: 'none' }, { transform: caminhoYt(y.botao, y.caixa) }],
      { duration: 380, easing: 'cubic-bezier(.4, 0, .2, 1)', fill: 'forwards' }).onfinish = acabar;
  }
  function abreYt(b) {
    if (janelaYt) return;
    var titulo = b.getAttribute('data-titulo');
    var j = document.createElement('div');
    j.className = 'yt'; j.setAttribute('role', 'dialog'); j.setAttribute('aria-modal', 'true'); j.setAttribute('aria-label', titulo);
    var fundo = document.createElement('div'); fundo.className = 'yt__fundo';
    fundo.addEventListener('click', function () { fechaYt(); });
    var caixa = document.createElement('div'); caixa.className = 'yt__caixa';
    var capa = b.querySelector('img');
    if (capa) caixa.style.backgroundImage = 'url("' + (capa.currentSrc || capa.src) + '")';
    var fechar = document.createElement('button');
    fechar.type = 'button'; fechar.className = 'reel__fechar yt__fechar'; fechar.setAttribute('aria-label', 'Fechar vídeo');
    fechar.innerHTML = '<span aria-hidden="true"></span>';
    fechar.addEventListener('click', function () { fechaYt(); });
    var f = document.createElement('iframe');
    f.src = 'https://www.youtube-nocookie.com/embed/' + b.getAttribute('data-yt') + '?autoplay=1&rel=0';
    f.title = titulo;
    f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    f.allowFullscreen = true;
    f.className = 'yt__quadro';
    f.addEventListener('load', function () { f.classList.add('yt__quadro--pronto'); });
    caixa.appendChild(f);
    j.appendChild(fundo); j.appendChild(caixa); j.appendChild(fechar);
    document.body.appendChild(j);
    janelaYt = { janela: j, caixa: caixa, quadro: f, botao: b };
    document.documentElement.classList.add('reel-aberto');
    document.addEventListener('keydown', teclaYt);
    history.pushState({ video: true }, '');
    if (podeAnimarYt()) {
      caixa.animate([{ transform: caminhoYt(b, caixa) }, { transform: 'none' }], { duration: 520, easing: 'cubic-bezier(.22, 1, .36, 1)' });
    }
    b.style.visibility = 'hidden';
    fechar.focus({ preventScroll: true });
  }
  window.addEventListener('popstate', function () { fechaYt(true); });
  function ligarVideo(b) {
    b.addEventListener('click', function () { abreYt(b); });
  }
  document.querySelectorAll('.video__tocar').forEach(ligarVideo);

  /* Monta um cartão de vídeo a partir de um item de dados/videos.json */
  function montarVideo(v) {
    var art = document.createElement('article');
    art.className = 'video'; if (v.tag) art.setAttribute('data-tag', v.tag);
    var b = document.createElement('button');
    b.className = 'video__tocar';
    b.type = 'button';
    b.setAttribute('data-yt', v.id);
    b.setAttribute('data-titulo', v.titulo);
    b.setAttribute('aria-label', 'Assistir: ' + v.titulo);
    var img = document.createElement('img');
    img.src = 'https://i.ytimg.com/vi/' + v.id + '/hqdefault.jpg';
    img.width = 480; img.height = 360; img.loading = 'lazy'; img.decoding = 'async';
    // a miniatura surge num fundido quando chega, em vez de estalar
    img.className = 'video__capa';
    img.onload = img.onerror = function () { img.classList.add('video__capa--pronta'); }; img.alt = '';
    var play = document.createElement('span');
    play.className = 'video__play';
    play.setAttribute('aria-hidden', 'true');
    b.appendChild(img); b.appendChild(play);
    ligarVideo(b);
    var h = document.createElement('h3'); h.textContent = v.titulo;
    var p = document.createElement('p'); p.textContent = v.texto;
    art.appendChild(b); art.appendChild(h); art.appendChild(p);
    return art;
  }

  /* Vídeos: lê dados/videos.json. Na home (data-rodizio) mostra N e troca a cada visita;
     em assista.html (data-todos) mostra todos, com filtro e "ver mais". Se falhar, fica o HTML. */
  var blocoVideos = document.querySelector('.videos[data-rodizio], .videos[data-todos]');
  if (blocoVideos && window.fetch) {
    var rVid = (document.querySelector('script[src$="main.js"]').getAttribute('src') || '').replace('assets/js/main.js', '');
    // a lista é a que o administrador cuida (tabela videos); o arquivo é a reserva
    var doArquivo = function () {
      return fetch(rVid + 'dados/videos.json', { cache: 'no-cache' }).then(function (r) { return r.json(); });
    };
    var doBanco = function () {
      if (!window.BANCO || !BANCO.url) return doArquivo();
      return fetch(BANCO.url + '/rest/v1/videos?select=id,titulo,texto,tag&order=criado.desc', { headers: { apikey: BANCO.chave } })
        .then(function (r) { return r.ok ? r.json() : Promise.reject(); })
        .then(function (itens) { return itens.length ? { itens: itens } : doArquivo(); })
        .catch(doArquivo);
    };
    // em Assista a lista sai dos arquivos do site, sem esperar o banco nem as miniaturas; o banco é conferido por trás
    var todosDeUma = blocoVideos.hasAttribute('data-todos');
    var mostrarGrade = function () { blocoVideos.classList.add('videos--pronta'); };
    // na home as miniaturas escritas no HTML esperam a lista: o rodízio costuma trocá-las, e baixar as duas levas gasta dados
    var reservas = todosDeUma ? [] : Array.prototype.map.call(blocoVideos.querySelectorAll('img[src]'), function (img) {
      var src = img.getAttribute('src'); img.removeAttribute('src');
      return function () { if (!img.getAttribute('src')) img.setAttribute('src', src); };
    });
    var soltarReservas = function () { reservas.forEach(function (f) { f(); }); };
    if (reservas.length) setTimeout(soltarReservas, 4000);
    if (todosDeUma) setTimeout(mostrarGrade, 8000);
    // em Assista entram também os cultos ao vivo do canal (dados/aovivo.json: id, título, descrição, filtro, data)
    var aoVivo = !todosDeUma ? Promise.resolve([]) : fetch(rVid + 'dados/aovivo.json')
      .then(function (r) { return r.ok ? r.json() : []; })
      .catch(function () { return []; });
    var bancoDepois = todosDeUma ? doBanco() : null;
    Promise.all([todosDeUma ? doArquivo().catch(function () { return bancoDepois; }) : doBanco(), aoVivo])
      .then(function (partes) {
        var d = partes[0];
        var lista = (d.itens || []).filter(function (v) { return v.id && v.titulo; });
        if (lista.length < 3) { soltarReservas(); mostrarGrade(); return; }
        if (blocoVideos.hasAttribute('data-rodizio')) {
          var n = parseInt(blocoVideos.getAttribute('data-rodizio'), 10) || 3;
          var ini = 0;
          try {
            ini = parseInt(localStorage.getItem('ibvs-video-ini') || '0', 10) % lista.length;
            localStorage.setItem('ibvs-video-ini', String((ini + n) % lista.length));
          } catch (e) {}
          var escolhidos = [];
          for (var i = 0; i < n; i++) escolhidos.push(lista[(ini + i) % lista.length]);
          blocoVideos.textContent = '';
          escolhidos.forEach(function (v) { blocoVideos.appendChild(montarVideo(v)); });
          return;
        }
        var comAoVivo = function (itens) {
          var tem = {}, junta = itens.filter(function (v) { return v.id && v.titulo; });
          junta.forEach(function (v) { tem[v.id] = true; });
          partes[1].forEach(function (v) {
            if (!tem[v[0]]) junta.push({ id: v[0], titulo: v[1], texto: v[2], tag: v[3], data: v[4] });
          });
          return junta;
        };
        var assinatura = function (l) {
          return l.map(function (v) { return [v.id, v.titulo, v.texto, v.tag].join('|'); }).sort().join('\n');
        };
        lista = comAoVivo(lista);
        var filtros = document.querySelector('.filtros');
        var POR_VEZ = 24, limite = POR_VEZ;
        var mais = document.createElement('p');
        mais.className = 'videos__mais';
        mais.innerHTML = '<button type="button" class="acao acao--linha">Ver mais cultos</button>';
        blocoVideos.parentNode.insertBefore(mais, blocoVideos.nextSibling);
        var tag = 'Todas';
        var semPonto = function (t) { return (t || '').replace(/\.\s*$/, ''); };
        var maiuscula = function (t) { return t.charAt(0).toUpperCase() + t.slice(1); };
        /* Ordem de lançamento no YouTube, do mais novo para o mais antigo. O YouTube não informa a data
           sem chave de API, então ela fica aqui (até o minuto). Vídeo cadastrado depois, ainda sem data, vem primeiro. */
        var lancado = {
          'sXcTBNleJFc': '2025-05-20 22:00', '6AxgsadSyek': '2025-02-18 22:30', 'nMLjfGqogL0': '2025-01-10 13:19',
          'Fwk4KccUd0Y': '2025-01-07 20:54', 'vvZzB0avITM': '2025-01-07 20:43', 'p0MnLr0j-Fw': '2024-12-18 20:08',
          'dWbxgb2Q2eA': '2024-12-18 20:08', 'ekPfpogA75g': '2024-12-18 20:08', 'HeKiyAbZsyw': '2024-08-26 13:23',
          'knmZgjMO-xE': '2024-08-26 13:15', '269Lu1vppuc': '2024-08-26 00:43', 'yMoQVHxl2lw': '2024-08-25 18:44',
          'v6r6C7MMrv8': '2023-10-10 01:37', 'TuOsxZ2Zwe8': '2023-09-20 21:15', 'RnpPczUu9xA': '2023-09-05 01:31',
          'S_RCIyL6RiA': '2023-06-08 20:28', 'JUZLA9wTyv8': '2022-08-18 21:00', 'SeqZv9G-zTA': '2022-08-18 21:00',
          'BZ5hgmId3mE': '2022-08-18 21:00', 'z5phUms3emQ': '2022-08-18 21:00', 'IKOM81cNayM': '2021-03-22 16:10',
          's-9DjurSrDc': '2020-12-31 23:05', 'PNMZJUIYX3g': '2020-05-14 17:32'
        };
        // empate (subidos no mesmo minuto): ordem do título e da descrição (sessão 1, 2, 3...)
        function ordenar(vis) {
          return vis.sort(function (x, y) {
            var dx = lancado[x.id] || x.data || '9', dy = lancado[y.id] || y.data || '9';
            if (dx !== dy) return dx < dy ? 1 : -1;
            return (x.titulo + x.texto).localeCompare(y.titulo + y.texto, 'pt');
          });
        }
        function desenhar(animar) {
          var vis = lista.filter(function (v) { return tag === 'Todas' || v.tag === tag; });
          blocoVideos.textContent = '';
          ordenar(vis);
          juntar(vis, 0, animar);
        }
        function juntar(vis, de, animar) {
          vis.slice(de, limite).forEach(function (v, i) {
            var el = montarVideo(v);
            if (animar) { el.classList.add('video--entra'); el.style.setProperty('--i', Math.min(i, 8)); }
            blocoVideos.appendChild(el);
          });
          mais.hidden = vis.length <= limite;
        }
        mais.firstChild.addEventListener('click', function () {
          var de = limite;
          limite += POR_VEZ;
          juntar(ordenar(lista.filter(function (v) { return tag === 'Todas' || v.tag === tag; })), de, true);
          var novo = blocoVideos.children[de] && blocoVideos.children[de].querySelector('button');
          if (novo) novo.focus({ preventScroll: true });
        });
        if (filtros) {
          // "Cultos" não vira filtro: tudo ali é culto. Esses vídeos aparecem em Todas
          var tags = ['Todas'], ordem = ['Celebração', 'Edificação', 'Oração', 'Estudos', 'Conferências', 'Mulheres', 'Homens', 'Jovens', 'Casais'];
          lista.forEach(function (v) { if (v.tag && v.tag !== 'Cultos' && tags.indexOf(v.tag) < 0) tags.push(v.tag); });
          var peso = function (t) { if (t === 'Todas') return -1; var i = ordem.indexOf(t); return i < 0 ? 99 : i; };
          tags.sort(function (a, b) { return peso(a) - peso(b); });
          filtros.textContent = '';
          tags.forEach(function (t) {
            var b = document.createElement('button');
            b.type = 'button'; b.className = 'filtro'; b.textContent = t;
            b.setAttribute('aria-pressed', t === tag ? 'true' : 'false');
            b.addEventListener('click', function () {
              tag = t;
              limite = POR_VEZ;
              filtros.querySelectorAll('.filtro').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
              desenhar(true);
              // no celular os filtros rolam para o lado: traz o escolhido para o meio
              b.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'auto' });
            });
            filtros.appendChild(b);
          });
          filtros.addEventListener('scroll', function () {
            filtros.classList.toggle('filtros--rolou', filtros.scrollLeft > 4);
          }, { passive: true });
          filtros.hidden = false;
        }
        desenhar(true);
        mostrarGrade();
        if (bancoDepois) bancoDepois.then(function (b) {
          var nova = comAoVivo(b.itens || []);
          if (assinatura(nova) === assinatura(lista)) return;
          lista = nova;
          desenhar(false);
        }, function () {});
      })
      .catch(function () { soltarReservas(); mostrarGrade(); });
  }

  /* Culto ao vivo: se o canal estiver transmitindo, um aviso aparece no pé da tela e o vídeo toca no próprio site.
     Precisa de uma chave da API de dados do YouTube, travada para o endereço do site no Google Cloud (por isso pode ficar aqui);
     sem chave, nada é consultado. Cada consulta gasta 2 das 10.000 unidades diárias e a resposta vale por 2 minutos. */
  (function () {
    var CHAVE_YOUTUBE = 'AIzaSyAmYVQJh5fmcVOkTWaOaPNVMo8pG8h2It8'; // projeto "Site IBVS" no Google Cloud; só vale no site e em localhost:5599
    var ENVIOS = 'UUkRlJ3Hdl5txRkcqrfHOSuQ'; // lista de envios do canal (o id do canal com UU no lugar de UC)
    if (!CHAVE_YOUTUBE || !window.fetch) return;
    var aviso = null, dispensado = '';
    var guardar = function (nome, valor) { try { sessionStorage.setItem(nome, valor); } catch (e) {} };
    var lembrar = function (nome) { try { return sessionStorage.getItem(nome); } catch (e) { return null; } };
    var api = function (caminho) {
      return fetch('https://www.googleapis.com/youtube/v3/' + caminho + '&key=' + CHAVE_YOUTUBE)
        .then(function (r) { return r.ok ? r.json() : Promise.reject(); });
    };
    function consultar() {
      var salvo = null;
      try { salvo = JSON.parse(lembrar('ibvs-ao-vivo')); } catch (e) {}
      if (salvo && Date.now() - salvo.quando < 120000) return Promise.resolve(salvo.video);
      return api('playlistItems?part=contentDetails&maxResults=15&playlistId=' + ENVIOS)
        .then(function (d) {
          return api('videos?part=snippet&id=' + d.items.map(function (i) { return i.contentDetails.videoId; }).join(','));
        })
        .then(function (d) {
          var v = d.items.filter(function (i) { return i.snippet.liveBroadcastContent === 'live'; })[0];
          var video = v ? { id: v.id, titulo: v.snippet.title } : null;
          guardar('ibvs-ao-vivo', JSON.stringify({ quando: Date.now(), video: video }));
          return video;
        });
    }
    function tirar() { if (aviso) { aviso.remove(); aviso = null; } }
    function mostrar(video) {
      if (janelaYt) return; // assistindo: não mexe
      if (!video || video.id === (dispensado || lembrar('ibvs-ao-vivo-fechado'))) { tirar(); return; }
      if (aviso && aviso.getAttribute('data-video') === video.id) return;
      tirar();
      aviso = document.createElement('aside');
      aviso.className = 'transmissao';
      aviso.setAttribute('data-video', video.id);
      aviso.setAttribute('aria-label', 'Culto ao vivo');
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'transmissao__tocar';
      b.setAttribute('data-yt', video.id);
      b.setAttribute('data-titulo', video.titulo);
      var img = document.createElement('img');
      img.src = 'https://i.ytimg.com/vi/' + video.id + '/mqdefault.jpg';
      img.width = 320; img.height = 180; img.alt = '';
      var texto = document.createElement('span');
      var selo = document.createElement('strong'); selo.textContent = 'Ao vivo agora';
      var nome = document.createElement('span'); nome.textContent = video.titulo;
      texto.appendChild(selo); texto.appendChild(nome);
      b.appendChild(img); b.appendChild(texto);
      ligarVideo(b);
      var x = document.createElement('button');
      x.type = 'button'; x.className = 'transmissao__fechar'; x.textContent = '×';
      x.setAttribute('aria-label', 'Dispensar o aviso de culto ao vivo');
      x.addEventListener('click', function () {
        dispensado = video.id; guardar('ibvs-ao-vivo-fechado', video.id); tirar();
      });
      aviso.appendChild(b); aviso.appendChild(x);
      document.body.appendChild(aviso);
    }
    function conferir() { if (!document.hidden) consultar().then(mostrar, function () {}); }
    conferir();
    setInterval(conferir, 180000);
    document.addEventListener('visibilitychange', conferir);
  })();

  /* Reels do Instagram: abrem numa janela por cima da página (a página não muda de tamanho nem de posição).
     O player oficial só carrega ao tocar (ele traz scripts e cookies do Instagram).
     Fecha com o X, com Esc ou tocando fora; o vídeo para e o foco volta para o cartão que foi tocado. */
  var janelaReel = null, abriuReel = null;
  function teclaReel(e) {
    if (!janelaReel) return;
    if (e.key === 'Escape') { e.preventDefault(); fechaReel(); return; }
    if (e.key !== 'Tab') return;
    var itens = janelaReel.querySelectorAll('button, a[href]');
    if (!itens.length) return;
    var primeiro = itens[0], ultimo = itens[itens.length - 1];
    if (e.shiftKey && document.activeElement === primeiro) { e.preventDefault(); ultimo.focus(); }
    else if (!e.shiftKey && document.activeElement === ultimo) { e.preventDefault(); primeiro.focus(); }
  }
  function fechaReel(peloVoltar) {
    if (!janelaReel) return;
    janelaReel.remove(); janelaReel = null;
    // fechou pelo X, Esc ou toque fora: desfaz a entrada que abreReel criou no histórico
    if (peloVoltar !== true && history.state && history.state.reel) history.back();
    document.documentElement.classList.remove('reel-aberto');
    document.removeEventListener('keydown', teclaReel);
    if (abriuReel) { abriuReel.focus({ preventScroll: true }); abriuReel = null; }
  }
  function abreReel(b) {
    var cam = (b.getAttribute('data-ig') || '').replace(/^[^/]+\//, '');
    if (!/^(reel|p)\/[\w-]+$/.test(cam) || janelaReel) return;
    var titulo = b.getAttribute('data-titulo') || 'Vídeo do Instagram';
    abriuReel = b;
    var j = document.createElement('div');
    j.className = 'reel'; j.setAttribute('role', 'dialog'); j.setAttribute('aria-modal', 'true'); j.setAttribute('aria-label', titulo);
    var fundo = document.createElement('div'); fundo.className = 'reel__fundo';
    fundo.addEventListener('click', function () { fechaReel(); });
    var caixa = document.createElement('div'); caixa.className = 'reel__caixa';
    var fechar = document.createElement('button');
    fechar.type = 'button'; fechar.className = 'reel__fechar'; fechar.setAttribute('aria-label', 'Fechar vídeo');
    fechar.innerHTML = '<span aria-hidden="true"></span>';
    fechar.addEventListener('click', function () { fechaReel(); });
    var f = document.createElement('iframe');
    f.className = 'reel__quadro'; f.src = 'https://www.instagram.com/' + cam + '/embed'; f.title = titulo;
    f.setAttribute('allowtransparency', 'true');
    f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; f.allowFullscreen = true;
    var l = document.createElement('a');
    l.className = 'reel__link'; l.href = 'https://www.instagram.com/' + cam + '/'; l.target = '_blank'; l.rel = 'noopener';
    l.textContent = 'Ver no Instagram';
    caixa.appendChild(fechar); caixa.appendChild(f); caixa.appendChild(l);
    j.appendChild(fundo); j.appendChild(caixa);
    document.body.appendChild(j);
    janelaReel = j;
    document.documentElement.classList.add('reel-aberto');
    document.addEventListener('keydown', teclaReel);
    history.pushState({ reel: true }, '');
    fechar.focus({ preventScroll: true });
  }
  window.addEventListener('popstate', function () { fechaReel(true); });
  document.querySelectorAll('.insta__tocar').forEach(function (b) {
    b.addEventListener('click', function () { abreReel(b); });
  });

  /* Reels novos: dados/reels.json é mantido pelo GitHub Actions (scripts/atualizar_reels.py).
     Para cada grade com data-reels="perfil", os Reels que a página ainda não tem entram no alto,
     com o molde de um cartão de vídeo que já existe nela (no máximo 4 novos). Sem JSON, sem
     cartão de molde ou sem rede, a página fica como está escrita no HTML. */
  document.querySelectorAll('.insta-grade[data-reels]').forEach(function (grade) {
    var molde = grade.querySelector('.insta--video');
    var img0 = molde && molde.querySelector('.insta__capa img');
    if (!molde || !img0 || !window.fetch) return;
    var prefixo = (img0.getAttribute('src') || '').split('assets/')[0];
    fetch(prefixo + 'dados/reels.json', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : {}; }).then(function (d) {
      var perfil = grade.getAttribute('data-reels');
      var lista = ((d && d.perfis) || {})[perfil] || [];
      var tem = {};
      grade.querySelectorAll('[data-ig]').forEach(function (b) { tem[(b.getAttribute('data-ig') || '').split('/').pop()] = 1; });
      var novos = lista.filter(function (r) { return r && r.codigo && r.capa && !tem[r.codigo]; }).slice(0, 4);
      novos.reverse().forEach(function (r) {
        var c = molde.cloneNode(true), b = c.querySelector('.insta__tocar');
        b.setAttribute('data-ig', perfil + '/reel/' + r.codigo);
        b.setAttribute('data-titulo', r.titulo);
        b.setAttribute('aria-label', 'Assistir aqui: ' + r.titulo);
        var im = b.querySelector('.insta__capa img');
        im.src = prefixo + r.capa; im.alt = ''; im.removeAttribute('srcset');
        c.querySelector('h3').textContent = r.titulo;
        var ps = c.querySelectorAll('p');
        for (var i = 0; i < ps.length; i++) { if (i === 0 && r.texto) ps[i].textContent = r.texto; else ps[i].remove(); }
        var v = c.querySelector('.vinculo');
        if (v) v.href = 'https://www.instagram.com/' + perfil + '/reel/' + r.codigo + '/';
        b.addEventListener('click', function () { abreReel(b); });
        grade.insertBefore(c, grade.firstChild);
      });
    }).catch(function () {});
  });

  /* Novidades: primeiro os avisos publicados em paginas/admin.html (tabela avisos),
     depois dados/novidades.json (atualizado todo dia pelo GitHub Actions).
     Cada item vale até o campo "ate" (AAAA-MM-DD) ou, sem ele, por 60 dias a partir
     de "data". Sem nenhum item em dia, a seção continua escondida. */
  var blocoNovidades = document.querySelector('.novidades');
  if (blocoNovidades && window.fetch) {
    var raiz = blocoNovidades.getAttribute('data-raiz') || '';
    var avisosDoBanco = function () {
      if (!window.BANCO || !BANCO.url) return Promise.resolve([]);
      var d = new Date(), hojeAqui = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
      var q = 'avisos?select=titulo,texto,imagem,link,publico&ate=gte.' + hojeAqui + '&order=criado.desc&limit=6';
      var visitante = function () {
        return fetch(BANCO.url + '/rest/v1/' + q, { headers: { apikey: BANCO.chave } })
          .then(function (r) { return r.ok ? r.json() : []; });
      };
      // na área do membro (conta.js presente) vêm também os avisos só para quem entrou
      return (window.Conta && Conta.usuario() ? Conta.pedir('GET', q).catch(visitante) : visitante())
        .catch(function () { return []; });
    };
    var doInstagram = function () {
      return fetch(raiz + 'dados/novidades.json', { cache: 'no-cache' })
        .then(function (r) { return r.ok ? r.json() : {}; })
        .catch(function () { return {}; });
    };
    var mostrarNovidades = function () {
      Promise.all([avisosDoBanco(), doInstagram()]).then(function (partes) {
        var avisos = partes[0] || [], d = partes[1];
        var isoLocal = function (x) { return x.getFullYear() + '-' + ('0' + (x.getMonth() + 1)).slice(-2) + '-' + ('0' + x.getDate()).slice(-2); };
        var hojeIso = isoLocal(new Date());
        var validade = function (i) {
          if (i.ate) return i.ate;
          var x = new Date(i.data + 'T12:00:00');
          if (isNaN(x)) return '';
          x.setDate(x.getDate() + 60);
          return isoLocal(x);
        };
        var itens = avisos.map(function (a) {
          return { aviso: true, titulo: a.titulo, texto: a.texto, imagem: a.imagem, link: a.link,
            etiqueta: a.publico === 'membros' ? 'Só para membros' : 'Aviso' };
        }).concat((d.itens || []).filter(function (i) { return i.titulo && i.link && validade(i) >= hojeIso; })).slice(0, 6);
        if (!itens.length) return;
        var rotulo = { igreja: 'da igreja', imersao: 'do Imersão', arca: 'da Arca', lumi: 'do Lumi' };
        var tema = /^(imersao|arca|lumi|igreja)$/;
        blocoNovidades.textContent = '';
        itens.forEach(function (i) {
          var a = document.createElement('article');
          a.className = 'novidade' + (tema.test(i.tema) ? ' novidade--' + i.tema : '') + (i.aviso ? ' novidade--aviso' : '');
          // imagem de aviso só vale se veio do nosso armazenamento
          if (i.imagem && (!i.aviso || i.imagem.indexOf(BANCO.url + '/storage/v1/object/public/cartazes/') === 0)) {
            var im = document.createElement('img');
            im.className = 'novidade__arte'; im.loading = 'lazy'; im.alt = i.alt || '';
            im.src = (i.aviso ? '' : raiz) + i.imagem; a.appendChild(im);
          }
          function add(tag, cls, txt) {
            if (!txt) return;
            var e = document.createElement(tag); if (cls) e.className = cls;
            e.textContent = txt; a.appendChild(e);
          }
          add('p', 'novidade__tag', i.etiqueta);
          add('h3', '', i.titulo);
          add('p', '', i.texto);
          add('p', 'novidade__meta', i.meta);
          if (i.aviso ? /^https:\/\//.test(i.link) : /^https:\/\/(www\.)?instagram\.com\//.test(i.link)) {
            var l = document.createElement('a');
            l.className = 'vinculo'; l.rel = 'noopener'; l.target = '_blank'; l.href = i.link;
            l.textContent = i.aviso ? 'Saiba mais' : 'Ver no Instagram ' + (rotulo[i.tema] || '');
            a.appendChild(l);
          }
          blocoNovidades.appendChild(a);
        });
        var secaoNovidades = blocoNovidades.closest('#novidades');   // home: a seção; membro: o bloco
        if (secaoNovidades) secaoNovidades.hidden = false;
      }).catch(function () {});
    };
    // espera o conta.js (vem depois deste arquivo) para saber se há alguém logado
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mostrarNovidades);
    else mostrarNovidades();
  }

  /* Adianta o que a próxima página vai pedir: ao apontar, focar ou tocar num link do
     menu, o navegador já busca a página. Só
     acontece com intenção, para não gastar dados de quem não clicou. */
  (function () {
    var feitos = {};
    function adianta(url, tipo) {
      if (feitos[url]) return; feitos[url] = 1;
      var l = document.createElement('link');
      l.rel = 'prefetch'; l.href = url; if (tipo) l.as = tipo;
      document.head.appendChild(l);
    }
    function alvo(e) {
      var a = e.target.closest && e.target.closest('#menu a[href]');
      if (!a || a.origin !== location.origin || a.pathname === location.pathname) return;
      adianta(a.href);
      var nome = a.pathname.split('/').pop();
      if (nome === 'contato.html') ['https://maps.google.com', 'https://www.google.com'].forEach(function (o) {
        if (feitos[o]) return; feitos[o] = 1;
        var c = document.createElement('link'); c.rel = 'preconnect'; c.href = o; if (o.indexOf('www') > -1) c.crossOrigin = '';
        document.head.appendChild(c);
      });
    }
    ['pointerover', 'focusin', 'touchstart'].forEach(function (ev) {
      document.addEventListener(ev, alvo, { passive: true });
    });
  })();


  /* ---------- Imersão: próximo terceiro sábado, 19h ---------- */
  var dataImersao = document.querySelector("[data-terceiro-sabado]");
  if (dataImersao) {
    var terceiroSabado = function (ano, mes) {
      var d = new Date(ano, mes, 1, 19, 0);
      d.setDate(1 + (6 - d.getDay() + 7) % 7 + 14);
      return d;
    };
    var hojeImersao = new Date();
    var proximaImersao = terceiroSabado(hojeImersao.getFullYear(), hojeImersao.getMonth());
    // depois de três horas de encontro, já mostra o do mês seguinte
    if (hojeImersao - proximaImersao > 3 * 3600e3) proximaImersao = terceiroSabado(hojeImersao.getFullYear(), hojeImersao.getMonth() + 1);
    dataImersao.textContent = "Sábado, " + proximaImersao.toLocaleDateString("pt-BR", { day: "numeric", month: "long" }) + ", 19h";
  }
})();

/* Banner da home e do Quem somos: as fotos se alternam em fundido a cada 6 s. Só a primeira vem com a
   página; as outras carregam depois (e não carregam com a economia de dados ligada).
   Parado com prefers-reduced-motion e com a aba escondida. */
(function () {
  (function () {
  var foto = document.querySelector(".alvorada__foto, .qs-fundo");
  if (!foto) return;
  var imgs = [].slice.call(foto.querySelectorAll("img"));
  if (imgs.length < 2) return;
  var conexao = navigator.connection;
  if (conexao && conexao.saveData) return;
  var reduzido = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduzido) return;
  var atual = 0, tempo = null;
  var pronta = function (im) { return im.complete && im.naturalWidth > 0; };
  var carrega = function () {
    imgs.forEach(function (im) { var s = im.getAttribute("data-src"); if (s) { im.src = s; im.removeAttribute("data-src"); } });
    iniciar();
  };
  var passa = function () {
    for (var k = 1; k < imgs.length; k++) {
      var j = (atual + k) % imgs.length;
      if (!pronta(imgs[j])) continue;
      var velha = imgs[atual];
      velha.classList.remove("ativa"); velha.classList.add("saindo");
      imgs[j].classList.add("ativa");
      setTimeout(function () { velha.classList.remove("saindo"); }, 1500);
      atual = j;
      return;
    }
  };
  var iniciar = function () { if (!tempo) tempo = setInterval(function () { if (!document.hidden) passa(); }, 6000); };
  if (document.readyState === "complete") setTimeout(carrega, 800);
  else window.addEventListener("load", function () { setTimeout(carrega, 800); });

  })();
  /* "Assistir última mensagem": leva ao culto ao vivo mais recente do canal (dados/aovivo.json, o mais novo vem primeiro).
     O link do HTML já aponta para o último conhecido; aqui só se confere com a lista. */
  (function () {
    var a = document.querySelector('[data-ultima]');
    if (!a) return;
    fetch('dados/aovivo.json').then(function (r) { return r.ok ? r.json() : []; }).then(function (l) {
      var novo = null;
      (l || []).forEach(function (x) { if (x && x[0] && (!novo || String(x[4] || '') > String(novo[4] || ''))) novo = x; });
      if (novo) a.href = 'https://www.youtube.com/watch?v=' + encodeURIComponent(novo[0]);
    }).catch(function () {});
  })();
  /* Capa do vídeo em destaque (a grande): o YouTube só dá 480x360 no hqdefault, que estoura quando esticado.
     Troca por uma versão maior (maxresdefault 1280x720, ou sddefault 640x480) se ela existir; senão fica a atual. */
  (function () {
    var bloco = document.querySelector('.videos[data-rodizio]');
    if (!bloco) return;
    function maior(img, id, tamanhos) {
      if (!tamanhos.length) return;
      var t = new Image();
      t.onload = function () { if (t.naturalWidth > 480) img.src = t.src; else maior(img, id, tamanhos.slice(1)); };
      t.onerror = function () { maior(img, id, tamanhos.slice(1)); };
      t.src = 'https://i.ytimg.com/vi/' + id + '/' + tamanhos[0] + '.jpg';
    }
    function melhora() {
      var b = bloco.querySelector('.video:first-child .video__tocar[data-yt]');
      if (!b || b.hasAttribute('data-capa-grande')) return;
      var img = b.querySelector('img'), id = b.getAttribute('data-yt');
      if (!img || !id) return;
      b.setAttribute('data-capa-grande', '');
      maior(img, id, ['maxresdefault', 'sddefault']);
    }
    melhora();
    new MutationObserver(melhora).observe(bloco, { childList: true });
  })();
})();
