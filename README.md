# Scalefy.io — Landing page

Landing page estática (HTML + CSS + JS puro, sem build).

## Estrutura

```
index.html        # estrutura espelhada na ref. zuptos.com.br, com marca/conteúdo Scalefy:
                  #   hero (copy + símbolo 3D em vidro + push ao vivo) → picker (carrossel 3D de telas por scroll, pinado; o último card vira "portal")
                  #   → showcase (nuvem de notificações em 3D → manifesto datilografado → 3 passos) → integrações (duas esteiras)
                  #   → taxas (intro ↔ tabela animada + celular com um dia simulado) + calculadora (economia em 12 meses) + faixa VIP (#cta)
                  #   → players (depoimentos, claro) → suporte (trio + destaque) → ribbon ondulado → FAQ → rodapé roxo com rastro pixelado
css/styles.css    # design tokens, botões, réplica da dashboard, players, intro; várias regras de seções antigas seguem aqui sem uso
css/effects.css   # todo o layout/efeitos novos (header em pílula, hero, picker, showcase, taxas, calculadora, FAQ, rodapé…) — carregado depois de styles.css
js/effects.js     # lógica da página: Lenis (scroll suave, só roda do mouse), aurora + véu, push, picker/portal, showcase, marquee, calculadora, celular, ribbon, FAQ, rastro
js/symbol3d.js    # símbolo Scalefy extrudado em vidro (three.js via CDN, módulo ES); se falhar, cai no símbolo plano
js/main.js        # header, menu mobile, reveal, tilt dos players, --p do hero (motor legado; partes sem alvo ficam inativas)
js/cosmos.js      # canvas fixo: partículas com parallax por profundidade + estrelas cadentes, visível só sobre seções data-cosmos="dark"
js/orbits.js, js/simulator.js  # não são mais carregados pelo index.html (versão anterior da página)
assets/           # logo-mark.svg (símbolo), favicon.svg, players/, screens/ (capturas reais do app em WebP usadas no picker)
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
- **Telas do picker** (`assets/screens/`): capturas do app (1600px, WebP). Dashboard e checkout passam do tema escuro para o claro durante a rolagem; o dashboard claro é gerado por filtro CSS (`.shot-light--invert`) até existir uma captura clara real.
- **Páginas legais** (`legal/`): geradas por script; campos marcados como `pendente` (razão social, CNPJ, endereço, e-mails, DPO, foro, tarifas, prazos) precisam ser preenchidos e o texto validado juridicamente antes de publicar. Formulários de contato/denúncia ainda não enviam para lugar nenhum.
- **Links de ação**: `[data-action="login" | "signup" | "contact"]` apontam para `#` / `#cta`. Trocar pelos URLs reais.

## Performance / acessibilidade

- Dependências externas (CDN jsDelivr): Lenis (scroll suave; sem ele o scroll nativo segue funcionando) e three.js (símbolo 3D do hero; sem ele entra o símbolo plano). Fontes via Google Fonts (`preconnect` + `display=swap`).
- Cena do hero em CSS (gradientes, blur, SVG); o parallax por scroll usa apenas `transform`/`opacity` calculados a partir de variáveis CSS atualizadas em `requestAnimationFrame`. Canvas isolado para partículas/estrelas cadentes (recortado às áreas escuras, pausa quando oculto) e para os arcos orbitais. Amplitude reduzida no mobile (`--amp`).
- `prefers-reduced-motion` respeitado (frame estático, sem animações de entrada).
- Imagens raster só no picker (`assets/screens/*.webp`, com `width`/`height` para evitar layout shift); o resto é CSS/SVG/Canvas.
