/* OFFRED · protótipo v4. Sacola guardada no navegador; nada é enviado a servidor nenhum. */
(() => {
  const PRODUTOS = window.OFFRED_PRODUTOS || {};
  const CHAVE = "offred-sacola-v4";
  const FRETE_GRATIS = 299;
  const real = (v) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const parado = location.search.includes("parado");   // ?parado: sem animação, para captura de tela
  const semMovimento = parado || matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- as chaves da casa: o que está desligado não liga, o que está ligado não desliga ---------- */
  const FALAS = [
    "Não liga.",
    "Aqui o vermelho não se cria.",
    "Pode tentar de novo. Não liga.",
    "Essa chave só tem uma posição.",
  ];
  const FALAS_ON = [
    "Não desliga.",
    "Isso aqui fica ligado.",
    "Pode tentar de novo. Não desliga.",
    "Essa a gente não desliga.",
  ];
  let fala = 0;
  $$(".chave").forEach((chave) => {
    chave.addEventListener("click", () => {
      chave.classList.remove("tenta");
      void chave.offsetWidth;
      chave.classList.add("tenta");
      const alvo = document.getElementById(chave.dataset.fala);
      if (!alvo) return;
      if (!alvo.dataset.padrao) alvo.dataset.padrao = alvo.textContent;
      const falas = chave.getAttribute("aria-checked") === "true" ? FALAS_ON : FALAS;
      alvo.textContent = falas[fala++ % falas.length];
      alvo.classList.add("fala");
      clearTimeout(alvo._volta);
      if (alvo.dataset.padrao.trim()) {
        alvo._volta = setTimeout(() => { alvo.textContent = alvo.dataset.padrao; alvo.classList.remove("fala"); }, 2800);
      }
    });
  });

  /* ---------- a fita de censura: tapa a palavra e é arrancada quando a página abre ---------- */
  const abre = $(".abre");
  if (abre && $(".fita", abre) && !semMovimento) {
    abre.classList.add("arma");
    setTimeout(() => { abre.classList.add("solta"); abre.classList.remove("arma"); }, 1100);
  }

  /* ---------- sacola ---------- */
  const ler = () => { try { return JSON.parse(localStorage.getItem(CHAVE)) || []; } catch { return []; } };
  const gravar = (itens) => { try { localStorage.setItem(CHAVE, JSON.stringify(itens)); } catch { /* navegação privada */ } };
  let itens = ler().filter((i) => PRODUTOS[i.slug]);

  const gaveta = $("#sacola");
  const lista = $("#sacola-itens");
  const pe = $("#sacola-pe");
  const nota = $("#sacola-nota");
  const ICONE = {
    menos: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 8h12" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
    mais: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 8h12M8 2v12" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
  };

  function desenhar() {
    const total = itens.reduce((s, i) => s + i.qtd, 0);
    $$(".conta").forEach((c) => { c.textContent = total; });
    $$(".topo-sacola").forEach((b) => b.setAttribute("aria-label", `Abrir sacola, ${total} ${total === 1 ? "peça" : "peças"}`));
    if (!lista) return;
    if (!itens.length) {
      lista.innerHTML = `<div class="gaveta-vazia"><p class="titulo-3">Sua sacola está vazia.</p>
        <p class="apoio">Escolha uma peça da Coleção 01 e ela aparece aqui.</p>
        <a class="botao" href="colecao.html">Ver coleção</a></div>`;
      pe.hidden = true;
      return;
    }
    pe.hidden = false;
    lista.innerHTML = itens.map((i, n) => {
      const p = PRODUTOS[i.slug];
      return `<div class="item">
        <img src="img/${p.img}.webp" alt="" width="84" height="105" loading="lazy">
        <div class="item-dados">
          <a class="item-nome" href="${p.url}">${p.nome}</a>
          <span class="nota">${i.tam === "Único" ? "Modelo único" : "Tamanho " + i.tam}</span>
          <div class="item-linha">
            <span class="quantia">
              <button type="button" data-acao="menos" data-n="${n}" aria-label="Tirar uma unidade de ${p.nome}">${ICONE.menos}</button>
              <output aria-label="Quantidade">${i.qtd}</output>
              <button type="button" data-acao="mais" data-n="${n}" aria-label="Pôr mais uma unidade de ${p.nome}">${ICONE.mais}</button>
            </span>
            <strong>${real(p.preco * i.qtd)}</strong>
          </div>
          <button type="button" class="tirar" data-acao="tirar" data-n="${n}">Tirar da sacola</button>
        </div></div>`;
    }).join("");
    const soma = itens.reduce((s, i) => s + PRODUTOS[i.slug].preco * i.qtd, 0);
    const falta = Math.max(0, FRETE_GRATIS - soma);
    $("#sacola-frete-texto").textContent = falta
      ? `Faltam ${real(falta)} para o frete sair de graça.`
      : "Frete por nossa conta neste pedido.";
    $("#sacola-frete-cinta").style.width = `${Math.min(100, (soma / FRETE_GRATIS) * 100)}%`;
    $("#sacola-subtotal").textContent = real(soma);
  }

  function por(slug, tam) {
    const achado = itens.find((i) => i.slug === slug && i.tam === tam);
    if (achado) achado.qtd += 1; else itens.push({ slug, tam, qtd: 1 });
    gravar(itens); desenhar(); abrir();
  }
  function abrir() {
    if (!gaveta || gaveta.open) return;
    nota.textContent = nota.dataset.padrao; nota.classList.remove("fala");
    gaveta.showModal();
  }

  $$(".topo-sacola").forEach((b) => b.addEventListener("click", abrir));
  if (gaveta) {
    nota.dataset.padrao = nota.textContent;
    gaveta.addEventListener("click", (e) => {
      if (e.target === gaveta) return gaveta.close();           // clique no fundo
      const b = e.target.closest("[data-acao]");
      if (!b) return;
      const acao = b.dataset.acao, n = +b.dataset.n;
      if (acao === "fechar") return gaveta.close();
      if (acao === "pedido") { nota.textContent = "Isto é um protótipo: o pagamento entra na próxima fase. Nada foi cobrado."; nota.classList.add("fala"); return; }
      if (acao === "mais") itens[n].qtd += 1;
      if (acao === "menos") itens[n].qtd -= 1;
      if (acao === "tirar" || itens[n].qtd < 1) itens.splice(n, 1);
      gravar(itens); desenhar();
    });
  }

  /* ---------- formulários de compra ---------- */
  $$("form[data-compra]").forEach((form) => {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const tam = new FormData(form).get("tamanho");
      const aviso = $(".falta-tamanho", form);
      if (!tam) {
        if (aviso) aviso.textContent = "Escolha um tamanho antes de adicionar à sacola.";
        $("input[name=tamanho]", form)?.focus();
        return;
      }
      if (aviso) aviso.textContent = "";
      por(form.dataset.compra, tam);
    });
    form.addEventListener("change", () => { const a = $(".falta-tamanho", form); if (a) a.textContent = ""; });
  });

  /* ---------- galeria do produto ---------- */
  const principal = $("#galeria-principal");
  $$(".miniatura").forEach((m) => m.addEventListener("click", () => {
    const img = $("img", m);
    principal.src = img.dataset.grande; principal.alt = img.dataset.alt;
    const selo = $(".galeria-principal .selo-ia"); if (selo && img.dataset.selo) selo.textContent = img.dataset.selo;
    $$(".miniatura").forEach((x) => x.setAttribute("aria-pressed", x === m));
  }));

  /* a barra fixa de compra some enquanto o botão principal está na tela */
  const barra = $(".barra-compra"), botaoCompra = $("#compra button[type=submit]");
  if (barra && botaoCompra && "IntersectionObserver" in window) {
    new IntersectionObserver(([e]) => { barra.hidden = e.isIntersecting; }).observe(botaoCompra);
  }

  /* ---------- filtros da coleção, por tipo ou por linha (também pelo endereço: colecao.html#zoeira) ---------- */
  const filtros = $$(".filtro");
  function filtrar(cat) {
    const botao = filtros.find((f) => f.dataset.cat === cat) || filtros[0];
    if (!botao) return;
    cat = botao.dataset.cat;
    filtros.forEach((x) => x.setAttribute("aria-pressed", x === botao));
    let n = 0;
    $$(".peca[data-cat]").forEach((l) => { l.hidden = cat !== "tudo" && !l.dataset.cat.split(" ").includes(cat); if (!l.hidden && !l.classList.contains("peca-divisor")) n++; });
    const conta = $("#filtro-conta");
    if (conta) conta.textContent = `${n} ${n === 1 ? "peça" : "peças"}`;
  }
  if (filtros.length) {
    filtros.forEach((f) => f.addEventListener("click", () => {
      filtrar(f.dataset.cat);
      history.replaceState(null, "", f.dataset.cat === "tudo" ? location.pathname + location.search : "#" + f.dataset.cat);
    }));
    const doEndereco = () => filtrar(location.hash.slice(1) || "tudo");
    addEventListener("hashchange", doEndereco);
    doEndereco();
  }

  /* ---------- aviso de abertura (demonstração) ---------- */
  const aviso = $("#aviso-form");
  aviso?.addEventListener("submit", (e) => {
    e.preventDefault();
    $("#aviso-retorno").textContent = "Protótipo: nenhum e-mail foi enviado nem guardado.";
    aviso.reset();
  });

  if (parado) $$("img[loading=lazy]").forEach((i) => { i.loading = "eager"; });

  desenhar();
})();
