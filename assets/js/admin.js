/* Administração do site: só o administrador. O que se vê aqui é o servidor que entrega;
   sem o papel certo no banco, ele recusa (docs/supabase-admin.sql). */
(function () {
  "use strict";

  var sessao = Conta.usuario();
  if (!sessao) { location.replace("entrar.html"); return; }

  var CARGOS = { membro: "Membro", lider: "Líder de ministério", pastor: "Pastor", admin: "Administrador" };
  var resumo = document.getElementById("resumo"), lista = document.getElementById("lista");

  if (sessao.papel !== "admin") {
    resumo.textContent = "Esta página é do administrador. Se você acabou de virar um, saia e entre de novo.";
    return;
  }

  function no(tag, classe, texto) {
    var n = document.createElement(tag);
    if (classe) n.className = classe;
    if (texto) n.textContent = texto;   // nomes vêm do cadastro: nunca como HTML
    return n;
  }
  function iniciais(nome) {
    var p = String(nome || "?").trim().split(/\s+/);
    return (p[0].charAt(0) + (p.length > 1 ? p[p.length - 1].charAt(0) : "")).toUpperCase();
  }
  function grupo(titulo, tipo, nome, opcoes, marcadas) {
    var f = no("fieldset"), caixa = no("div", "pessoa__opcoes");
    f.appendChild(no("legend", "", titulo));
    Object.keys(opcoes).forEach(function (valor) {
      var l = no("label", "escolher-um"), i = no("input");
      i.type = tipo; i.name = nome; i.value = valor; i.checked = marcadas.indexOf(valor) > -1;
      l.appendChild(i); l.appendChild(no("span", "", opcoes[valor]));
      caixa.appendChild(l);
    });
    f.appendChild(caixa);
    return f;
  }

  function cartao(p) {
    var item = no("li"), ficha = no("details", "pessoa cartao"), topo = no("summary"), quem = no("span", "pessoa__quem");
    var cargo = no("span", "perfil__cargo", CARGOS[p.papel]), corpo = no("form", "pessoa__corpo");
    var rosto = no("span", "pessoa__rosto", iniciais(p.nome));
    rosto.setAttribute("aria-hidden", "true");
    quem.appendChild(no("b", "", p.nome || "(sem nome)"));
    quem.appendChild(no("span", "", p.email));
    topo.appendChild(rosto); topo.appendChild(quem); topo.appendChild(cargo);

    var escolhas = { membro: CARGOS.membro, lider: CARGOS.lider, pastor: CARGOS.pastor };
    // o papel de administrador não se dá nem se tira pela tela
    if (p.papel !== "admin") corpo.appendChild(grupo("Papel", "radio", "papel-" + p.id, escolhas, [p.papel]));
    corpo.appendChild(grupo("Ministérios", "checkbox", "ministerios-" + p.id, Conta.MINISTERIOS, p.ministerios || []));

    var pe = no("div", "pessoa__pe"), salvar = no("button", "acao acao--sol", "Salvar"), estado = no("p");
    salvar.type = "submit"; salvar.disabled = true; estado.setAttribute("role", "status");
    pe.appendChild(salvar); pe.appendChild(estado);
    corpo.appendChild(pe);

    corpo.addEventListener("change", function () { salvar.disabled = false; estado.textContent = ""; });
    corpo.addEventListener("submit", function (e) {
      e.preventDefault();
      var papel = corpo.querySelector("input[type=radio]:checked");
      var novo = papel ? papel.value : p.papel;
      var ministerios = Array.prototype.map.call(corpo.querySelectorAll("input[type=checkbox]:checked"), function (i) { return i.value; });
      salvar.disabled = true; estado.textContent = "Salvando…";
      Conta.rpc("definir_pessoa", { alvo: p.id, novo: novo, novos: ministerios }).then(function () {
        p.papel = novo; p.ministerios = ministerios;
        cargo.textContent = CARGOS[novo];
        estado.textContent = "Salvo. A pessoa vê a mudança quando abrir a área de novo.";
      }, function (erro) { salvar.disabled = false; estado.textContent = erro.message; });
    });

    if (p.papel !== "admin") corpo.appendChild(acesso(p, item, cargo));
    // conta nova: até ser aprovada, a pessoa vê só o que um visitante vê
    if (p.aprovado === false && p.papel !== "admin") {
      var espera = no("div", "pessoa__pe"), aprovar = no("button", "acao acao--sol", "Aprovar conta"), dito = no("p", "", "Aguardando aprovação.");
      aprovar.type = "button"; dito.setAttribute("role", "status");
      cargo.textContent = "Aguardando aprovação";
      aprovar.onclick = function () {
        aprovar.disabled = true; dito.textContent = "Aprovando…";
        Conta.rpc("aprovar_pessoa", { alvo: p.id }).then(function () {
          p.aprovado = true; cargo.textContent = p.bloqueado ? "Bloqueada" : CARGOS[p.papel];
          aprovar.remove(); dito.textContent = "Aprovada. Já vê os avisos de membros e as células.";
        }, function (erro) { aprovar.disabled = false; dito.textContent = erro.message; });
      };
      espera.appendChild(aprovar); espera.appendChild(dito);
      corpo.insertBefore(espera, corpo.firstChild);
      ficha.open = true;
    }
    ficha.appendChild(topo); ficha.appendChild(corpo); item.appendChild(ficha);
    item.setAttribute("data-busca", simples(p.nome + " " + p.email));
    return item;
  }
  // bloquear impede de entrar; apagar tira a conta de vez
  function acesso(p, item, cargo) {
    var caixa = no("div", "pessoa__pe pessoa__acesso"), estado = no("p");
    var trava = no("button", "acao acao--linha"), apaga = no("button", "acao acao--linha", "Apagar conta"), confirmando;
    trava.type = "button"; apaga.type = "button"; estado.setAttribute("role", "status");
    function pintar() {
      trava.textContent = p.bloqueado ? "Desbloquear" : "Bloquear";
      cargo.textContent = p.bloqueado ? "Bloqueada" : CARGOS[p.papel];
    }
    trava.onclick = function () {
      trava.disabled = true; estado.textContent = "Salvando…";
      Conta.rpc("bloquear_pessoa", { alvo: p.id, bloquear: !p.bloqueado }).then(function () {
        p.bloqueado = !p.bloqueado; pintar();
        estado.textContent = p.bloqueado ? "Bloqueada: não consegue mais entrar." : "Liberada.";
      }, function (erro) { estado.textContent = erro.message; }).then(function () { trava.disabled = false; });
    };
    apaga.onclick = function () {
      if (!confirmando) {
        apaga.textContent = "Tocar de novo para apagar de vez";
        confirmando = setTimeout(function () { confirmando = null; apaga.textContent = "Apagar conta"; }, 5000);
        return;
      }
      clearTimeout(confirmando); apaga.disabled = true; estado.textContent = "Apagando…";
      Conta.rpc("excluir_pessoa", { alvo: p.id }).then(function () { item.remove(); },
        function (erro) { apaga.disabled = false; estado.textContent = erro.message; });
    };
    pintar();
    caixa.appendChild(trava); caixa.appendChild(apaga); caixa.appendChild(estado);
    return caixa;
  }

  // "julio" acha "Júlio"
  function simples(t) { return String(t).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase(); }

  /* ---- Abas ---- */
  var abas = document.querySelector(".admin__abas"), pedidas = {};
  function mostrarAba() {
    var qual = location.hash.slice(1);
    var carregar = { mensagens: carregarMensagens, agenda: carregarAgenda, avisos: carregarAvisos, site: carregarSite,
      videos: carregarVideos, celulas: carregarCelulas, problemas: conferirSite };
    if (!carregar[qual]) qual = "pessoas";
    abas.hidden = false;
    ["pessoas"].concat(Object.keys(carregar)).forEach(function (n) { document.getElementById(n).hidden = n !== qual; });
    Array.prototype.forEach.call(abas.children, function (a) {
      if (a.getAttribute("href") === "#" + qual) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
    resumo.hidden = qual !== "pessoas";
    if (carregar[qual] && !pedidas[qual]) { pedidas[qual] = true; carregar[qual](); }
  }
  window.addEventListener("hashchange", function () { mostrarAba(); window.scrollTo(0, 0); });

  /* ---- Agenda ---- */
  var DIAS = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
  function campo(rotulo, nome, tipo, valor, extra) {
    var caixa = no("label", "campo"), i = no(tipo === "dia" || tipo === "lista" ? "select" : tipo === "longo" ? "textarea" : "input");
    var opcoes = tipo === "dia" ? DIAS.map(function (d, n) { return [n, d]; }) : tipo === "lista" ? extra.opcoes : null;
    if (opcoes) { opcoes.forEach(function (par) { var o = no("option", "", par[1]); o.value = par[0]; i.appendChild(o); }); if (tipo === "lista") extra = {}; }
    else if (tipo === "longo") i.rows = 3;
    else i.type = tipo;
    i.name = nome; i.value = valor === undefined ? "" : valor;
    for (var k in extra) i.setAttribute(k, extra[k]);
    caixa.appendChild(no("span", "", rotulo)); caixa.appendChild(i);
    return caixa;
  }
  var TIPOS = {
    encontro: {
      tabela: "encontros",
      titulo: function (d) { return d.id ? d.nome + (d.nota ? " (" + d.nota + ")" : "") : "Novo culto ou encontro"; },
      linha: function (d) { return d.id ? DIAS[d.dia] + ", " + d.hora.slice(0, 5) : ""; },
      campos: function (d) {
        return [campo("Dia", "dia", "dia", d.dia || 0, {}), campo("Hora", "hora", "time", (d.hora || "").slice(0, 5), { required: "" }),
          campo("Nome", "nome", "text", d.nome, { required: "", maxlength: 80 }), campo("Observação (se quiser)", "nota", "text", d.nota, { maxlength: 40, placeholder: "Ex.: Manhã" })];
      },
      ler: function (f) { return { dia: +f.dia.value, hora: f.hora.value, nome: f.nome.value.trim(), nota: f.nota.value.trim() }; }
    },
    evento: {
      tabela: "eventos",
      titulo: function (d) { return d.id ? d.texto : "Novo evento"; },
      linha: function (d) {
        if (!d.id) return "";
        var br = function (x) { return x.split("-").reverse().join("/"); };
        return br(d.data) + (d.fim ? " a " + br(d.fim) : "") + ((d.fim || d.data) < dataLocal(new Date()) ? ", já passou" : "");
      },
      campos: function (d) {
        return [campo("Data", "data", "date", d.data, { required: "" }),
          campo("Último dia (se durar mais de um)", "fim", "date", d.fim || "", {}),
          campo("O que vai acontecer", "texto", "text", d.texto, { required: "", maxlength: 200, placeholder: "Nome, hora e lugar" })];
      },
      ler: function (f, forma, d) {
        var corpo = { data: f.data.value, texto: f.texto.value.trim() };
        if (f.fim.value && f.fim.value < corpo.data) throw new Error("O último dia não pode ser antes da data.");
        if (f.fim.value || d.fim !== undefined) corpo.fim = f.fim.value || null;
        return corpo;
      }
    }
  };

  // cartaz: no máximo 1000px e JPEG leve, para quem abre no celular com pouca internet
  function encolher(arquivo) {
    return new Promise(function (certo, errado) {
      var img = new Image(), url = URL.createObjectURL(arquivo);
      var falhou = function () { errado(new Error("Não consegui abrir essa imagem. Tente uma foto em JPG ou PNG.")); };
      img.onload = function () {
        var f = Math.min(1, 1000 / Math.max(img.naturalWidth, img.naturalHeight)), tela = document.createElement("canvas");
        tela.width = Math.round(img.naturalWidth * f); tela.height = Math.round(img.naturalHeight * f);
        var c = tela.getContext("2d");
        c.fillStyle = "#FFF"; c.fillRect(0, 0, tela.width, tela.height);
        c.drawImage(img, 0, 0, tela.width, tela.height);
        URL.revokeObjectURL(url);
        tela.toBlob(function (b) { if (b) certo(b); else falhou(); }, "image/jpeg", .8);
      };
      img.onerror = function () { URL.revokeObjectURL(url); falhou(); };
      img.src = url;
    });
  }
  function dataLocal(d) { return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  var PARA = { todos: "Todo mundo no site", membros: "Só quem entrou na conta" };

  TIPOS.aviso = {
    tabela: "avisos",
    titulo: function (d) { return d.id ? d.titulo : "Novo aviso"; },
    linha: function (d) {
      if (!d.id) return "";
      var quando = d.ate.split("-").reverse().join("/");
      return (d.ate < dataLocal(new Date()) ? "Saiu do ar em " : "No ar até ") + quando + ", " + (d.publico === "membros" ? "só membros" : "todo mundo");
    },
    campos: function (d) {
      var mes = new Date(); mes.setDate(mes.getDate() + 30);
      var arquivo = campo("Cartaz (se quiser)", "arquivo", "file", undefined, { accept: "image/*" });
      var atual = no("div", "cartaz-atual"), img = no("img"), tirar = no("button", "area-link", "Tirar o cartaz");
      img.alt = "Cartaz atual"; tirar.type = "button";
      atual.appendChild(img); atual.appendChild(tirar);
      atual.hidden = !d.imagem; if (d.imagem) img.src = d.imagem;
      tirar.onclick = function () { atual.hidden = true; atual.setAttribute("data-tirado", ""); };
      return [campo("Título", "titulo", "text", d.titulo, { required: "", maxlength: 80 }),
        campo("Recado", "texto", "longo", d.texto, { maxlength: 500 }),
        arquivo, atual,
        grupo("Quem vê", "radio", "publico", PARA, [d.publico || "todos"]),
        campo("Fica no ar até", "ate", "date", d.ate || dataLocal(mes), { required: "" }),
        campo("Link (se quiser)", "link", "url", d.link, { maxlength: 300, placeholder: "https://", pattern: "https://.*" })];
    },
    // envia o cartaz novo antes de gravar o aviso
    ler: function (f, forma, d) {
      var corpo = { titulo: f.titulo.value.trim(), texto: f.texto.value.trim(), publico: f.publico.value, ate: f.ate.value, link: f.link.value.trim(),
        imagem: forma.querySelector("[data-tirado]") ? "" : d.imagem || "" };
      var arquivo = f.arquivo.files[0];
      if (!arquivo) return corpo;
      return encolher(arquivo).then(Conta.enviarFoto).then(function (endereco) { corpo.imagem = endereco; return corpo; });
    },
    depois: function (antes, agora, forma) {
      if (antes.imagem && antes.imagem !== agora.imagem) Conta.apagarFoto(antes.imagem);
      var atual = forma.querySelector(".cartaz-atual");
      atual.removeAttribute("data-tirado"); atual.hidden = !agora.imagem;
      if (agora.imagem) atual.querySelector("img").src = agora.imagem;
      forma.elements.arquivo.value = "";
    },
    apagou: function (d) { Conta.apagarFoto(d.imagem); }
  };

  function carregarAvisos() {
    var estado = document.getElementById("avisos-estado"), lista = document.getElementById("lista-avisos");
    var botao = document.getElementById("novo-aviso");
    Conta.pedir("GET", "avisos?select=*&order=criado.desc").then(function (r) {
      r.forEach(function (d) { lista.appendChild(item("aviso", d)); });
      estado.textContent = r.length ? "" : "Nenhum aviso publicado.";
      botao.disabled = false;
      botao.onclick = function () {
        var li = item("aviso", {});
        lista.insertBefore(li, lista.firstChild);
        li.firstChild.open = true;
        li.querySelector("input").focus();
        estado.textContent = "";
      };
    }, function (erro) { pedidas.avisos = false; estado.textContent = erro.message; });
  }

  /* ---- Problemas ---- */
  var NIVEIS = { problema: "Problema", atencao: "Atenção", ok: "Tudo certo" };
  function cartaoProblema(a) {
    var li = no("li"), temMais = a.explicacao || a.itens || a.aba;
    var ficha = no(temMais ? "details" : "div", "pessoa cartao"), topo = no(temMais ? "summary" : "div", temMais ? "" : "achado__topo");
    var quem = no("span", "pessoa__quem");
    quem.appendChild(no("b", "", a.titulo));
    topo.appendChild(no("span", "nivel nivel--" + a.nivel, NIVEIS[a.nivel])); topo.appendChild(quem);
    ficha.appendChild(topo);
    if (temMais) {
      var corpo = no("div", "pessoa__corpo");
      if (a.explicacao) corpo.appendChild(no("p", "", a.explicacao));
      if (a.itens) {
        var ul = no("ul", "achado__itens");
        a.itens.forEach(function (t) { ul.appendChild(no("li", "", t)); });
        corpo.appendChild(ul);
      }
      if (a.aba) { var ir = no("a", "area-link", "Resolver agora"); ir.href = "#" + a.aba; corpo.appendChild(ir); }
      ficha.appendChild(corpo);
    }
    li.appendChild(ficha);
    return li;
  }
  function conferirSite() {
    var estado = document.getElementById("problemas-estado"), lista = document.getElementById("lista-problemas");
    var botao = document.getElementById("conferir");
    botao.disabled = true; botao.onclick = conferirSite;
    estado.textContent = "Conferindo…"; lista.textContent = "";
    Saude.conferir().then(function (achados) {
      var conta = { problema: 0, atencao: 0, ok: 0 };
      achados.forEach(function (a) { conta[a.nivel]++; lista.appendChild(cartaoProblema(a)); });
      estado.textContent = !conta.problema && !conta.atencao ? "Nenhum problema encontrado."
        : (conta.problema === 1 ? "1 problema" : conta.problema + " problemas") + " e " + conta.atencao + (conta.atencao === 1 ? " ponto de atenção." : " pontos de atenção.");
    }).catch(function () { estado.textContent = "Não consegui conferir agora. Tente de novo."; })
      .then(function () { botao.disabled = false; });
  }

  function item(tipo, dados) {
    var t = TIPOS[tipo], li = no("li"), ficha = no("details", "pessoa cartao"), topo = no("summary"), quem = no("span", "pessoa__quem");
    var titulo = no("b"), linha = no("span"), forma = no("form", "pessoa__corpo forma-caixa");
    quem.appendChild(titulo); quem.appendChild(linha); topo.appendChild(quem);
    function escrever() { titulo.textContent = t.titulo(dados); linha.textContent = t.linha(dados); }
    t.campos(dados).forEach(function (c) { forma.appendChild(c); });

    var pe = no("div", "pessoa__pe"), salvar = no("button", "acao acao--sol", "Salvar");
    var apagar = no("button", "acao acao--linha", "Apagar"), estado = no("p");
    salvar.type = "submit"; apagar.type = "button"; estado.setAttribute("role", "status");
    pe.appendChild(salvar); pe.appendChild(apagar); pe.appendChild(estado);
    forma.appendChild(pe);

    var confirmando;
    function desarmar() { clearTimeout(confirmando); confirmando = null; apagar.textContent = "Apagar"; }
    function pedir(metodo, corpo) {
      var caminho = t.tabela + (dados.id ? "?id=eq." + dados.id : "");
      return Conta.pedir(metodo, caminho, corpo).then(function (r) {
        if (!r || !r.length) throw new Error("O banco não deixou mudar. Saia e entre de novo.");
        return r[0];
      });
    }
    forma.addEventListener("input", function () { estado.textContent = ""; });
    forma.addEventListener("submit", function (e) {
      e.preventDefault();
      salvar.disabled = true; estado.textContent = "Salvando…";
      new Promise(function (certo) { certo(t.ler(forma.elements, forma, dados)); })
        .then(function (corpo) { return pedir(dados.id ? "PATCH" : "POST", corpo); })
        .then(function (r) {
          var antes = dados;
          dados = r; escrever();
          return Promise.resolve(t.depois && t.depois(antes, r, forma)).then(function () { estado.textContent = "Salvo. Já está no site."; });
        })
        .catch(function (erro) { estado.textContent = erro.message; })
        .then(function () { salvar.disabled = false; });
    });
    apagar.addEventListener("click", function () {
      if (!dados.id) { li.remove(); return; }
      // primeiro toque pergunta, o segundo apaga
      if (!confirmando) { apagar.textContent = "Tocar de novo para apagar"; confirmando = setTimeout(desarmar, 4000); return; }
      desarmar(); apagar.disabled = true;
      pedir("DELETE").then(function () { if (t.apagou) t.apagou(dados); li.remove(); }, function (erro) { apagar.disabled = false; estado.textContent = erro.message; });
    });

    escrever();
    ficha.appendChild(topo); ficha.appendChild(forma); li.appendChild(ficha);
    return li;
  }

  function carregarAgenda() {
    var estado = document.getElementById("agenda-estado");
    var listas = { encontro: document.getElementById("lista-encontros"), evento: document.getElementById("lista-eventos") };
    Promise.all([
      Conta.pedir("GET", "encontros?select=*&order=dia,hora"),
      Conta.pedir("GET", "eventos?select=*&order=data")
    ]).then(function (r) {
      r[0].forEach(function (d) { listas.encontro.appendChild(item("encontro", d)); });
      r[1].forEach(function (d) { listas.evento.appendChild(item("evento", d)); });
      estado.textContent = "";
      ["encontro", "evento"].forEach(function (tipo) {
        var botao = document.getElementById("novo-" + tipo);
        botao.disabled = false;
        botao.onclick = function () {
          var li = item(tipo, {});
          listas[tipo].appendChild(li);
          li.firstChild.open = true;
          li.querySelector("input").focus();
        };
      });
    }, function (erro) { pedidas.agenda = false; estado.textContent = erro.message; });
  }

  /* ---- Mensagens ---- */
  var abaMensagens = document.querySelector('.admin__abas a[href="#mensagens"]');
  function contar(n) { abaMensagens.textContent = n ? "Mensagens (" + n + ")" : "Mensagens"; }
  function carregarMensagens() {
    var filtro = document.getElementById("mensagens-tipo");
    function listar() {
      Caixa.listar(document.getElementById("lista-mensagens"), document.getElementById("mensagens-estado"),
        { marcar: true, apagar: true, responder: true, filtro: filtro.value ? "&tipo=eq." + filtro.value : "", contar: filtro.value ? null : contar })
        .catch(function () { pedidas.mensagens = false; });
    }
    filtro.onchange = listar;
    listar();
  }

  function carregarSite() { SiteAdmin.carregar(encolher).catch(function () { pedidas.site = false; }); }

  /* ---- Lista simples com botão de novo (vídeos e células) ---- */
  function carregarLista(aba, tipo, pedido, novoNoFim, vazio) {
    var estado = document.getElementById(aba + "-estado"), ul = document.getElementById("lista-" + aba);
    var botao = document.getElementById("novo-" + tipo);
    pedido.then(function (r) {
      r.forEach(function (d) { ul.appendChild(item(tipo, d)); });
      estado.textContent = r.length ? "" : vazio;
      botao.disabled = false;
      botao.onclick = function () {
        var li = item(tipo, {});
        ul.insertBefore(li, novoNoFim ? null : ul.firstChild);
        li.firstChild.open = true;
        li.querySelector("input").focus();
        estado.textContent = "";
      };
    }).catch(function (erro) { pedidas[aba] = false; estado.textContent = erro.message; });
  }

  /* ---- Vídeos do Assista ---- */
  var ETIQUETAS = ["Cultos", "Conferências", "Homens", "Mulheres", "Jovens"];
  // aceita o link inteiro do YouTube ou só o código
  function codigoDoVideo(t) {
    t = String(t).trim();
    var m = t.match(/(?:v=|youtu\.be\/|shorts\/|live\/|embed\/)([A-Za-z0-9_-]{11})/) || t.match(/^([A-Za-z0-9_-]{11})$/);
    return m && m[1];
  }
  TIPOS.video = {
    tabela: "videos",
    titulo: function (d) { return d.id ? d.titulo : "Novo vídeo"; },
    linha: function (d) { return d.id ? d.tag : ""; },
    campos: function (d) {
      var link = campo("Link do YouTube", "link", "text", d.id ? "https://youtu.be/" + d.id : "", { required: "" });
      if (d.id) link.querySelector("input").readOnly = true;
      return [link, campo("Título", "titulo", "text", d.titulo, { required: "", maxlength: 120 }),
        campo("Uma frase sobre o vídeo", "texto", "text", d.texto, { maxlength: 240 }),
        campo("Assunto", "tag", "lista", d.tag || "Cultos", { opcoes: ETIQUETAS.map(function (x) { return [x, x]; }) })];
    },
    ler: function (f, forma, d) {
      var corpo = { titulo: f.titulo.value.trim(), texto: f.texto.value.trim(), tag: f.tag.value };
      if (!d.id) {
        corpo.id = codigoDoVideo(f.link.value);
        if (!corpo.id) throw new Error("Não reconheci esse link do YouTube.");
      }
      return corpo;
    }
  };
  function carregarVideos() {
    carregarLista("videos", "video", Conta.pedir("GET", "videos?select=*&order=criado.desc"), false, "Nenhum vídeo na lista.");
  }

  /* ---- Células ---- */
  var gente = [], participa = {};
  TIPOS.celula = {
    tabela: "celulas",
    titulo: function (d) { return d.id ? d.nome : "Nova célula"; },
    linha: function (d) { return d.id ? DIAS[d.dia] + (d.hora ? ", " + d.hora.slice(0, 5) : "") + (d.bairro ? ", " + d.bairro : "") : ""; },
    campos: function (d) {
      var nomes = {};
      gente.forEach(function (p) { nomes[p.id] = p.nome || p.email; });
      var dentro = gente.filter(function (p) { return d.id && participa[p.id] === d.id; }).map(function (p) { return p.id; });
      return [campo("Nome da célula", "nome", "text", d.nome, { required: "", maxlength: 60 }),
        campo("Dia", "dia", "dia", d.dia || 0, {}), campo("Hora", "hora", "time", (d.hora || "").slice(0, 5), {}),
        campo("Bairro", "bairro", "text", d.bairro, { maxlength: 60 }),
        campo("Endereço (só quem é da célula vê)", "local", "text", d.local, { maxlength: 160 }),
        campo("Líder", "lider", "lista", d.lider || "", { opcoes: [["", "Sem líder definido"]].concat(gente.map(function (p) { return [p.id, nomes[p.id]]; })) }),
        grupo("Participantes (cada pessoa fica em uma célula)", "checkbox", "membros", nomes, dentro)];
    },
    ler: function (f) {
      return { nome: f.nome.value.trim(), dia: +f.dia.value, hora: f.hora.value || null, bairro: f.bairro.value.trim(),
        local: f.local.value.trim(), lider: f.lider.value || null };
    },
    depois: function (antes, agora, forma) {
      var marcados = Array.prototype.map.call(forma.querySelectorAll('input[name="membros"]:checked'), function (i) { return i.value; });
      // uma chamada só: se a internet cair no meio, a célula não fica vazia
      return Conta.rpc("salvar_membros_celula", { p_celula: agora.id, p_usuarios: marcados })
        .then(function () {
          Object.keys(participa).forEach(function (u) { if (participa[u] === agora.id) delete participa[u]; });
          marcados.forEach(function (u) { participa[u] = agora.id; });
        });
    }
  };
  function carregarCelulas() {
    carregarLista("celulas", "celula", Promise.all([
      Conta.pedir("GET", "celulas?select=*&order=nome"), Conta.rpc("pessoas"), Conta.pedir("GET", "celula_membros?select=*")
    ]).then(function (r) {
      gente = r[1]; participa = {};
      r[2].forEach(function (x) { participa[x.usuario] = x.celula; });
      return r[0];
    }), true, "Nenhuma célula cadastrada.");
  }

  Conta.rpc("pessoas").then(function (pessoas) {
    pessoas.forEach(function (p) { lista.appendChild(cartao(p)); });
    var esperando = pessoas.filter(function (p) { return p.aprovado === false && p.papel !== "admin"; }).length;
    resumo.textContent = (pessoas.length === 1 ? "1 pessoa com conta" : pessoas.length + " pessoas com conta") +
      (esperando ? ", " + esperando + " aguardando aprovação" : "");
    // sozinho na lista: já mostra aberto o que dá para fazer
    if (pessoas.length === 1) {
      lista.querySelector("details").open = true;
      document.getElementById("sozinho").hidden = false;
    }
    mostrarAba();
    // quantas mensagens novas, já na aba
    Conta.pedir("GET", "mensagens?select=id&lida=is.false").then(function (r) { contar(r.length); }, function () {});
  }, function (erro) { resumo.textContent = erro.message; });

  document.getElementById("busca").addEventListener("input", function () {
    var q = simples(this.value.trim()), achou = 0;
    Array.prototype.forEach.call(lista.children, function (li) {
      li.hidden = li.getAttribute("data-busca").indexOf(q) < 0;
      if (!li.hidden) achou++;
    });
    document.getElementById("nenhuma").hidden = achou > 0;
  });
})();
