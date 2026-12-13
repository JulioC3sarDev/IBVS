/* Caixa de entrada: pedidos de oração, mensagens e pedidos da área do membro.
   Usada pelo administrador (admin.html) e pela liderança (membro.html).
   Quem vê o quê é decidido pelo banco (docs/supabase-completo.sql). */
window.Caixa = (function () {
  "use strict";

  var RECADO = "Recado ao líder";   // de quem já é da célula: não há o que aceitar
  var TIPOS = { oracao: "Oração", contato: "Contato", servir: "Quer servir", pastor: "Pastor", celula: "Célula" };

  function no(tag, classe, texto) {
    var n = document.createElement(tag);
    if (classe) n.className = classe;
    if (texto) n.textContent = texto;   // escrito por visitantes: nunca como HTML
    return n;
  }
  function quando(iso) {
    return new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" }) + " às " +
      new Date(iso).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  }
  // e-mail ou telefone viram um toque para responder
  function responder(contato) {
    if (!contato) return null;
    var a = no("a", "vinculo", contato), numeros = contato.replace(/\D/g, "");
    if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contato)) a.href = "mailto:" + contato;
    else if (numeros.length >= 10 && numeros.length <= 13) {
      a.href = "https://wa.me/" + (numeros.length <= 11 ? "55" : "") + numeros; a.target = "_blank"; a.rel = "noopener";
    } else return no("span", "", contato);
    return a;
  }

  function cartao(m, opcoes, mudou) {
    var li = no("li"), ficha = no("details", "pessoa cartao"), topo = no("summary"), quem = no("span", "pessoa__quem");
    var corpo = no("div", "pessoa__corpo"), selo = no("span", "nivel");
    var minist = m.ministerio ? " em " + (Conta.MINISTERIOS[m.ministerio] || m.ministerio) : "";
    quem.appendChild(no("b", "", m.nome || "Sem nome"));
    quem.appendChild(no("span", "", TIPOS[m.tipo] + minist + ", " + quando(m.criado)));
    topo.appendChild(selo); topo.appendChild(quem);

    if (m.assunto) corpo.appendChild(no("p", "perfil__cargo", m.assunto));
    corpo.appendChild(no("p", "texto-livre", m.texto));
    var r = responder(m.contato);
    if (r) { var p = no("p", "", "Contato: "); p.appendChild(r); corpo.appendChild(p); }

    var pe = no("div", "pessoa__pe"), estado = no("p"), rotular = function () {};
    estado.setAttribute("role", "status");
    var resposta = no("p", "texto-livre resposta");
    corpo.appendChild(resposta);
    function pintar() {
      selo.className = "nivel" + (m.lida ? "" : " nivel--problema");
      selo.textContent = m.aceito ? "Aceito" : m.resposta ? "Respondida" : m.lida ? "Lida" : "Nova";
      resposta.hidden = !m.resposta;
      resposta.textContent = m.resposta ? "Resposta de " + (m.respondido_por || "alguém") + ": " + m.resposta : "";
      rotular();
    }
    // quem tem conta recebe a resposta na área dela; visitante, só pelo contato
    if (opcoes.responder && m.usuario) corpo.appendChild(formaResposta(m, estado, function () { pintar(); mudou(); }));
    else if (opcoes.responder) corpo.appendChild(no("p", "painel__email", "Sem conta no site: responda pelo contato."));
    if (opcoes.responder && m.usuario && ((m.tipo === "servir" && m.ministerio) || (m.tipo === "celula" && m.celula && m.assunto !== RECADO))) {
      var aceitar = no("button", "acao acao--sol");
      var nomear = function () {
        aceitar.textContent = m.aceito ? "Já aceito" : m.tipo === "servir" ? "Aceitar no ministério" : "Aceitar na célula";
        aceitar.disabled = !!m.aceito;
      };
      aceitar.type = "button";
      aceitar.onclick = function () {
        aceitar.disabled = true; estado.textContent = "Aceitando…";
        Conta.rpc("aceitar_pedido", { pedido: m.id }).then(function () {
          m.aceito = m.lida = true; estado.textContent = "Pronto: já faz parte."; pintar(); nomear(); mudou();
          if (opcoes.aceitou) opcoes.aceitou();
        }, function (e) { aceitar.disabled = false; estado.textContent = e.message; });
      };
      nomear(); pe.appendChild(aceitar);
    }
    if (opcoes.marcar) {
      var lida = no("button", "acao acao--linha");
      lida.type = "button";
      rotular = function () { lida.textContent = m.lida ? "Marcar como nova" : "Marcar como lida"; };
      lida.onclick = function () {
        lida.disabled = true;
        Conta.pedir("PATCH", "mensagens?id=eq." + m.id, { lida: !m.lida }).then(function (x) {
          if (!x || !x.length) throw new Error("O banco não deixou mudar.");
          m.lida = x[0].lida; pintar(); rotular(); mudou();
        }).catch(function (e) { estado.textContent = e.message; }).then(function () { lida.disabled = false; });
      };
      pe.appendChild(lida);
    }
    if (opcoes.apagar) {
      var apagar = no("button", "acao acao--linha", "Apagar"), confirmando;
      apagar.type = "button";
      apagar.onclick = function () {
        if (!confirmando) {
          apagar.textContent = "Tocar de novo para apagar";
          confirmando = setTimeout(function () { confirmando = null; apagar.textContent = "Apagar"; }, 4000);
          return;
        }
        clearTimeout(confirmando); apagar.disabled = true;
        Conta.pedir("DELETE", "mensagens?id=eq." + m.id).then(function (x) {
          if (!x || !x.length) throw new Error("O banco não deixou apagar.");
          m.apagada = true; li.remove(); mudou();
        }).catch(function (e) { apagar.disabled = false; estado.textContent = e.message; });
      };
      pe.appendChild(apagar);
    }
    pe.appendChild(estado);
    if (opcoes.marcar || opcoes.apagar) corpo.appendChild(pe);
    pintar();
    ficha.appendChild(topo); ficha.appendChild(corpo); li.appendChild(ficha);
    return li;
  }

  function formaResposta(m, estado, feito) {
    var forma = no("form", "forma-caixa"), caixa = no("label", "campo"), texto = no("textarea");
    var botao = no("button", "acao acao--sol", "Enviar resposta");
    texto.rows = 3; texto.maxLength = 1000; texto.required = true;
    caixa.appendChild(no("span", "", "Responder pelo site")); caixa.appendChild(texto);
    botao.type = "submit";
    forma.appendChild(caixa); forma.appendChild(botao);
    forma.addEventListener("submit", function (e) {
      e.preventDefault();
      var v = texto.value.trim();
      if (!v) { estado.textContent = "Escreva a resposta."; return; }
      botao.disabled = true; estado.textContent = "Enviando…";
      Conta.rpc("responder_pedido", { pedido: m.id, texto: v }).then(function () {
        m.resposta = v; m.respondido_por = Conta.usuario().nome; m.lida = true;
        texto.value = ""; estado.textContent = "Resposta enviada."; feito();
      }, function (erro) { estado.textContent = erro.message; }).then(function () { botao.disabled = false; });
    });
    return forma;
  }

  /* opcoes: { filtro: "consulta extra", marcar, apagar, responder, aceitou(), vazio, contar(novas) } */
  function listar(lista, estado, opcoes) {
    estado.textContent = "Carregando…";
    return Conta.pedir("GET", "mensagens?select=*&order=criado.desc&limit=200" + (opcoes.filtro || "")).then(function (msgs) {
      lista.textContent = "";
      var contar = function () {
        var restam = msgs.filter(function (m) { return !m.apagada; });
        estado.textContent = restam.length ? "" : opcoes.vazio || "Nenhuma mensagem.";
        if (opcoes.contar) opcoes.contar(restam.filter(function (m) { return !m.lida; }).length);
      };
      msgs.forEach(function (m) { lista.appendChild(cartao(m, opcoes, contar)); });
      contar();
      return msgs;
    }, function (erro) { estado.textContent = erro.message; throw erro; });
  }

  return { listar: listar, TIPOS: TIPOS, RECADO: RECADO };
})();
