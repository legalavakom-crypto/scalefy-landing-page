# Scalefy.io — Landing page

Landing page estática (HTML + CSS + JS puro, sem build).

## Estrutura

```
index.html        # hero (headline + janela com réplica da dashboard, dados demonstrativos) → tecnologias (fluxograma: checkout → multiadquirência → recuperação → aprovado) → infraestrutura (claro: base + 3 pilares vivos) → produto: checkout + atendimento (claro) → checkout mobile (texto + celular) → players → CTA
css/styles.css    # design tokens, navbar flutuante, seções claras/escuras, renders em CSS, responsivo, motion
js/orbits.js      # arcos orbitais de micro pontos (Canvas 2D) no rodapé dos blocos escuros
js/main.js        # header, menu mobile, reveal, carousel editorial (1/5), motor de scroll → variáveis CSS (--p no hero, --s na seção orbital, --vp nas seções escuras)
js/cosmos.js      # canvas fixo: partículas com parallax por profundidade + estrelas cadentes, visível só sobre seções data-cosmos="dark"
assets/           # logo-mark.svg (símbolo), favicon.svg, players/
legal/            # 14 páginas de políticas, termos, contato, denúncia e institucional (minutas em revisão)
css/legal.css     # estilo das páginas legais
```

## Rodar localmente

```bash
python3 -m http.server 8080
# http://localhost:8080
```

## Pontos para preencher depois

- **Depoimento** (`#depoimentos`): substituir “Nome do cliente”, “Empresa” e o texto de cada `.quote__slide`; trocar `.quote__photo-ph` por `<img loading="lazy">`.
- **Dashboard no hero** (`.frame .dash`): réplica em HTML/CSS da dashboard escura; valores são placeholders (comentado no HTML). Trocar textos/números diretamente no markup.
- **Páginas legais** (`legal/`): geradas por script; campos marcados como `pendente` (razão social, CNPJ, endereço, e-mails, DPO, foro, tarifas, prazos) precisam ser preenchidos e o texto validado juridicamente antes de publicar. Formulários de contato/denúncia ainda não enviam para lugar nenhum.
- **Links de ação**: `[data-action="login" | "signup" | "contact"]` apontam para `#` / `#cta`. Trocar pelos URLs reais.

## Performance / acessibilidade

- Sem dependências externas além das fontes (Google Fonts com `preconnect` + `display=swap`).
- Cena do hero em CSS (gradientes, blur, SVG); o parallax por scroll usa apenas `transform`/`opacity` calculados a partir de variáveis CSS atualizadas em `requestAnimationFrame`. Canvas isolado para partículas/estrelas cadentes (recortado às áreas escuras, pausa quando oculto) e para os arcos orbitais. Amplitude reduzida no mobile (`--amp`).
- `prefers-reduced-motion` respeitado (frame estático, sem animações de entrada).
- Sem imagens raster: todo o visual é CSS/SVG/Canvas (zero layout shift por mídia).
