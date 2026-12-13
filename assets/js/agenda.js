/* Cultos da semana e eventos vêm do banco (mudados em paginas/admin.html).
   O que está escrito no HTML é a reserva: vale enquanto o banco não responde.
   A última resposta fica no aparelho, para a página já abrir atualizada.
   Este arquivo vem antes do main.js, que desenha o calendário e o próximo encontro. */
(function () {
  "use strict";

  var CACHE = "ibvs-agenda";
  var DIAS = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];

  function no(tag, classe, texto) {
    var n = document.createElement(tag);
    if (classe) n.className = classe;
    if (texto) n.textContent = texto;
    return n;
  }
  // "19:30:00" vira "19h30"; "06:00:00" vira "06h"
  function hora(h) { var p = String(h).split(":"); return p[0] + "h" + (p[1] === "00" ? "" : p[1]); }

  function aplicar(d) {
    if (d.encontros.length) {
      Array.prototype.forEach.call(document.querySelectorAll(".agenda-semana"), function (lista) {
        lista.textContent = "";
        d.encontros.forEach(function (e) {
          var linha = no("div", "encontro"), nome = no("p", "encontro__nome", e.nome);
          linha.setAttribute("data-dia", e.dia);
          if (e.nota) { nome.appendChild(document.createTextNode(" ")); nome.appendChild(no("small", "", e.nota)); }
          linha.appendChild(no("p", "encontro__dia", DIAS[e.dia]));
          linha.appendChild(nome);
          linha.appendChild(no("p", "encontro__hora", hora(e.hora)));
          lista.appendChild(linha);
        });
      });
      // resumo "Domingo 10h30 e 18h30" (Sobre)
      var resumo = document.querySelector("[data-horarios]");
      if (resumo) {
        resumo.textContent = "";
        DIAS.forEach(function (nomeDia, i) {
          var horas = d.encontros.filter(function (e) { return e.dia === i; }).map(function (e) { return hora(e.hora); });
          if (!horas.length) return;
          var li = no("li");
          li.appendChild(no("b", "", nomeDia));
          li.appendChild(document.createTextNode(" "));
          li.appendChild(no("span", "", horas.join(" e ")));
          resumo.appendChild(li);
        });
      }
    }
    var eventos = document.getElementById("eventos-dados");
    if (eventos) {
      eventos.textContent = "";
      d.eventos.forEach(function (e) {
        var li = no("li", "", e.texto);
        li.setAttribute("data-data", e.data);
        if (e.fim) li.setAttribute("data-fim", e.fim);
        eventos.appendChild(li);
      });
    }
  }

  var guardado = null;
  try { guardado = localStorage.getItem(CACHE); } catch (e) {}
  if (guardado) { try { aplicar(JSON.parse(guardado)); } catch (e) { guardado = null; } }

  if (!window.fetch || !window.BANCO || !BANCO.url) return;
  function buscar(caminho) {
    return fetch(BANCO.url + "/rest/v1/" + caminho, { headers: { apikey: BANCO.chave } })
      .then(function (r) { return r.ok ? r.json() : Promise.reject(); });
  }
  Promise.all([
    buscar("encontros?select=dia,hora,nome,nota&order=dia,hora"),
    buscar("eventos?select=*&order=data")
  ]).then(function (r) {
    var novo = { encontros: r[0], eventos: r[1] }, texto = JSON.stringify(novo);
    if (texto === guardado) return;
    try { localStorage.setItem(CACHE, texto); } catch (e) {}
    aplicar(novo);
    document.dispatchEvent(new CustomEvent("ibvs:agenda"));
  }).catch(function () {});   // sem conexão ou sem as tabelas: fica o que já está na tela
})();
