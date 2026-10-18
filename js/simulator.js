/* Scalefy — simulador de taxas (comparação por plataforma)
   RATES: taxas usadas na simulação. As taxas da Scalefy abaixo são PROVISÓRIAS
   (espelham a referência de mercado) e devem ser substituídas pela tabela oficial. */
(function () {
  "use strict";
  // reserve: percentual retido como reserva de segurança (aplicado a Pix e cartão). Scalefy = 0.
  const RATES = {
    scalefy:    { reserve: 0, cred: { pct: 6.99, fix: 2.49 }, pix: { pct: 5.99, fix: 1.99 } },
    monetizze:  { name: "Monetizze",  reserve: 6, cred: { pct: 7.90, fix: 1.50 }, pix: { pct: 7.90, fix: 1.50 } },
    kiwify:     { name: "Kiwify",     reserve: 6, cred: { pct: 8.99, fix: 2.49 }, pix: { pct: 8.99, fix: 2.49 } },
    braip:      { name: "Braip",      reserve: 6, cred: { pct: 9.90, fix: 1.00 }, pix: { pct: 9.90, fix: 1.00 } },
    perfectpay: { name: "PerfectPay", reserve: 6, cred: { pct: 9.90, fix: 1.00 }, pix: { pct: 9.90, fix: 1.00 } },
    hotmart:    { name: "Hotmart",    reserve: 6, cred: { pct: 9.90, fix: 1.00 }, pix: { pct: 9.90, fix: 1.00 } },
    ticto:      { name: "Ticto",      reserve: 6, cred: { pct: 6.99, fix: 2.49 }, pix: { pct: 6.99, fix: 2.49 } },
    kirvano:    { name: "Kirvano",    reserve: 6, cred: { pct: 7.49, fix: 2.00 }, pix: { pct: 7.49, fix: 2.00 } },
  };
  const TICKET = 297; // ticket médio de referência (R$) usado para estimar o número de vendas
  const TERMS = [
    "PIX: Instantâneo (D+0)",
    "Cartão de crédito: Receba em 15 dias (D+15)",
    "Boleto: Receba em 3 dias (D+3)",
    "Opção de Antecipação de cartões em 2 dias (D+2)",
  ];

  const $ = (id) => document.getElementById(id);
  const range = $("simRange"); if (!range) return;
  const brl = (v) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  const pct = (r) => `${r.pct.toFixed(2).replace(".", ",")}% + ${brl(r.fix)} <span>por venda</span>`;
  const net = (gross, r, reserve) => gross - gross * r.pct / 100 - r.fix * Math.round(gross / TICKET) - gross * (reserve || 0) / 100;
  const res = (p) => p.reserve ? `Reserva de ${p.reserve}% <span>retida</span>` : `Reserva de 0% <span>· sem retenção</span>`;

  let plat = "perfectpay";
  function render() {
    const gross = +range.value;
    const o = RATES[plat], u = RATES.scalefy;
    const oc = net(gross, o.cred, o.reserve), op = net(gross, o.pix, o.reserve), uc = net(gross, u.cred, u.reserve), up = net(gross, u.pix, u.reserve);
    $("simAmount").textContent = brl(gross);
    $("simOtherName1").textContent = o.name; $("simOtherName2").textContent = o.name;
    $("simOtherCred").textContent = brl(oc); $("simOtherPix").textContent = brl(op);
    $("simUsCred").textContent = brl(uc); $("simUsPix").textContent = brl(up);
    $("simOtherCredRate").innerHTML = pct(o.cred); $("simOtherPixRate").innerHTML = pct(o.pix);
    $("simUsCredRate").innerHTML = pct(u.cred); $("simUsPixRate").innerHTML = pct(u.pix);
    $("simOtherCredRes").innerHTML = res(o); $("simOtherPixRes").innerHTML = res(o);
    $("simUsCredRes").innerHTML = res(u); $("simUsPixRes").innerHTML = res(u);
    const max = Math.max(oc, op, uc, up);
    $("simBarOC").style.width = (oc / max * 100) + "%"; $("simBarOP").style.width = (op / max * 100) + "%";
    $("simBarUC").style.width = (uc / max * 100) + "%"; $("simBarUP").style.width = (up / max * 100) + "%";
    const sc = Math.max(0, uc - oc), sp = Math.max(0, up - op);
    $("simSaveCred").textContent = brl(sc); $("simSaveCred").classList.toggle("is-zero", sc === 0);
    $("simSavePix").textContent = brl(sp); $("simSavePix").classList.toggle("is-zero", sp === 0);
    range.style.setProperty("--p", ((gross - range.min) / (range.max - range.min) * 100) + "%");
  }
  $("simTerms").innerHTML = TERMS.map((t) => `<li>${t}</li>`).join("");
  range.addEventListener("input", render);
  $("simPlats").addEventListener("click", (e) => {
    const b = e.target.closest("[data-plat]"); if (!b) return;
    plat = b.dataset.plat;
    document.querySelectorAll("#simPlats .sim__plat").forEach((x) => { const on = x === b; x.classList.toggle("is-on", on); x.setAttribute("aria-pressed", String(on)); });
    render();
  });
  render();
})();
