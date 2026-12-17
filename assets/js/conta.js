/* Contas da área do membro: cadastro, login e sessão.

   Com SUPABASE_URL e SUPABASE_CHAVE vazios, roda em DEMONSTRAÇÃO: a conta fica só
   neste aparelho. Preenchidos, as contas vão para o Supabase (servidor de verdade).
   As telas não mudam: elas só conhecem window.Conta. */
(function () {
  "use strict";

  // endereço e chave vêm do banco.js
  var SUPABASE_URL = (window.BANCO && BANCO.url) || "", SUPABASE_CHAVE = (window.BANCO && BANCO.chave) || "";

  var SESSAO = "ibvs-sessao";   // quem está logado (lido também pelo main.js)
  var CONTAS = "ibvs-contas";   // só na demonstração
  var FOTO = "ibvs-foto-";      // foto de perfil: fica no aparelho, uma por conta
  var real = !!(SUPABASE_URL && SUPABASE_CHAVE);

  function ler(chave, padrao) {
    try { return JSON.parse(localStorage.getItem(chave)) || padrao; } catch (e) { return padrao; }
  }
  function gravar(chave, valor) {
    try { localStorage.setItem(chave, JSON.stringify(valor)); return true; } catch (e) { return false; }
  }
  function falha(texto) { return Promise.reject(new Error(texto)); }
  // nunca dizer se um e-mail tem conta: serve para qualquer motivo de recusa

  var NAO_CRIOU = "Não foi possível criar a conta com esses dados. Se você já tem conta, entre ou use \"Esqueci a senha\".";

  function abrirSessao(s) {
    if (!gravar(SESSAO, s)) throw new Error("Seu navegador não deixou guardar o login. Saia do modo anônimo e tente de novo.");
    return s;
  }

  /* ---- Demonstração ---------------------------------------------------- */
  // A senha nunca é guardada como foi escrita. Isto não substitui um servidor.
  function resumo(texto) {
    if (window.crypto && crypto.subtle) {
      return crypto.subtle.digest("SHA-256", new TextEncoder().encode(texto)).then(function (b) {
        return Array.prototype.map.call(new Uint8Array(b), function (x) { return ("0" + x.toString(16)).slice(-2); }).join("");
      });
    }
    // sem https (testando pelo celular na rede local) não existe crypto.subtle
    var h = 5381, i;
    for (i = 0; i < texto.length; i++) h = ((h << 5) + h + texto.charCodeAt(i)) >>> 0;
    return Promise.resolve("s" + h.toString(16));
  }

  var demo = {
    cadastrar: function (d) {
      var contas = ler(CONTAS, []);
      if (contas.some(function (c) { return c.email === d.email; })) return falha(NAO_CRIOU);
      var id = "u" + Date.now().toString(36);
      var sal = Math.random().toString(36).slice(2);
      return resumo(sal + d.senha).then(function (r) {
        contas.push({ id: id, nome: d.nome, email: d.email, nascimento: d.nascimento, tempo: d.tempo, sal: sal, resumo: r });
        gravar(CONTAS, contas);
        return { usuario: abrirSessao({ id: id, nome: d.nome, email: d.email, nascimento: d.nascimento, tempo: d.tempo }) };
      });
    },
    entrar: function (email, senha) {
      var c = ler(CONTAS, []).filter(function (x) { return x.email === email; })[0];
      var errado = "E-mail ou senha não conferem.";
      if (!c) return falha(errado);
      return resumo(c.sal + senha).then(function (r) {
        if (r !== c.resumo) throw new Error(errado);
        return { usuario: abrirSessao({ id: c.id, nome: c.nome, email: c.email, nascimento: c.nascimento, tempo: c.tempo }) };
      });
    },
    // sem servidor não há e-mail: responde igual para qualquer endereço e não troca
    // senha nenhuma (trocar ali na hora deixava qualquer um do aparelho tomar a conta)
    esqueci: function () { return Promise.resolve({ enviado: true }); }
  };

  /* ---- Supabase (API REST, sem biblioteca) ----------------------------- */
  function chamar(caminho, corpo, token, metodo) {
    var cab = { apikey: SUPABASE_CHAVE, "Content-Type": "application/json" };
    if (token) cab.Authorization = "Bearer " + token;
    return fetch(SUPABASE_URL + "/auth/v1/" + caminho, { method: metodo || "POST", headers: cab, body: metodo === "GET" ? undefined : JSON.stringify(corpo || {}) })
      .catch(function () { throw new Error("Sem conexão. Confira a internet e tente de novo."); })
      .then(function (r) {
        return r.text().then(function (t) {
          var j = {};
          try { j = JSON.parse(t) || {}; } catch (e) {}
          if (!r.ok) { var erro = new Error(traduzir(j, r.status)); erro.status = r.status; throw erro; }
          return j;
        });
      });
  }
  function traduzir(j, status) {
    var c = j.error_code || j.code || "";
    if (c === "invalid_credentials" || j.error === "invalid_grant") return "E-mail ou senha não conferem.";
    if (c === "user_banned") return "Essa conta está bloqueada. Fale com a igreja.";
    if (c === "email_not_confirmed") return "Confirme seu e-mail pelo link que enviamos e tente de novo.";
    if (c === "user_already_exists" || c === "email_exists") return NAO_CRIOU;
    if (c === "weak_password") return "Essa senha é fácil demais. Misture letras e números.";
    if (c === "same_password") return "Use uma senha diferente da anterior.";
    if (status === 429) return "Muitas tentativas seguidas. Espere um minuto.";
    return "Não deu certo agora. Tente de novo daqui a pouco.";
  }
  function sessaoDe(j) {
    var u = j.user, m = u.user_metadata || {};
    return { id: u.id, nome: m.nome || u.email, email: u.email, nascimento: m.nascimento || null, tempo: m.tempo || "", token: j.access_token, renova: j.refresh_token };
  }
  // o papel e os ministérios vêm do banco (tabela perfis), nunca do cadastro. O que fica
  // no aparelho só muda o que a tela mostra: quem permite ou nega é sempre o servidor.
  function banco(caminho, token, corpo) {
    var cab = { apikey: SUPABASE_CHAVE, Authorization: "Bearer " + token, "Content-Type": "application/json" };
    return fetch(SUPABASE_URL + "/rest/v1/" + caminho, { method: corpo ? "POST" : "GET", headers: cab, body: corpo })
      .then(function (r) { return r.ok ? r.json() : null; })
      .catch(function () { return null; });
  }
  function abrirComPapel(u) {
    return Promise.all([
      banco("rpc/meu_papel", u.token, "{}"),
      // falha sem estrago enquanto a coluna não existe (docs/supabase-admin.sql)
      banco("perfis?select=ministerios&id=eq." + encodeURIComponent(u.id), u.token),
      banco("rpc/lidero_celula", u.token, "{}")   // docs/supabase-lideres.sql
    ]).then(function (r) {
      u.papel = r[0] || "membro";
      u.ministerios = (r[1] && r[1][0] && r[1][0].ministerios) || [];
      u.lideraCelula = r[2] === true;
      return { usuario: abrirSessao(u) };
    });
  }
  // o cargo pode mudar com a conta já aberta (o administrador promove alguém): confere de
  // novo no banco e responde true quando mudou. Sem conexão, fica como estava.
  function atualizarPapel() {
    var s = ler(SESSAO, null);
    if (!real || !s) return Promise.resolve(false);
    return Promise.all([rpc("meu_papel"), pedir("GET", "perfis?select=ministerios&id=eq." + encodeURIComponent(s.id)), rpc("lidero_celula")])
      .then(function (r) {
        var papel = r[0] || "membro", ministerios = (r[1] && r[1][0] && r[1][0].ministerios) || [];
        var celula = r[2] === true, atual = ler(SESSAO, null);   // o pedir() pode ter renovado a chave
        if (!atual || (atual.papel === papel && !!atual.lideraCelula === celula && String(atual.ministerios || []) === String(ministerios))) return false;
        atual.papel = papel; atual.ministerios = ministerios; atual.lideraCelula = celula;
        return gravar(SESSAO, atual);
      }, function () { return false; });
  }
  // a chave de acesso dura 1h: se venceu, troca pela de renovação e tenta mais uma vez
  var VENCEU = "Sua sessão venceu. Saia e entre de novo.";
  // vários pedidos vencem juntos: só um troca a chave e os outros esperam por ele (a de
  // renovação é de uso único; gastá-la várias vezes pode fazer o Supabase derrubar a sessão)
  var renovando = null;
  function renovar(vencida) {
    var s = ler(SESSAO, null);
    if (!s || !s.renova) return falha(VENCEU);
    if (s.token !== vencida) return Promise.resolve();   // outro pedido já trocou
    if (!renovando) renovando = chamar("token?grant_type=refresh_token", { refresh_token: s.renova }).then(function (j) {
      renovando = null;
      var atual = ler(SESSAO, null);   // pode ter saído da conta enquanto esperava
      if (!atual) throw new Error(VENCEU);
      atual.token = j.access_token; atual.renova = j.refresh_token; gravar(SESSAO, atual);
    }, function () { renovando = null; throw new Error(VENCEU); });
    return renovando;
  }
  function pedir(metodo, caminho, dados, repetindo) {
    var s = ler(SESSAO, null);
    if (!real || !s || !s.token) return falha(VENCEU);
    return fetch(SUPABASE_URL + "/rest/v1/" + caminho, {
      method: metodo, body: dados ? JSON.stringify(dados) : undefined,
      // "representation": o banco devolve o que gravou; lista vazia quer dizer que recusou
      headers: { apikey: SUPABASE_CHAVE, Authorization: "Bearer " + s.token, "Content-Type": "application/json", Prefer: "return=representation" }
    })
      .catch(function () { throw new Error("Sem conexão. Confira a internet e tente de novo."); })
      .then(function (r) {
        if (r.status === 401 && !repetindo && s.renova) {
          return renovar(s.token).then(function () { return pedir(metodo, caminho, dados, true); });
        }
        return r.text().then(function (t) {
          var j = null;
          try { j = JSON.parse(t); } catch (e) {}
          if (r.ok) return j;
          if (r.status === 401) return falha(VENCEU);
          if (r.status === 404) return falha("O banco ainda não está pronto: falta rodar o SQL desta parte (pasta docs) no Supabase.");
          // P0001 é recusa escrita por nós no SQL, já em português
          return falha(j && j.code === "P0001" ? j.message : "Não deu certo agora. Tente de novo daqui a pouco.");
        });
      });
  }
  function rpc(nome, dados) { return pedir("POST", "rpc/" + nome, dados || {}); }
  // cartazes dos avisos (armazenamento do Supabase; só o administrador consegue gravar)
  var CARTAZES = SUPABASE_URL + "/storage/v1/object/";
  function cartaz(metodo, nome, corpo) {
    var s = ler(SESSAO, null) || {}, cab = { apikey: SUPABASE_CHAVE, Authorization: "Bearer " + s.token };
    if (corpo) cab["Content-Type"] = "image/jpeg";
    return fetch(CARTAZES + "cartazes/" + nome, { method: metodo, headers: cab, body: corpo });
  }
  function enviarFoto(imagem) {
    var nome = Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8) + ".jpg";
    // uma leitura antes: se a chave venceu, o pedir() já a renova
    return pedir("GET", "avisos?select=id&limit=1")
      .then(function () { return cartaz("POST", nome, imagem); })
      .then(function (r) {
        if (!r.ok) throw new Error("Não consegui enviar a imagem. Tente de novo.");
        return CARTAZES + "public/cartazes/" + nome;
      });
  }
  function apagarFoto(endereco) {
    var base = CARTAZES + "public/cartazes/";
    if (!endereco || endereco.indexOf(base) !== 0) return Promise.resolve();
    // se falhar, sobra um arquivo sem uso; não atrapalha quem está publicando
    return cartaz("DELETE", endereco.slice(base.length)).catch(function () {});
  }
  // chave de renovação que veio no link de senha nova: sem ela a sessão morreria em 1h
  var renovaDoLink = null;
  // para onde o link do e-mail volta
  function volta() { return "?redirect_to=" + encodeURIComponent(location.origin + location.pathname); }

  var servidor = {
    cadastrar: function (d) {
      return chamar("signup" + volta(), { email: d.email, password: d.senha, data: { nome: d.nome, nascimento: d.nascimento, tempo: d.tempo } })
        .then(function (j) {
          // com a confirmação de e-mail ligada, o Supabase ainda não abre sessão
          return j.access_token ? abrirComPapel(sessaoDe(j)) : { confirmar: true };
        });
    },
    entrar: function (email, senha) {
      return chamar("token?grant_type=password", { email: email, password: senha })
        .then(function (j) { return abrirComPapel(sessaoDe(j)); });
    },
    // o link do e-mail volta para esta mesma página (cadastrar o endereço em
    // Authentication > URL Configuration > Redirect URLs, no Supabase)
    esqueci: function (email) {
      return chamar("recover" + volta(), { email: email })
        .catch(function (e) {
          // recusa do servidor (até o limite de envios) pode entregar que a conta existe
          if (!e.status) throw e;
        })
        .then(function () { return { enviado: true }; });
    },
    // quem confirmou o e-mail já chega com a chave: entra sem digitar a senha de novo
    porLink: function (token, renova) {
      return chamar("user", null, token, "GET")
        .then(function (j) { return abrirComPapel(sessaoDe({ user: j, access_token: token, refresh_token: renova })); });
    },
    novaSenha: function (senha, token) {
      return chamar("user", { password: senha }, token, "PUT")
        .then(function (j) { return abrirComPapel(sessaoDe({ user: j, access_token: token, refresh_token: renovaDoLink })); });
    }
  };

  var modo = real ? servidor : demo;

  window.Conta = {
    cadastrar: function (d) { return modo.cadastrar(d); },
    entrar: function (email, senha) { return modo.entrar(email, senha); },
    esqueci: function (email) { return modo.esqueci(email); },
    novaSenha: function (senha, chave) { return servidor.novaSenha(senha, chave); },   // só chega aqui pelo link do e-mail
    entrarPorLink: function (chave, renova) { return servidor.porLink(chave, renova); },
    rpc: rpc,
    pedir: pedir,
    enviarFoto: enviarFoto,
    apagarFoto: apagarFoto,
    atualizarPapel: atualizarPapel,
    // a chave é a mesma do banco e do nome da página do ministério
    MINISTERIOS: { imersao: "Imersão", arca: "Arca", lumi: "Lumi", mulheres: "Valiosas", louvor: "Louvor", "acao-social": "Ação social" },
    // quem chega por um link do e-mail (confirmar a conta ou trocar a senha)
    linkDeSenha: function () {
      var p = new URLSearchParams(location.hash.slice(1));
      if (p.get("error_code")) return { erro: "Esse link venceu ou já foi usado. Peça outro em \"Esqueci a senha\"." };
      if (real && p.get("type") === "signup" && p.get("access_token")) return { confirmado: p.get("access_token"), renova: p.get("refresh_token") };
      if (!real || p.get("type") !== "recovery" || !p.get("access_token")) return null;
      renovaDoLink = p.get("refresh_token");
      return { chave: p.get("access_token") };
    },
    // login antigo da demonstração (sem token) não vale depois de ligar o servidor
    usuario: function () { var s = ler(SESSAO, null); return real && s && !s.token ? null : s; },
    foto: function (id) { return ler(FOTO + id, null); },
    // sem imagem, apaga; devolve false quando o navegador não deixa guardar
    guardarFoto: function (id, imagem) {
      if (imagem) return gravar(FOTO + id, imagem);
      try { localStorage.removeItem(FOTO + id); return true; } catch (e) { return false; }
    },
    sair: function () {
      var s = ler(SESSAO, null);
      if (real && s && s.token) chamar("logout", {}, s.token).catch(function () {});
      try { localStorage.removeItem(SESSAO); } catch (e) {}
    }
  };
})();
