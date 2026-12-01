# Planejamento Facial — harmonização e odontologia

Sistema para a Dra. Consuelo usar nas avaliações e planejamentos de harmonização facial e odontologia
estética. Inspirado no fluxo do Aura 3D (ficha da paciente com abas de expressões, medidas, pele,
vetores e simulação antes/depois), mas funcionando com **foto comum** tirada no iPad, celular ou câmera,
sem equipamento.

Roda no navegador (iPad, computador ou celular), funciona offline depois do primeiro acesso e
**não envia nenhuma foto nem dado de paciente para servidor**: tudo fica no aparelho (IndexedDB),
com backup em arquivo criptografado.

## O que tem

| Aba | O que faz |
|---|---|
| **Fotos** | Protocolo fotográfico com 12 poses (frontal, perfis, ¾, expressões, sorriso, intraoral). Câmera ao vivo com guia de enquadramento ou arquivo. A malha facial de 478 pontos (MediaPipe) é detectada no próprio aparelho e o sistema avisa se o rosto saiu girado. |
| **Expressões** | Neutra × expressão lado a lado (testa, glabela, pés de galinha, bico, sorriso) para planejar toxina. |
| **Medidas** | Frontal: terços, terço inferior 1:2, lábios 1:1,6, quintos, base nasal × intercantal, boca × limbos, inclinação cantal, sobrancelhas, índice de simetria, desvio de nariz e mento, comissuras, bigoníaca × bizigomática. Perfil: ângulos nasofrontal, nasolabial, razão de Goode, linha E de Ricketts, mentocervical e pogônio × vertical do násio. Pontos arrastáveis, escala em mm pela íris (≈ 11,7 mm) ou por régua, e comparação com a avaliação anterior. |
| **Pele** | Mapas de manchas, vermelhidão, textura, poros e linhas (como o mapa laranja do Aura) e índices de 0 a 10 com seta de evolução em relação à avaliação anterior. |
| **Sorriso** | Linha média dental × facial, inclinação, plano incisal × bipupilar, exposição gengival, proporção L/A dos centrais, proporção áurea/RED, simetria 11×21, corredor bucal e arco do sorriso. Escala pela íris ou pela largura real do 11. |
| **Planejamento** | Marcação sobre a foto: pontos (toxina, AH…), vetores de sustentação e áreas. A região é nomeada pela malha (testa, glabela, malar D, sulco nasogeniano E…) e o lado oposto é marcado em espelho. Etapas (sessões), notas por ponto, procedimentos odontológicos por dente, total por produto com embalagens arredondadas, valor por etapa, desconto e total. |
| **Simulação** | Pincéis Empurrar, Aumentar, Diminuir e Restaurar (mento, mandíbula, lábios, nariz…), clareamento dental automático, desfazer/refazer, várias simulações por foto, antes/depois lado a lado ou com deslizador, exportação em JPG com aviso de simulação ilustrativa. |
| **Comparar** | Duas fotos de qualquer data (ou uma simulação) alinhadas automaticamente pelas pupilas: deslizar, lado a lado ou sobrepor. Exporta JPG. |
| **Relatório** | Documento para a paciente: fotos, medidas com referência, pele, sorriso, mapa do plano com tabela, valores, simulação, observações e assinaturas. Imprime ou salva em PDF (A4). |

**Configurações:** nome, registro (CRO/CRM), clínica, logo e cor de destaque; catálogo de produtos
(unidade, embalagem e valor) e de procedimentos odontológicos; backup e restauração.

## Rodar e publicar

```bash
cd sistemas/planejamento-facial
npm install
npm run dev        # http://localhost:5173 (no iPad da mesma rede: http://IP-do-computador:5173)
npm test           # 19 testes das contas (medidas, perfil, sorriso, plano, simulação, pele)
npm run build      # gera dist/ para publicar
```

`npm run dev`/`build` copiam o runtime WASM do MediaPipe para `public/mediapipe/` e baixam uma vez o
modelo `face_landmarker.task` (3,7 MB) para `public/models/`. Depois disso nada é buscado na internet.

**Publicar:** suba a pasta `dist/` em Vercel, Netlify ou Cloudflare Pages (precisa de **HTTPS** para a
câmera funcionar). `vercel.json` e `public/_headers` já trazem os cabeçalhos de segurança. No iPad, abra
o endereço no Safari e use *Compartilhar → Adicionar à Tela de Início*: vira um app de tela cheia.

## Privacidade e LGPD

- Fotos e fichas ficam **só no navegador do aparelho** (IndexedDB). Não há servidor nem conta.
- CSP estrita (só arquivos do próprio site; sem estilos ou scripts inline), sem rastreadores, `noindex`.
- Ficha da paciente registra a data do consentimento de dados e da autorização de imagem.
- **Backup:** Configurações → Fazer backup gera um arquivo `.pfbk` criptografado (AES-256-GCM, chave
  derivada da senha com PBKDF2-SHA256, 310 mil iterações). Sem a senha ninguém abre. Restaurar soma os
  dados ao aparelho. Guarde arquivo e senha em lugares diferentes.
- Se o navegador for limpo ou o aparelho trocado, os dados somem: **faça backup com frequência**.

## Limites (para usar com critério clínico)

- É foto 2D, não escaneamento 3D: não mede volume real nem profundidade como o Aura.
- A escala em mm pela íris é uma **estimativa**; para mm confiáveis use a régua no perfil ou a largura
  real do incisivo no sorriso.
- A malha não alcança a linha do cabelo: arraste o tríquio na aba Medidas. No perfil puro a malha
  geralmente não detecta o rosto e os pontos começam num molde para ajustar.
- Os índices de pele variam com luz e câmera; servem para mostrar à paciente e acompanhar a evolução
  com fotos feitas do mesmo jeito, não são diagnóstico.
- A simulação é ilustrativa; o relatório e a exportação já trazem esse aviso.

## Próximos passos possíveis

- Sincronizar com o OdontoCRM (`crm/`) para a ficha e o orçamento irem para a agenda e o financeiro.
- Moldes de dentes (DSD) para desenhar lentes/facetas sobre o sorriso.
- Medidas de ¾ e vista inferior (base nasal).

## Estrutura

```
src/
  analysis/   contas puras e testadas: geometria, medidas frontais, perfil, sorriso, pele
  face/       malha facial (MediaPipe, local), índices dos pontos
  plan/       catálogo, regiões anatômicas, resumo de valores
  sim/        deformação (liquify), clareamento, render de simulação
  tabs/       uma tela por aba da avaliação
  views/      pacientes, ficha, avaliação, configurações
  ui/         palco com pontos arrastáveis e zoom, antes/depois, componentes
  db.ts       banco local (IndexedDB)
  backup.ts   backup criptografado
tests/        vitest
```
