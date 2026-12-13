/* ==========================================================
   IBVS — Igreja Batista Vale do Senhor
   ========================================================== */
(function () {
  "use strict";

  /* ---- Vinheta de abertura (só na home) ----
     A animação dura 6s (variável --tempo no CSS) e some em seguida.
     Roda uma vez por sessão do navegador.
     Para rodar sempre, troque a linha do sessionStorage por: var jaViu = false; */
  var vinheta = document.getElementById("vinheta");
  if (vinheta) {
    var jaViu = false;
    try { jaViu = sessionStorage.getItem("ibvs-vinheta") === "1"; } catch (e) {}

    var semMovimento = window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (jaViu || semMovimento) {
      vinheta.remove();
      vinheta = null;
    } else {
      document.body.classList.add("vinheta-ativa");
      try { sessionStorage.setItem("ibvs-vinheta", "1"); } catch (e) {}

      var encerrada = false;
      var encerrar = function () {
        if (encerrada || !vinheta) return;
        encerrada = true;
        // a home entra em cena por baixo da porta que se dissolve
        document.body.classList.add("vinheta-fim");
        vinheta.classList.add("vinheta--saindo");
        setTimeout(function () {
          if (vinheta) vinheta.remove();
          vinheta = null;
          document.body.classList.remove("vinheta-ativa");
        }, 950);
      };

      var pular = document.getElementById("pular-vinheta");
      if (pular) pular.addEventListener("click", encerrar);

      // Quando a porta termina de crescer e cobre a tela, a vinheta some e
      // deixa o site aparecer. O setTimeout é a rede de segurança.
      var nome = vinheta.querySelector(".vinheta__nome");
      if (nome) nome.addEventListener("animationend", function () { setTimeout(encerrar, 500); });
      setTimeout(encerrar, 3200);
    }
  }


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
  atualizarRolagem();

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
    var trocando = false;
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
      if (!velho || semAnimar || reduz || !palco) {
        if (velho) velho.hidden = true;
        novo.hidden = false;
        atual = id;
        return;
      }
      trocando = true;
      palco.style.height = palco.offsetHeight + "px";
      palco.style.setProperty("--dir", dir);
      velho.classList.add("painel--sai");
      setTimeout(function () {
        velho.hidden = true;
        velho.classList.remove("painel--sai");
        novo.hidden = false;
        var alvo = novo.offsetHeight;
        novo.classList.add("painel--entra");
        void palco.offsetHeight;
        palco.style.height = alvo + "px";
        atual = id;
        setTimeout(function () {
          novo.classList.remove("painel--entra");
          palco.style.height = "";
          trocando = false;
        }, 560);
      }, 140);
    };
    Array.prototype.forEach.call(abas, function (aba, i) {
      aba.addEventListener("click", function () {
        var id = aba.getAttribute("aria-controls");
        if (trocando) return;
        mostrar(id);
        history.replaceState(null, "", "#" + id);
      });
      aba.addEventListener("keydown", function (e) {
        var d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
        if (!d || trocando) return;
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
      document.getElementById("ano-titulo").textContent = "Agenda de " + anoAtual;
      var mesesCom = MESES.map(function (nome, m) {
        var itens = eventos.filter(function (e) { return e.ano === anoAtual && e.mes === m; })
                           .sort(function (a, b) { return a.dia - b.dia; });
        if (!itens.length) return "";
        var num = (m + 1 < 10 ? "0" : "") + (m + 1);
        return '<section class="ano__mes' + (m === hoje.getMonth() ? " ano__mes--agora" : "") + '" style="--i:' + m + '">' +
          '<span class="ano__num" aria-hidden="true">' + num + "</span><h3>" + nome + "</h3>" +
          "<ul>" + itens.map(function (e) { return "<li><b>" + e.dia + "</b>" + limpo(e.texto) + "</li>"; }).join("") + "</ul></section>";
      }).join("");
      var vemAi = eventos.some(function (e) { return e.ano === anoAtual && (e.mes > hoje.getMonth() || (e.mes === hoje.getMonth() && e.dia >= hoje.getDate())); });
      gradeAno.innerHTML = (vemAi ? "" : '<p class="ano__aviso">Por enquanto não há evento especial marcado daqui para o fim do ano. Os encontros da semana seguem nos mesmos horários.</p>') + mesesCom;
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
      var rotulo = dias === 0 ? "Hoje" : dias === 1 ? "Amanhã" : "Em " + dias + " dias";
      var nomeEl = melhor.linha.querySelector(".encontro__nome");
      var nome = nomeEl ? nomeEl.firstChild.textContent.trim() : "";
      var preencher = function (sel, texto) { var el = cartao.querySelector(sel); if (el && texto) el.textContent = texto; };
      var MESES_CURTOS = ["jan","fev","mar","abr","mai","jun","jul","ago","set","out","nov","dez"];
      preencher("[data-p-quando]", rotulo);
      preencher("[data-p-nome]", nome);
      preencher("[data-p-dia]", NOMES[melhor.dia]);
      preencher("[data-p-hora]", melhor.hora);
      preencher("[data-p-num]", String(melhor.quando.getDate()));
      preencher("[data-p-mes]", MESES_CURTOS[melhor.quando.getMonth()]);
      cartao.classList.toggle("proximo--hoje", dias === 0);
      proximo = { quando: melhor.quando, conhecida: melhor.conhecida, dia: melhor.dia, nome: nome };
      melhor.linha.classList.add("encontro--proximo");

      // contagem regressiva (só quando o horário já foi preenchido)
      var contagem = cartao.querySelector("[data-p-contagem]");
      var atualizarContagem = function () {
        if (!contagem) return;
        if (!melhor.conhecida) { contagem.innerHTML = rotulo + " &middot; horário a confirmar"; return; }
        var falta = Math.max(0, melhor.quando - new Date());
        var min = Math.floor(falta / 60000), h = Math.floor(min / 60), d = Math.floor(h / 24);
        if (falta === 0) { contagem.innerHTML = "<b>Está acontecendo agora</b>"; return; }
        if (d >= 1) contagem.innerHTML = "Começa em <b>" + d + (d === 1 ? " dia" : " dias") + "</b> e <b>" + (h % 24) + " h</b>";
        else if (h >= 1) contagem.innerHTML = "Começa em <b>" + h + "&nbsp;h " + (min % 60) + "&nbsp;min</b>";
        else contagem.innerHTML = "Começa em <b>" + min + "&nbsp;min</b>";
      };
      atualizarContagem();
      if (melhor.conhecida) relogio = setInterval(atualizarContagem, 30000);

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
        dizer(oracao ? "Recebemos o seu pedido. Vamos orar por você." : "Recebemos a sua mensagem. Obrigado por escrever.", true);
      }, function (erro) { dizer(erro.message + " Seu texto continua na tela."); })
        .then(function () { if (botao) botao.disabled = false; });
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
  /* Vídeos do YouTube: o player só carrega ao tocar (poupa dados) */
  function ligarVideo(b) {
    b.addEventListener('click', function () {
      var f = document.createElement('iframe');
      f.src = 'https://www.youtube-nocookie.com/embed/' + b.getAttribute('data-yt') + '?autoplay=1&rel=0';
      f.title = b.getAttribute('data-titulo');
      f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
      f.allowFullscreen = true;
      f.className = 'video__quadro';
      b.replaceWith(f);
      f.focus();
    });
  }
  document.querySelectorAll('.video__tocar').forEach(ligarVideo);

  /* Monta um cartão de vídeo a partir de um item de dados/videos.json */
  function montarVideo(v) {
    var art = document.createElement('article');
    art.className = 'video';
    var b = document.createElement('button');
    b.className = 'video__tocar';
    b.type = 'button';
    b.setAttribute('data-yt', v.id);
    b.setAttribute('data-titulo', v.titulo);
    b.setAttribute('aria-label', 'Assistir: ' + v.titulo);
    var img = document.createElement('img');
    img.src = 'https://i.ytimg.com/vi/' + v.id + '/hqdefault.jpg';
    img.width = 480; img.height = 360; img.loading = 'lazy'; img.alt = '';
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
    doBanco()
      .then(function (d) {
        var lista = (d.itens || []).filter(function (v) { return v.id && v.titulo; });
        if (lista.length < 3) return;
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
        var filtros = document.querySelector('.filtros');
        var mais = document.querySelector('[data-mais]');
        var tag = 'Todas', limite = 9;
        function desenhar(apartir) {
          var vis = lista.filter(function (v) { return tag === 'Todas' || v.tag === tag; });
          blocoVideos.textContent = '';
          vis.slice(0, limite).forEach(function (v, i) {
            var el = montarVideo(v);
            // só entram com animação os cartões novos (filtro: todos; "ver mais": os acrescentados)
            if (apartir !== null && i >= (apartir || 0)) { el.classList.add('video--entra'); el.style.setProperty('--i', Math.min(i - (apartir || 0), 8)); }
            blocoVideos.appendChild(el);
          });
          if (mais) mais.hidden = vis.length <= limite;
        }
        if (filtros) {
          var tags = ['Todas'];
          lista.forEach(function (v) { if (v.tag && tags.indexOf(v.tag) < 0) tags.push(v.tag); });
          tags.forEach(function (t) {
            var b = document.createElement('button');
            b.type = 'button'; b.className = 'filtro'; b.textContent = t;
            b.setAttribute('aria-pressed', t === tag ? 'true' : 'false');
            b.addEventListener('click', function () {
              tag = t; limite = 9;
              filtros.querySelectorAll('.filtro').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
              desenhar();
            });
            filtros.appendChild(b);
          });
          filtros.hidden = false;
        }
        if (mais) mais.addEventListener('click', function () { var ant = limite; limite += 9; desenhar(ant); });
        desenhar(null);
      })
      .catch(function () {});
  }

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
     menu, o navegador já busca a página (e, no Sobre, as duas fotos grandes). Só
     acontece com intenção, para não gastar dados de quem não clicou. */
  (function () {
    var feitos = {};
    var extras = { 'sobre.html': ['../assets/img/artes/banner-ibvs-1200.jpg', '../assets/img/artes/pastores-casal.jpg'] };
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
      (extras[nome] || []).forEach(function (img) { adianta(new URL(img, a.href).href, 'image'); });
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

  /* ---------- Vidro líquido: a luz do cartão acompanha o mouse (só com mouse) ---------- */
  if (window.matchMedia && window.matchMedia("(hover: hover)").matches) {
    var VIDROS = ".quadro, .pastores li, .bento__item, .lista-arco > li, .destinos li, .mcard, .novidade, .m-cartas li, .m-participe, .m-outros__lista a, .proximo, .faixa--jesus .interno, .oracao__form, .casa-nomes, .visita, .rota";
    document.addEventListener("pointermove", function (e) {
      var v = e.target.closest && e.target.closest(VIDROS);
      if (!v) return;
      var r = v.getBoundingClientRect();
      v.style.setProperty("--mx", (e.clientX - r.left) + "px");
      v.style.setProperty("--my", (e.clientY - r.top) + "px");
    }, { passive: true });
  }

  /* ---------- Tema claro/escuro ---------- */
  var barraTopo = document.querySelector(".topo__interno");
  if (barraTopo) {
    var botaoTema = document.createElement("button");
    botaoTema.type = "button";
    botaoTema.className = "tema-botao";
    botaoTema.innerHTML = '<svg class="t-sol" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg><svg class="t-lua" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/></svg>';
    var pintarTema = function () {
      var claro = document.documentElement.getAttribute("data-tema") === "claro";
      var rotulo = claro ? "Mudar para o tema escuro" : "Mudar para o tema claro";
      botaoTema.setAttribute("aria-label", rotulo);
      botaoTema.title = rotulo;
      var meta = document.querySelector('meta[name="theme-color"]');
      var rgb = getComputedStyle(document.body).backgroundColor.match(/\d+/g);
      if (meta && rgb) meta.setAttribute("content", "#" + rgb.slice(0, 3).map(function (n) { return ("0" + (+n).toString(16)).slice(-2); }).join("").toUpperCase());
    };
    botaoTema.addEventListener("click", function () {
      var claro = document.documentElement.getAttribute("data-tema") !== "claro";
      try { localStorage.setItem("ibvs-tema", claro ? "claro" : "escuro"); } catch (e) {}
      aplicarTema(claro);
    });
    var aplicarTema = function (claro) {
      if (claro) document.documentElement.setAttribute("data-tema", "claro");
      else document.documentElement.removeAttribute("data-tema");
      pintarTema();
    };
    // página trazida pelo "voltar" não roda o script do <head>: o tema salvo é reposto aqui
    window.addEventListener("pageshow", function (e) {
      if (!e.persisted) return;
      var salvo; try { salvo = localStorage.getItem("ibvs-tema"); } catch (erro) {}
      aplicarTema(salvo === "claro");
    });
    barraTopo.insertBefore(botaoTema, barraTopo.querySelector(".menu-botao, .menu__botao, [aria-controls='menu']"));
    pintarTema();
  }
})();
