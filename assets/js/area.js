/* Entrar, criar conta e a área do membro. */
(function () {
  "use strict";

  var pagina = document.body.getAttribute("data-pagina");

  function emailOk(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v); }
  // data que existe, não é futura e não passa de 120 anos
  function nascimentoOk(v) { return !!v && new Date(v + "T12:00:00") <= new Date() && anosDesde(v) <= 120; }
  function anosDesde(iso) {
    var d = new Date(iso + "T12:00:00"), h = new Date();
    var a = h.getFullYear() - d.getFullYear();
    if (h.getMonth() < d.getMonth() || (h.getMonth() === d.getMonth() && h.getDate() < d.getDate())) a--;
    return a;
  }
  function aviso(texto, tipo) {
    var r = document.querySelector(".recado");
    if (!r) return;
    r.textContent = texto;
    r.className = "recado is-visivel recado--" + (tipo || "ok");
  }

  /* ------------------------------------------------------------------
     Página: entrar (login e cadastro)
     ------------------------------------------------------------------ */
  /* "Quero servir": os botões dos ministérios chegam com ?servir=louvor. A intenção
     fica guardada até a pessoa entrar, mesmo que antes precise confirmar o e-mail. */
  var SERVIR = "ibvs-servir";
  var MINISTERIOS = {
    louvor: "Louvor", arca: "Arca", imersao: "Imersão", lumi: "Lumi (crianças)",
    mulheres: "Valiosas (mulheres)", "acao-social": "Ação social", recepcao: "Recepção", midia: "Mídia"
  };
  function intencao() { try { return localStorage.getItem(SERVIR); } catch (e) { return null; } }
  function destino() { return "membro.html"; }

  function paginaEntrar() {
    var pedido = new URLSearchParams(location.search).get("servir");
    if (pedido !== null) { try { localStorage.setItem(SERVIR, pedido || "1"); } catch (e) {} }
    var link = Conta.linkDeSenha();
    if (!link && Conta.usuario()) { location.replace(destino()); return; }
    // confirmou o e-mail (ou entrou) em outra aba: esta segue junto
    window.addEventListener("storage", function (e) {
      if (e.key === "ibvs-sessao" && Conta.usuario()) location.replace(destino());
    });

    var formas = {
      entrar: document.getElementById("forma-entrar"), criar: document.getElementById("forma-criar"),
      esqueci: document.getElementById("forma-esqueci"), nova: document.getElementById("forma-nova"),
      aviso: document.getElementById("forma-aviso")
    };
    var chaveSenha = null;
    Campos.data(document.getElementById("cr-nascimento"), { nome: "nascimento", rotulo: "Data de nascimento", idade: true });
    Campos.lista(formas.criar.elements.tempo);
    var botoes = document.querySelectorAll("[data-modo]");
    var recado = document.querySelector(".recado");
    var modos = document.querySelector(".conta__modos");
    var palco = document.querySelector(".conta__palco");
    var passos = formas.criar.querySelectorAll(".passo");
    var passo = 1;
    var quieto = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

    // troca o conteúdo com a altura acompanhando e o novo entrando de lado (sentido: 1 avança, -1 volta)
    function deslizar(sentido, mudar) {
      var antes = palco.offsetHeight;
      mudar();
      if (quieto || !palco.animate) return;
      var novo = palco.querySelector(":scope > :not([hidden])");
      var jeito = { duration: 320, easing: "cubic-bezier(.3, .9, .3, 1)" };
      palco.classList.add("conta__palco--mexendo");
      palco.animate([{ height: antes + "px" }, { height: palco.offsetHeight + "px" }], jeito).onfinish = function () {
        palco.classList.remove("conta__palco--mexendo");
      };
      novo.animate([{ opacity: 0, transform: "translateX(" + sentido * 32 + "px)" }, { opacity: 1, transform: "none" }], jeito);
    }
    function irPasso(n) {
      passo = n;
      Array.prototype.forEach.call(passos, function (p) { p.hidden = +p.getAttribute("data-passo") !== n; });
      formas.criar.setAttribute("data-em", n);

      formas.criar.querySelector("[data-voltar-passo]").hidden = n === 1;
      document.getElementById("onde").textContent = n === 1 ? "Passo 1 de 2: sobre você" : "Passo 2 de 2: seu acesso";
    }
    function esconderSenhas() {
      Array.prototype.forEach.call(document.querySelectorAll("[data-ver-senha]"), function (b) { verSenha(b, false); });
    }
    function verSenha(botao, ver) {
      Array.prototype.forEach.call(botao.form.querySelectorAll(".senha input"), function (i) { i.type = ver ? "text" : "password"; });
      botao.setAttribute("aria-pressed", ver ? "true" : "false");
      botao.textContent = ver ? "Ocultar" : "Mostrar";
    }

    function mostrar(qual) {
      Object.keys(formas).forEach(function (k) { formas[k].hidden = k !== qual; });
      Array.prototype.forEach.call(modos.querySelectorAll("[data-modo]"), function (b) {
        b.setAttribute("aria-pressed", b.getAttribute("data-modo") === qual ? "true" : "false");
      });
      modos.setAttribute("data-em", qual);
      modos.hidden = qual !== "entrar" && qual !== "criar";
      recado.className = "recado"; recado.textContent = "";
      esconderSenhas();
    }
    Array.prototype.forEach.call(botoes, function (b) {
      b.addEventListener("click", function () {
        var qual = b.getAttribute("data-modo");
        if (!formas[qual].hidden) return;
        deslizar(qual === "entrar" ? -1 : 1, function () { mostrar(qual); });
        // nas abas o foco fica onde está (no celular o teclado não pula na tela)
        if (b.parentNode !== modos) formas[qual].querySelector("input:not([type=hidden])").focus({ preventScroll: true });
      });
    });
    formas.criar.querySelector("[data-voltar-passo]").addEventListener("click", function () {
      deslizar(-1, function () { recado.className = "recado"; recado.textContent = ""; esconderSenhas(); irPasso(1); });
      formas.criar.elements.nome.focus({ preventScroll: true });
    });
    mostrar("entrar");
    irPasso(1);

    Array.prototype.forEach.call(document.querySelectorAll("[data-ver-senha]"), function (b) {
      b.addEventListener("click", function () { verSenha(b, b.getAttribute("aria-pressed") !== "true"); });
    });

    if (intencao()) {
      var nome = MINISTERIOS[intencao()];
      var faixa = document.getElementById("porque");
      faixa.textContent = "Para servir " + (nome ? "em " + nome : "nos ministérios") + " é preciso ter conta. Entre ou crie a sua.";
      faixa.hidden = false;
    }

    function enviar(forma, validar, acao) {
      forma.addEventListener("submit", function (ev) {
        ev.preventDefault();
        var f = forma.elements, erro = validar(f);
        if (erro) { aviso(erro[0], "erro"); var alvo = f[erro[1]]; if (alvo.foco) alvo.foco(); else alvo.focus(); return; }
        var botao = ev.submitter || forma.querySelector("[type=submit]");
        botao.disabled = true;
        recado.className = "recado"; recado.textContent = "";
        acao(f).then(function (r) {
          // as respostas não dizem se o e-mail tem conta ou não
          if (r.confirmar || r.enviado) {
            forma.reset();
            if (forma === formas.criar) irPasso(1);
            porId("feito-texto").textContent = r.enviado
              ? "Caso essa conta exista, você vai receber um e-mail com o link para criar a senha nova."
              : "Se o cadastro for novo, o link para confirmar a conta chega em instantes.";
            porId("feito-nota").textContent = r.enviado
              ? "Não chegou? Olhe a caixa de spam."
              : "Confirmando neste navegador, esta página entra sozinha. Não chegou? Olhe o spam. Se você já tinha conta, entre ou use “Esqueci a senha”.";
            deslizar(1, function () { mostrar("aviso"); });
            formas.aviso.querySelector("h2").focus({ preventScroll: true });
          } else location.href = destino();
          botao.disabled = false;
        }).catch(function (e) { aviso(e.message, "erro"); botao.disabled = false; });
      });
    }

    enviar(formas.entrar, function (f) {
      if (!emailOk(f.email.value.trim())) return ["Escreva um e-mail válido.", "email"];
      if (!f.senha.value) return ["Escreva sua senha.", "senha"];
    }, function (f) { return Conta.entrar(f.email.value.trim().toLowerCase(), f.senha.value); });

    enviar(formas.esqueci, function (f) {
      if (!emailOk(f.email.value.trim())) return ["Escreva um e-mail válido.", "email"];
    }, function (f) { return Conta.esqueci(f.email.value.trim().toLowerCase()); });

    function senhaOk(f) {
      if (f.senha.value.length < 8) return ["A senha precisa ter pelo menos 8 caracteres.", "senha"];
      if (f.senha.value !== f.confirma.value) return ["As duas senhas não são iguais.", "confirma"];
    }
    enviar(formas.nova, function (f) {
      return senhaOk(f);
    }, function (f) { return Conta.novaSenha(f.senha.value, chaveSenha); });

    if (link) {
      history.replaceState(null, "", location.pathname);
      if (link.chave) { chaveSenha = link.chave; mostrar("nova"); }
      else if (link.confirmado) {
        aviso("E-mail confirmado. Entrando…", "ok");
        Conta.entrarPorLink(link.confirmado, link.renova)
          .then(function () { location.replace(destino()); })
          .catch(function () { aviso("E-mail confirmado. Agora é só entrar.", "ok"); });
      }
      else aviso(link.erro, "erro");
    }

    // o mesmo envio serve aos dois passos: no primeiro, só avança
    formas.criar.addEventListener("submit", function (ev) {
      if (passo !== 1) return;
      ev.preventDefault();
      ev.stopImmediatePropagation();
      var f = formas.criar.elements;
      var erro = f.nome.value.trim().length < 3 ? ["Escreva seu nome.", "nome"]
        : !nascimentoOk(f.nascimento.value) ? ["Escreva sua data de nascimento.", "nascimento"]
        : !f.tempo.value ? ["Diga há quanto tempo você está na igreja.", "tempo"] : null;
      if (erro) { aviso(erro[0], "erro"); var alvo = f[erro[1]]; if (alvo.foco) alvo.foco(); else alvo.focus(); return; }
      deslizar(1, function () { recado.className = "recado"; recado.textContent = ""; irPasso(2); });
      f.email.focus({ preventScroll: true });
    });
    enviar(formas.criar, function (f) {
      if (!emailOk(f.email.value.trim())) return ["Escreva um e-mail válido.", "email"];
      var erro = senhaOk(f);
      if (erro) return erro;
      if (!f.aceito.checked) return ["Marque a caixa para continuar.", "aceito"];
    }, function (f) {
      return Conta.cadastrar({
        nome: f.nome.value.trim(), nascimento: f.nascimento.value, email: f.email.value.trim().toLowerCase(),
        senha: f.senha.value, tempo: f.tempo.value
      });
    });

    
  }

  /* ------------------------------------------------------------------
     Página: membro (painel em abas)
     ------------------------------------------------------------------ */
  /* Só versículos já conferidos na NVI e usados no site. */
  var PALAVRAS = [
    ["Eu sou a luz do mundo. Quem me segue nunca andará em trevas, mas terá a luz da vida.", "João 8:12"],
    ["Lâmpada para os meus pés é a tua palavra, e luz para o meu caminho.", "Salmos 119:105"],
    ["Não andem ansiosos por coisa alguma, mas em tudo, por meio da oração e da súplica, com ação de graças, apresentem os seus pedidos a Deus.", "Filipenses 4:6"],
    ["Vocês são a luz do mundo.", "Mateus 5:14"],
    ["Eu, porém, e a minha família serviremos ao Senhor.", "Josué 24:15"],
    ["Todo ser que respira louve ao Senhor!", "Salmos 150:6"],
    ["Eu sou a porta; quem entra por mim será salvo.", "João 10:9"]
  ];

  function no(tag, classe, texto) {
    var n = document.createElement(tag);
    if (classe) n.className = classe;
    if (texto) n.textContent = texto;
    return n;
  }
  function porId(id) { return document.getElementById(id); }

  function paginaMembro() {
    var sessao = Conta.usuario();
    if (!sessao) { location.replace("entrar.html"); return; }
    // dados de exemplo da área antiga, que não existe mais
    try { localStorage.removeItem("ibvs-area-v2"); } catch (e) {}

    var agora = new Date(), primeiro = String(sessao.nome || "").split(" ")[0];
    porId("ola").textContent = "Paz, " + primeiro + "!";
    var hoje = agora.toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" });
    porId("hoje").textContent = hoje.charAt(0).toUpperCase() + hoje.slice(1);

    var palavra = PALAVRAS[Math.floor((agora - agora.getTimezoneOffset() * 60000) / 86400000) % PALAVRAS.length];
    porId("versiculo").textContent = "“" + palavra[0] + "”";
    porId("referencia").textContent = palavra[1];

    var doisDigitos = function (n) { return (n < 10 ? "0" : "") + n; };
    if (sessao.nascimento && sessao.nascimento.slice(5) === doisDigitos(agora.getMonth() + 1) + "-" + doisDigitos(agora.getDate())) {
      porId("aniversario").textContent = "Feliz aniversário, " + primeiro + "! A família IBVS celebra a sua vida hoje.";
      porId("aniversario").hidden = false;
    }
    var quer = intencao();
    if (quer) {
      porId("servir").textContent = "Você quer servir" + (MINISTERIOS[quer] ? " em " + MINISTERIOS[quer] : " em um ministério") + ". Veja a aba Servir.";
      porId("servir").hidden = false;
    }

    montarPerfil(sessao);
    Conta.atualizarPapel().then(function (mudou) { if (mudou) location.reload(); });

    // a aba Liderança é de líder de ministério, líder de célula, pastor e administrador
    if ((!sessao.papel || sessao.papel === "membro") && !sessao.lideraCelula) {
      document.querySelector('.painel__abas a[data-aba="lider"]').remove();
      porId("aba-lider").remove();
    }

    var links = document.querySelectorAll(".painel__abas a"), abas = document.querySelectorAll(".aba");
    function mostrar() {
      var qual = location.hash.slice(1);
      if (!porId("aba-" + qual)) qual = "inicio";
      Array.prototype.forEach.call(abas, function (a) { a.hidden = a.id !== "aba-" + qual; });
      Array.prototype.forEach.call(links, function (l) {
        if (l.getAttribute("data-aba") === qual) l.setAttribute("aria-current", "page"); else l.removeAttribute("aria-current");
      });
    }
    window.addEventListener("hashchange", function () { mostrar(); window.scrollTo(0, 0); });
    mostrar();
  }

  /* ----- Perfil: foto, dados e sair ----- */
  // recorta um quadrado e encolhe: a foto guardada fica com poucos KB
  function prepararFoto(arquivo) {
    return new Promise(function (certo, errado) {
      var img = new Image(), url = URL.createObjectURL(arquivo);
      img.onload = function () {
        var lado = Math.min(img.naturalWidth, img.naturalHeight), tela = document.createElement("canvas");
        tela.width = tela.height = 256;
        var c = tela.getContext("2d");
        c.fillStyle = "#FFF"; c.fillRect(0, 0, 256, 256);
        // em foto de pé, o rosto costuma estar acima do meio
        c.drawImage(img, (img.naturalWidth - lado) / 2, (img.naturalHeight - lado) / 3, lado, lado, 0, 0, 256, 256);
        URL.revokeObjectURL(url);
        certo(tela.toDataURL("image/jpeg", .82));
      };
      img.onerror = function () { URL.revokeObjectURL(url); errado(); };
      img.src = url;
    });
  }

  // item do menu do perfil: ícone de linha e nome
  function itemPerfil(desenho, texto, classe) {
    var b = no("button", "perfil__item" + (classe ? " " + classe : ""));
    b.type = "button";
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + desenho + '</svg>';
    b.appendChild(no("span", "", texto));
    return b;
  }

  function blocoMinisterios(lista) {
    var nomes = (lista || []).filter(function (m) { return Conta.MINISTERIOS.hasOwnProperty(m); });
    if (!nomes.length) return null;
    var caixa = no("div", "perfil__ministerios");
    caixa.appendChild(no("span", "painel__email", nomes.length > 1 ? "Meus ministérios" : "Meu ministério"));
    nomes.forEach(function (m) {
      var a = no("a", "", Conta.MINISTERIOS[m]);
      a.href = "ministerios/" + m + ".html";
      caixa.appendChild(a);
    });
    return caixa;
  }

  function montarPerfil(sessao) {
    var botao = porId("abre-perfil"), menu = porId("perfil");
    var escolher = no("input"), rosto = no("span", "perfil__rosto"), estado = no("p", "painel__estado");
    var trocar = itemPerfil('<path d="M4 8h3l1.6-2.4h6.8L17 8h3v11H4z"/><circle cx="12" cy="13" r="3.4"/>', "Adicionar foto");
    var tirar = itemPerfil('<path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12"/>', "Remover foto");
    var sair = itemPerfil('<path d="M14 5H6v14h8M11 12h9M17 8.5l3.5 3.5-3.5 3.5"/>', "Sair da conta", "perfil__item--sair");
    escolher.type = "file"; escolher.accept = "image/*"; escolher.hidden = true;
    estado.setAttribute("role", "status");
    rosto.setAttribute("aria-hidden", "true");
    var cargo = { lider: "Líder de ministério", pastor: "Pastor", admin: "Administrador" }[sessao.papel];
    if (sessao.lideraCelula) cargo = !cargo ? "Líder de célula" : cargo + (sessao.papel === "lider" ? " e de célula" : " e líder de célula");
    cargo = cargo || "Membro";

    var quem = no("div", "perfil__quem"), acoes = no("div", "perfil__acoes");
    [rosto, no("b", "", sessao.nome), no("span", "painel__email", sessao.email), no("span", "perfil__cargo", cargo), blocoMinisterios(sessao.ministerios)]
      .forEach(function (n) { if (n) quem.appendChild(n); });
    if (sessao.papel === "admin") {
      var painel = itemPerfil('<path d="M4 7h16M4 17h16"/><circle cx="9" cy="7" r="2.4"/><circle cx="15" cy="17" r="2.4"/>', "Administração");
      painel.addEventListener("click", function () { location.href = "admin.html"; });
      acoes.appendChild(painel);
    }
    [trocar, tirar].forEach(function (n) { acoes.appendChild(n); });
    [quem, acoes, estado, sair, escolher].forEach(function (n) { menu.appendChild(n); });

    function pintar() {
      var foto = Conta.foto(sessao.id), p = String(sessao.nome || "").trim().split(/\s+/);
      var iniciais = (p[0].charAt(0) + (p.length > 1 ? p[p.length - 1].charAt(0) : "")).toUpperCase();
      [botao, rosto].forEach(function (alvo) {
        alvo.textContent = "";
        if (foto) { var img = no("img"); img.src = foto; img.alt = ""; alvo.appendChild(img); }
        else alvo.textContent = iniciais;
      });
      botao.setAttribute("aria-label", "Meu perfil");
      trocar.querySelector("span").textContent = foto ? "Trocar foto" : "Adicionar foto";
      tirar.hidden = !foto;
    }
    var sumindo;
    function aberto() { return botao.getAttribute("aria-expanded") === "true"; }
    function abrir(sim) {
      clearTimeout(sumindo);
      botao.setAttribute("aria-expanded", sim ? "true" : "false");
      menu.classList.toggle("fechando", !sim);
      if (sim) menu.hidden = false;
      // só some depois da animação de saída
      else sumindo = setTimeout(function () { menu.hidden = true; }, 180);
    }
    botao.addEventListener("click", function () { abrir(!aberto()); });
    document.addEventListener("pointerdown", function (e) {
      if (aberto() && !menu.contains(e.target) && !botao.contains(e.target)) abrir(false);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && aberto()) { abrir(false); botao.focus(); }
    });
    trocar.addEventListener("click", function () { escolher.click(); });
    tirar.addEventListener("click", function () { Conta.guardarFoto(sessao.id, null); estado.textContent = ""; pintar(); trocar.focus(); });
    escolher.addEventListener("change", function () {
      var arquivo = escolher.files[0];
      escolher.value = "";   // deixa escolher a mesma foto de novo
      if (!arquivo) return;
      estado.textContent = "";
      prepararFoto(arquivo).then(function (imagem) {
        if (!Conta.guardarFoto(sessao.id, imagem)) estado.textContent = "Seu navegador não deixou guardar a foto.";
        pintar();
      }, function () { estado.textContent = "Não consegui abrir essa imagem. Tente uma foto em JPG ou PNG."; });
    });
    sair.addEventListener("click", function () { Conta.sair(); location.href = "entrar.html"; });
    pintar();
  }

  /* ------------------------------------------------------------------ */
  if (pagina === "entrar") paginaEntrar();
  else if (pagina === "membro") paginaMembro();
})();
