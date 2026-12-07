/* Só para captura de tela: com ?parado na URL, as fotos carregam todas de uma vez. */
if (location.search.includes("parado")) {
  new MutationObserver((lista) => {
    for (const r of lista) for (const n of r.addedNodes) if (n.tagName === "IMG") { n.loading = "eager"; n.decoding = "sync"; }
  }).observe(document.documentElement, { childList: true, subtree: true });
}
