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
      var porta = vinheta.querySelector(".vinheta__porta");
      if (porta) porta.addEventListener("animationend", function (e) { if (e.target === porta) encerrar(); });
      setTimeout(encerrar, 7400);
    }
  }


  /* ---- Movimento: aparecer ao rolar, barra de leitura, cabeçalho, inclinação ---- */
  document.documentElement.classList.add("js");
  var reduzido = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Barra de leitura, cabeçalho que ganha corpo e rolagem do sol (paralaxe)
  var barra = document.createElement("div");
  barra.className = "progresso";
  barra.setAttribute("aria-hidden", "true");
  document.body.appendChild(barra);
  var topo = document.querySelector(".topo");
  var alvorada = document.querySelector(".alvorada");
  var agendado = false;
  var atualizarRolagem = function () {
    agendado = false;
    var y = window.pageYOffset || 0;
    var total = document.documentElement.scrollHeight - window.innerHeight;
    barra.style.setProperty("--prog", total > 0 ? Math.min(1, y / total).toFixed(4) : 0);
    if (topo) topo.classList.toggle("topo--rolou", y > 24);
    if (alvorada && !reduzido && y < window.innerHeight * 1.5) alvorada.style.setProperty("--rolagem", y);
  };
  window.addEventListener("scroll", function () {
    if (!agendado) { agendado = true; requestAnimationFrame(atualizarRolagem); }
  }, { passive: true });
  atualizarRolagem();

  // Aparecer ao rolar: cada grupo de irmãos entra em cascata
  var grupos = [
    ".faixa h2", ".faixa--titulo h1", ".abertura-do-titulo", ".abertura-claro",
    ".encontro", ".bento > *", ".redes > *", ".lista-arco > li", ".evento",
    ".citacao", ".faixa .acoes", ".formulario", ".cartao", ".dados", ".mapa",
    ".jesus__item", ".jesus__cruz", ".jesus__versiculo", ".m-info > *", ".vizinhos > *", ".m-versiculo blockquote", ".abertura-claro"
  ];
  if (!reduzido && "IntersectionObserver" in window) {
    var observador = new IntersectionObserver(function (itens) {
      itens.forEach(function (item) {
        if (!item.isIntersecting) return;
        var el = item.target;
        observador.unobserve(el);
        el.classList.add("revela--visivel");
        // depois que entra, o elemento volta ao estilo normal (o hover não herda o atraso)
        var atraso = (parseInt(el.style.getPropertyValue("--i"), 10) || 0) * 85;
        setTimeout(function () { el.classList.remove("revela", "revela--visivel", "revela--titulo"); }, 1300 + atraso);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });

    var visto = new Set();
    grupos.forEach(function (seletor) {
      Array.prototype.forEach.call(document.querySelectorAll("main " + seletor), function (el) {
        if (visto.has(el) || el.closest(".alvorada, .proximo, .palco")) return;
        visto.add(el);
        var irmaos = el.parentElement ? Array.prototype.filter.call(el.parentElement.children, function (x) { return x.matches(seletor.split(" ").pop()); }) : [el];
        el.style.setProperty("--i", Math.min(irmaos.indexOf(el), 6));
        el.classList.add("revela");
        if (/h1|h2|abertura/.test(seletor)) el.classList.add("revela--titulo");
        observador.observe(el);
      });
    });
  }

  // Inclinação 3D dos cartões, só com mouse
  if (!reduzido && window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
    Array.prototype.forEach.call(document.querySelectorAll("main .rede, main .bento__item, main .evento"), function (cartao) {
      cartao.setAttribute("data-inclina", "");
      cartao.addEventListener("pointermove", function (ev) {
        var r = cartao.getBoundingClientRect();
        var px = (ev.clientX - r.left) / r.width - 0.5;
        var py = (ev.clientY - r.top) / r.height - 0.5;
        cartao.style.setProperty("--ry", (px * 7).toFixed(2) + "deg");
        cartao.style.setProperty("--rx", (-py * 7).toFixed(2) + "deg");
      });
      cartao.addEventListener("pointerleave", function () {
        cartao.style.removeProperty("--ry");
        cartao.style.removeProperty("--rx");
      });
    });
  }

  /* ---- Menu no celular ---- */
  var botao = document.querySelector(".abre-menu");
  var menu = document.getElementById("menu");

  if (botao && menu) {
    botao.addEventListener("click", function () {
      var aberto = menu.classList.toggle("aberto");
      botao.setAttribute("aria-expanded", aberto ? "true" : "false");
      botao.querySelector(".so-leitor").textContent = aberto ? "Fechar o menu" : "Abrir o menu";
    });

    menu.addEventListener("click", function (e) {
      if (e.target.tagName === "A") {
        menu.classList.remove("aberto");
        botao.setAttribute("aria-expanded", "false");
      }
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && menu.classList.contains("aberto")) {
        menu.classList.remove("aberto");
        botao.setAttribute("aria-expanded", "false");
        botao.focus();
      }
    });
  }

  /* ---- Marca a página atual no menu ---- */
  var arquivo = location.pathname.split("/").pop() || "index.html";
  // dentro de /ministerios/, o item "Ministérios" do menu fica marcado
  if (location.pathname.indexOf("/ministerios/") > -1) arquivo = "../ministerios.html";
  Array.prototype.forEach.call(document.querySelectorAll("#menu a"), function (link) {
    if (link.getAttribute("href") === arquivo) link.setAttribute("aria-current", "page");
  });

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
        }, 620);
      }, 200);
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
    var eventos = Array.prototype.map.call(dados.querySelectorAll("li[data-data]"), function (li) {
      var p = li.getAttribute("data-data").split("-");
      return { ano: +p[0], mes: +p[1] - 1, dia: +p[2], texto: li.textContent.trim() };
    });
    // os cultos fixos da semana, lidos da aba Semana (data-dia: 0 = domingo)
    var fixos = Array.prototype.map.call(document.querySelectorAll("#painel-semana .encontro[data-dia]"), function (l) {
      var nomeEl = l.querySelector(".encontro__nome");
      return {
        dia: +l.getAttribute("data-dia"),
        nome: nomeEl ? nomeEl.firstChild.textContent.trim() : "",
        nota: nomeEl && nomeEl.querySelector("small") ? nomeEl.querySelector("small").textContent.trim() : "",
        hora: (l.querySelector(".encontro__hora") || {}).textContent.trim()
      };
    });
    var hoje = new Date();
    var vistoAno = hoje.getFullYear(), vistoMes = hoje.getMonth();
    var escolhido = hoje.getDate();

    var calendario = document.getElementById("calendario");
    var listaMes = document.getElementById("lista-mes");
    var tituloMes = document.getElementById("mes-titulo");

    var desenharDetalhe = function () {
      var data = new Date(vistoAno, vistoMes, escolhido);
      var cultos = fixos.filter(function (f) { return f.dia === data.getDay(); });
      var especiais = eventos.filter(function (e) { return e.ano === vistoAno && e.mes === vistoMes && e.dia === escolhido; });
      var html = '<p class="detalhe__data"><b>' + escolhido + "</b><span>" + DIAS[data.getDay()] + ", " + MESES[vistoMes] + "</span></p>";
      html += especiais.map(function (e) { return '<div class="detalhe__item detalhe__item--evento"><p>' + e.texto + "</p></div>"; }).join("");
      html += cultos.map(function (c) {
        return '<div class="detalhe__item"><b>' + c.hora + "</b><p>" + c.nome + (c.nota ? " <small>" + c.nota + "</small>" : "") + "</p></div>";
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
    if (gradeAno) {
      var anoAtual = hoje.getFullYear();
      document.getElementById("ano-titulo").textContent = "Agenda de " + anoAtual;
      gradeAno.innerHTML = MESES.map(function (nome, m) {
        var itens = eventos.filter(function (e) { return e.ano === anoAtual && e.mes === m; })
                           .sort(function (a, b) { return a.dia - b.dia; });
        var num = (m + 1 < 10 ? "0" : "") + (m + 1);
        return '<section class="ano__mes' + (m === hoje.getMonth() ? " ano__mes--agora" : "") + '" style="--i:' + m + '">' +
          '<span class="ano__num" aria-hidden="true">' + num + "</span><h3>" + nome + "</h3>" +
          (itens.length ? "<ul>" + itens.map(function (e) { return "<li><b>" + e.dia + "</b>" + e.texto + "</li>"; }).join("") + "</ul>"
                        : '<p class="vazio">Sem eventos marcados ainda.</p>') + "</section>";
      }).join("");
    }
  }

  /* ---- Próximo encontro (home) ----
     Lê as linhas .encontro[data-dia] da programação da semana, acha a
     próxima ocorrência e preenche o cartão [data-proximo]. data-dia usa
     0 = domingo ... 6 = sábado. Horário 00h00 conta como "ainda não
     preenchido": só o dia é considerado. */
  var cartao = document.querySelector("[data-proximo]");
  var linhas = document.querySelectorAll(".encontro[data-dia]");
  if (cartao && linhas.length) {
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
      var SEMANA = ["Dom","Seg","Ter","Qua","Qui","Sex","Sáb"];
      var MESES_CURTOS = ["jan","fev","mar","abr","mai","jun","jul","ago","set","out","nov","dez"];
      preencher("[data-p-quando]", rotulo);
      preencher("[data-p-nome]", nome);
      preencher("[data-p-dia]", NOMES[melhor.dia]);
      preencher("[data-p-hora]", melhor.hora);
      preencher("[data-p-semdia]", SEMANA[melhor.dia]);
      preencher("[data-p-num]", String(melhor.quando.getDate()));
      preencher("[data-p-mes]", MESES_CURTOS[melhor.quando.getMonth()]);
      if (dias === 0) cartao.classList.add("proximo--hoje");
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
        else if (h >= 1) contagem.innerHTML = "Começa em <b>" + h + " h " + (min % 60) + " min</b>";
        else contagem.innerHTML = "Começa em <b>" + min + " min</b>";
      };
      atualizarContagem();
      if (melhor.conhecida) setInterval(atualizarContagem, 30000);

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
      if (botaoIcs) {
        botaoIcs.hidden = false;
        botaoIcs.addEventListener("click", function () {
          var d2 = function (n) { return (n < 10 ? "0" : "") + n; };
          var q = melhor.quando;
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
            "RRULE:FREQ=WEEKLY", "SUMMARY:" + (nome || "Encontro") + " - IBVS",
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

  /* ---- Ano no rodapé ---- */
  var ano = document.querySelector("[data-ano]");
  if (ano) ano.textContent = new Date().getFullYear();

  /* ---- Formulários ----
     Ainda sem back-end: valida e mostra um aviso na tela.
     Para fazer enviar de verdade, veja as opções no README. */
  Array.prototype.forEach.call(document.querySelectorAll("form[data-forma]"), function (forma) {
    forma.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!forma.checkValidity()) { forma.reportValidity(); return; }
      var recado = forma.querySelector(".recado");
      if (recado) {
        recado.classList.add("recado--ok");
        recado.textContent = "Recebemos sua mensagem. Em breve a gente responde.";
      }
      forma.reset();
    });
  });

  /* ---- Copiar a chave PIX ---- */
  Array.prototype.forEach.call(document.querySelectorAll("[data-copiar]"), function (botao) {
    botao.addEventListener("click", function () {
      var valor = botao.getAttribute("data-copiar");
      if (!navigator.clipboard) return;
      navigator.clipboard.writeText(valor).then(function () {
        var antes = botao.textContent;
        botao.textContent = "Chave copiada";
        setTimeout(function () { botao.textContent = antes; }, 2000);
      });
    });
  });
  /* Vídeos do YouTube: o player só carrega ao tocar (poupa dados) */
  document.querySelectorAll('.video__tocar').forEach(function (b) {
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
  });

  /* Novidades: lê dados/novidades.json (atualizado todo dia pelo GitHub Actions).
     Se não conseguir ler, ficam os cartões escritos no HTML. */
  var blocoNovidades = document.querySelector('.novidades');
  if (blocoNovidades && window.fetch) {
    var raiz = blocoNovidades.getAttribute('data-raiz') || '';
    fetch(raiz + 'dados/novidades.json', { cache: 'no-cache' })
      .then(function (r) { return r.ok ? r.json() : Promise.reject(); })
      .then(function (d) {
        var itens = (d.itens || []).filter(function (i) { return i.titulo && i.link; }).slice(0, 6);
        if (!itens.length) return;
        var rotulo = { igreja: 'da igreja', imersao: 'do Imersão', arca: 'da Arca', lumi: 'do Lumi' };
        var tema = /^(imersao|arca|lumi|igreja)$/;
        blocoNovidades.textContent = '';
        itens.forEach(function (i) {
          var a = document.createElement('article');
          a.className = 'novidade' + (tema.test(i.tema) ? ' novidade--' + i.tema : '');
          if (i.imagem) {
            var im = document.createElement('img');
            im.className = 'novidade__arte'; im.loading = 'lazy'; im.alt = i.alt || '';
            im.src = raiz + i.imagem; a.appendChild(im);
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
          if (/^https:\/\/(www\.)?instagram\.com\//.test(i.link)) {
            var l = document.createElement('a');
            l.className = 'vinculo'; l.rel = 'noopener'; l.href = i.link;
            l.textContent = 'Ver no Instagram ' + (rotulo[i.tema] || '');
            a.appendChild(l);
          }
          blocoNovidades.appendChild(a);
        });
      })
      .catch(function () {});
  }

})();
