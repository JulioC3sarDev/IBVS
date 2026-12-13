/* Conversa da célula. Pergunta ao banco o que chegou a cada 5 segundos, só enquanto
   a conversa está na tela (os dados móveis de quem usa agradecem).
   Quem lê e quem apaga é decidido pelo banco (docs/supabase-chat.sql). */
window.Chat = function (celula) {
  "use strict";

  var eu = Conta.usuario(), ESPERA = 5000, LIDA = "ibvs-chat-" + eu.id + "-" + celula.id;
  var base = "celula_mensagens?select=id,usuario,nome,texto,criado&celula=eq." + celula.id;
  var ultimo = 0, vistas = "", ultimoDia = "", voltas = 0, relogio = null, carregou = false;

  function no(tag, classe, texto) {
    var n = document.createElement(tag);
    if (classe) n.className = classe;
    if (texto) n.textContent = texto;   // escrito por pessoas: nunca como HTML
    return n;
  }
  var raiz = no("div", "cartao chat"), lista = no("ol", "chat__lista"), estado = no("p", "painel__estado");
  var forma = no("form", "chat__escrever"), campo = no("textarea"), enviar = no("button", "acao acao--sol", "Enviar");
  lista.setAttribute("role", "log");
  lista.setAttribute("aria-label", "Conversa da célula " + celula.nome);
  estado.setAttribute("role", "status");
  campo.rows = 1; campo.maxLength = 1000; campo.placeholder = "Mensagem";
  campo.setAttribute("aria-label", "Mensagem para a célula");
  enviar.type = "submit";
  forma.appendChild(campo); forma.appendChild(enviar);
  raiz.appendChild(lista); raiz.appendChild(forma); raiz.appendChild(estado);

  function lida() { try { return +localStorage.getItem(LIDA) || 0; } catch (e) { return 0; } }
  function marcarLida() { try { localStorage.setItem(LIDA, ultimo); } catch (e) {} }
  function noFim() { return lista.scrollHeight - lista.scrollTop - lista.clientHeight < 60; }
  function descer() { lista.scrollTop = lista.scrollHeight; }

  function dia(d) {
    var hoje = new Date(), ontem = new Date(Date.now() - 86400000);
    if (d.toDateString() === hoje.toDateString()) return "Hoje";
    if (d.toDateString() === ontem.toDateString()) return "Ontem";
    return d.toLocaleDateString("pt-BR", { day: "numeric", month: "long" });
  }
  function por(m) {
    if (m.id <= ultimo) return;
    ultimo = m.id;
    var quando = new Date(m.criado), rotulo = dia(quando), minha = m.usuario === eu.id;
    if (rotulo !== ultimoDia) { ultimoDia = rotulo; lista.appendChild(no("li", "chat__dia", rotulo)); }
    var li = no("li", "chat__msg" + (minha ? " chat__msg--minha" : "")), balao = no("div", "chat__balao");
    if (!minha) balao.appendChild(no("b", "", m.nome || "Sem nome"));
    balao.appendChild(no("p", "", m.texto));
    balao.appendChild(no("small", "", quando.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })));
    li.appendChild(balao);
    // tocar no balão mostra "Apagar": a própria mensagem, ou qualquer uma para quem lidera
    if (minha || celula.sou_lider) {
      var apagar = null;
      balao.tabIndex = 0;
      var abrir = function () {
        if (apagar) { apagar.remove(); apagar = null; return; }
        apagar = no("button", "area-link", "Apagar"); apagar.type = "button";
        apagar.onclick = function (e) {
          e.stopPropagation(); apagar.disabled = true;
          Conta.pedir("DELETE", "celula_mensagens?id=eq." + m.id).then(function (r) {
            if (!r || !r.length) throw new Error("O banco não deixou apagar.");
            li.remove();
          }).catch(function (erro) { estado.textContent = erro.message; });
        };
        li.appendChild(apagar);
      };
      balao.onclick = abrir;
      balao.onkeydown = function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); abrir(); } };
    }
    lista.appendChild(li);
  }

  // as 50 últimas; refaz a lista só se algo mudou (é assim que o apagado some)
  function tudo() {
    return Conta.pedir("GET", base + "&order=id.desc&limit=50").then(function (r) {
      var agora = r.map(function (m) { return m.id; }).join();
      var antes = Array.prototype.map.call(lista.querySelectorAll(".chat__msg"), function (li) { return li.getAttribute("data-id"); }).reverse().join();
      if (carregou && agora === antes) return;
      var fim = !carregou || noFim();
      lista.textContent = ""; ultimo = 0; ultimoDia = ""; carregou = true;
      r.reverse().forEach(function (m) { por(m); lista.lastChild.setAttribute("data-id", m.id); });
      if (!r.length) lista.appendChild(no("li", "chat__vazio", "Ninguém escreveu ainda. Comece a conversa."));
      if (fim) descer();
      estado.textContent = "";
    }).catch(function (erro) { estado.textContent = erro.message; });
  }
  function novas() {
    return Conta.pedir("GET", base + "&id=gt." + ultimo + "&order=id.asc&limit=50").then(function (r) {
      if (!r.length) return;
      var fim = noFim(), vazio = lista.querySelector(".chat__vazio");
      if (vazio) vazio.remove();
      r.forEach(function (m) {
        if (m.id <= ultimo) return;
        por(m); lista.lastChild.setAttribute("data-id", m.id);
      });
      if (fim) descer();
      marcarLida(); estado.textContent = "";
    }).catch(function (erro) { estado.textContent = erro.message; });
  }

  forma.addEventListener("submit", function (e) {
    e.preventDefault();
    var texto = campo.value.trim();
    if (!texto || enviar.disabled) return;
    enviar.disabled = true;
    Conta.pedir("POST", "celula_mensagens", { celula: celula.id, texto: texto }).then(function (r) {
      if (!r || !r.length) throw new Error("O banco não aceitou a mensagem.");
      campo.value = ""; estado.textContent = "";
      return novas().then(descer);
    }).catch(function (erro) { estado.textContent = erro.message; }).then(function () { enviar.disabled = false; });
  });
  // no computador, Enter envia; no celular, Enter quebra a linha
  campo.addEventListener("keydown", function (e) {
    if (e.key === "Enter" && !e.shiftKey && window.matchMedia("(pointer: fine)").matches) { e.preventDefault(); enviar.click(); }
  });

  return {
    elemento: raiz,
    // chamado quando a pessoa abre a conversa
    abrir: function () {
      tudo().then(function () { descer(); marcarLida(); raiz.scrollIntoView({ block: "nearest" }); });
      if (relogio) return;
      relogio = setInterval(function () {
        if (!raiz.isConnected) { clearInterval(relogio); relogio = null; return; }
        if (document.hidden || !raiz.offsetParent) return;   // fora da tela não gasta internet
        if (++voltas % 12 === 0) tudo(); else novas();
      }, ESPERA);
    },
    // quantas mensagens de outras pessoas chegaram desde a última olhada
    naoLidas: function () {
      return Conta.pedir("GET", "celula_mensagens?select=id&celula=eq." + celula.id + "&usuario=neq." + eu.id + "&id=gt." + lida() + "&limit=20")
        .then(function (r) { return r.length; }, function () { return 0; });
    }
  };
};
