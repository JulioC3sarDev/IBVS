/* Campos de escolha no visual do site, no lugar das listas e do calendário do navegador.

   Campos.lista(select, opcoes)  veste um <select> (ele continua no formulário, escondido).
   Campos.data(div, opcoes)      data em três escolhas (dia, mês, ano), com a idade ao lado. */
(function () {
  "use strict";

  var MESES = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
  var aberto = null, conta = 0;

  function el(tag, classe, texto) {
    var n = document.createElement(tag);
    if (classe) n.className = classe;
    if (texto) n.textContent = texto;
    return n;
  }
  function fechar(devolverFoco) {
    if (!aberto) return;
    var a = aberto; aberto = null;
    a.painel.hidden = true;
    a.botao.setAttribute("aria-expanded", "false");
    a.grupo.classList.remove("escolha-aberta");
    if (devolverFoco) a.botao.focus();
  }
  document.addEventListener("pointerdown", function (e) {
    if (aberto && !aberto.painel.contains(e.target) && !aberto.botao.contains(e.target)) fechar();
  });

  /* O painel abre por baixo de "grupo" e tem a largura dele. */
  function lista(select, o) {
    o = o || {};
    var colunas = o.colunas || 1;
    var nome = o.nome || (select.labels && select.labels[0] ? select.labels[0].textContent : "Escolha");
    var grupo = o.grupo;
    if (!grupo) { grupo = el("div", "escolha-grupo"); select.parentNode.insertBefore(grupo, select); grupo.appendChild(select); }
    var caixa = o.grupo ? select.parentNode : grupo;
    var botao = el("button", "escolha");
    var painel = el("div", "escolha__painel");
    botao.type = "button";
    botao.id = "escolha-" + (++conta);
    botao.setAttribute("aria-haspopup", "listbox");
    botao.setAttribute("aria-expanded", "false");
    painel.id = botao.id + "-lista";
    botao.setAttribute("aria-controls", painel.id);
    painel.setAttribute("role", "listbox");
    painel.setAttribute("aria-label", nome);
    painel.style.setProperty("--colunas", colunas);
    painel.hidden = true;
    select.hidden = true;
    select.tabIndex = -1;
    caixa.appendChild(botao);
    grupo.appendChild(painel);
    if (select.id && !o.grupo) {
      var rotulo = select.form && select.form.querySelector('label[for="' + select.id + '"]');
      if (rotulo) rotulo.htmlFor = botao.id;
    }

    function opcoes() { return Array.prototype.slice.call(painel.children); }
    function pintar() {
      var escolhida = select.options[select.selectedIndex];
      var vazio = !select.value;
      botao.textContent = vazio ? (o.vazio || "Escolha") : (escolhida.getAttribute("data-curto") || escolhida.textContent);
      botao.classList.toggle("escolha--vazia", vazio);
      botao.setAttribute("aria-label", nome + ": " + (vazio ? "escolher" : escolhida.textContent));
    }
    function montar() {
      while (painel.firstChild) painel.removeChild(painel.firstChild);
      Array.prototype.forEach.call(select.options, function (op) {
        if (!op.value) return;
        var b = el("button", "escolha__opcao", op.textContent);
        b.type = "button";
        b.tabIndex = -1;
        b.setAttribute("role", "option");
        b.setAttribute("aria-selected", op.value === select.value ? "true" : "false");
        b.addEventListener("click", function () {
          select.value = op.value;
          pintar(); fechar(true);
          select.dispatchEvent(new Event("change", { bubbles: true }));
        });
        painel.appendChild(b);
      });
    }
    // abre para o lado que tem mais espaço, sem empurrar a página
    function encaixar() {
      var g = grupo.getBoundingClientRect();
      var abaixo = innerHeight - g.bottom - 14, acima = g.top - 14;
      painel.style.maxHeight = "";
      var sobe = painel.offsetHeight > abaixo && acima > abaixo;
      painel.classList.toggle("escolha__painel--acima", sobe);
      painel.style.maxHeight = Math.max(160, Math.min(272, sobe ? acima : abaixo)) + "px";
    }
    function abrir() {
      fechar();
      montar();
      painel.hidden = false;
      botao.setAttribute("aria-expanded", "true");
      grupo.classList.add("escolha-aberta");
      encaixar();
      aberto = { painel: painel, botao: botao, grupo: grupo };
      var alvo = painel.querySelector('[aria-selected="true"]') || painel.firstChild;
      if (!alvo) return;
      // deixa a escolhida à vista sem rolar a página
      painel.scrollTop = alvo.offsetTop - painel.clientHeight / 2 + alvo.offsetHeight / 2;
      alvo.focus({ preventScroll: true });
      painel.scrollIntoView({ block: "nearest" });
    }

    botao.addEventListener("click", function () {
      if (aberto && aberto.painel === painel) fechar(); else abrir();
    });
    botao.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); abrir(); }
      if (e.key === "Escape" && aberto) { e.stopPropagation(); fechar(true); }
    });
    painel.addEventListener("keydown", function (e) {
      if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); fechar(true); return; }
      if (e.key === "Tab") { fechar(true); return; }
      var todas = opcoes(), i = todas.indexOf(document.activeElement);
      var passo = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: colunas, ArrowUp: -colunas }[e.key];
      var j = e.key === "Home" ? 0 : e.key === "End" ? todas.length - 1 : passo ? i + passo : null;
      if (j === null) return;
      e.preventDefault();
      todas[Math.max(0, Math.min(todas.length - 1, j))].focus();
    });
    if (select.form) select.form.addEventListener("reset", function () { setTimeout(pintar, 0); });
    select.foco = function () { botao.focus(); };
    pintar();
    return { pintar: pintar, botao: botao };
  }

  function idadeDe(iso) {
    var d = new Date(iso + "T12:00:00"), h = new Date();
    var a = h.getFullYear() - d.getFullYear();
    if (h.getMonth() < d.getMonth() || (h.getMonth() === d.getMonth() && h.getDate() < d.getDate())) a--;
    return a;
  }

  /* Cria o campo de data dentro de "host". O valor (AAAA-MM-DD) fica em um input
     escondido com o nome pedido. o = { nome, rotulo, idade: true } */
  function data(host, o) {
    var id = "data-" + (++conta);
    var topo = el("div", "data__topo");
    var rotulo = el("span", "campo__rotulo", o.rotulo);
    var idade = el("output", "data__idade");
    var grupo = el("div", "escolha-grupo data");
    var guarda = el("input");
    rotulo.id = id;
    grupo.setAttribute("role", "group");
    grupo.setAttribute("aria-labelledby", id);
    guarda.type = "hidden";
    guarda.name = o.nome;
    topo.appendChild(rotulo);
    topo.appendChild(idade);
    host.appendChild(topo);
    host.appendChild(grupo);
    host.appendChild(guarda);

    function selecao(parte, pares) {
      var caixa = el("div", "data__" + parte);
      var s = el("select");
      s.name = o.nome + "-" + parte;
      s.appendChild(el("option"));
      s.options[0].value = "";
      pares.forEach(function (p) {
        var op = el("option", "", p[1]); op.value = p[0];
        if (p[2]) op.setAttribute("data-curto", p[2]);
        s.appendChild(op);
      });
      caixa.appendChild(s);
      grupo.appendChild(caixa);
      return s;
    }
    function dois(n) { return (n < 10 ? "0" : "") + n; }
    var agora = new Date().getFullYear(), anos = [], dias = [], i;
    for (i = agora; i >= agora - 120; i--) anos.push([String(i), String(i)]);
    for (i = 1; i <= 31; i++) dias.push([dois(i), String(i)]);
    var dia = selecao("dia", dias);
    var mes = selecao("mes", MESES.map(function (m, k) { return [dois(k + 1), m]; }));
    var ano = selecao("ano", anos);
    var vDia = lista(dia, { grupo: grupo, colunas: 7, nome: "Dia", vazio: "Dia" });
    lista(mes, { grupo: grupo, colunas: 3, nome: "Mês", vazio: "Mês" });
    lista(ano, { grupo: grupo, colunas: 4, nome: "Ano", vazio: "Ano" });

    function atualizar() {
      // fevereiro não tem dia 30: esconde o que não existe no mês escolhido
      var total = mes.value ? new Date(+ano.value || 2000, +mes.value, 0).getDate() : 31;
      if (+dia.value > total) { dia.value = ""; vDia.pintar(); }
      for (var k = dia.options.length - 1; k > total; k--) dia.remove(k);
      for (k = dia.options.length; k <= total; k++) {
        var op = el("option", "", String(k)); op.value = dois(k); dia.appendChild(op);
      }
      guarda.value = dia.value && mes.value && ano.value ? ano.value + "-" + mes.value + "-" + dia.value : "";
      var n = guarda.value ? idadeDe(guarda.value) : -1;
      idade.textContent = o.idade && n >= 0 ? n + (n === 1 ? " ano" : " anos") : "";
    }
    grupo.addEventListener("change", atualizar);
    if (guarda.form) guarda.form.addEventListener("reset", function () { setTimeout(function () { guarda.value = ""; idade.textContent = ""; }, 0); });
    guarda.foco = function () {
      var falta = !dia.value ? 0 : !mes.value ? 1 : !ano.value ? 2 : 0;
      grupo.querySelectorAll(".escolha")[falta].focus();
    };
    return guarda;
  }

  window.Campos = { lista: lista, data: data };
})();
