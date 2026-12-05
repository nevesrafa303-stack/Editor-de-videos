# Prompt de vídeo · consultora em frente ao Hospital Sírio-Libanês (05/12/2026)

**Público:** quem quer ser atendido no Sírio-Libanês e tem CNPJ ou MEI.
**Objetivo:** conversão no formulário do Meta.
**Formato:** vertical 9:16. São 5 cenas de 8 s, cerca de 40 s no total. Cada cena cabe numa geração de 8 s (Veo 3,
Kling, Higgsfield ou Runway).

**Estrutura:**
1. Gancho com o hospital.
2. Dor.
3. Mito ("é só para quem paga particular").
4. Solução pelo CNPJ.
5. CTA do formulário.

**Regras do `CLAUDE.md` aplicadas:**
- **Hospital:** sempre "dependendo do plano".
- **Público:** exclusivo para CNPJ/MEI, a partir de 3 vidas.
- **CTA:** só para o formulário, nunca WhatsApp.
- **Observações obrigatórias:** só na tela, na edição; a apresentadora não fala nenhuma.

## Para o hospital sair certo

Gerador de vídeo costuma inventar fachada e letreiro. Use a imagem real como **quadro inicial** (image-to-video) ou
como referência de cena. As duas saíram do banco de vídeos, que tem uso autorizado pelo cliente:

- `ref-fachada-sirio-vertical.jpg`:
  - torre branca com o logo azul e "HOSPITAL SÍRIO-LIBANÊS";
  - palmeiras;
  - marquise de vidro na entrada;
  - é a melhor para as cenas 1, 2 e 5.
- `ref-entrada-sirio.jpg`: a marquise com o letreiro "HOSPITAL SÍRIO-LIBANÊS" e as palmeiras. Serve para as cenas 3
  e 4.

**Conferir em cada geração:**
- O letreiro tem que dizer exatamente "Hospital Sírio-Libanês" e o logo tem que ser o azul geométrico.
- Se o gerador deformar o letreiro, descarte o take.
- Também dá para gerar a apresentadora num fundo neutro e recortar sobre o vídeo real do banco
  (`criativos/_banco-de-videos/hospitais/vertical/sirio-libanes-predio.mp4`).

---

## Personagem (igual em todas as cenas)

```
Brazilian woman, about 35 years old, health insurance consultant, long dark brown hair, warm confident smile,
natural makeup, navy blue blazer over a white blouse, small gold earrings. She is NOT a doctor: no lab coat,
no stethoscope. Speaks Brazilian Portuguese with a São Paulo accent, friendly and assertive, looking straight
into the lens like a social media ad.
```

## Cenário e câmera (igual em todas as cenas)

```
Location: in front of Hospital Sírio-Libanês, Bela Vista, São Paulo, Brazil — the white tower with the blue
geometric logo and the words "HOSPITAL SÍRIO-LIBANÊS", tall palm trees, glass entrance canopy (match the
reference image exactly). Late afternoon sunlight, warm and clean. Vertical 9:16, smartphone vlog look,
handheld but stable, medium close-up, the hospital sign clearly visible behind her, shallow depth of field.
Natural street ambience only, no music. No on-screen text, no subtitles, no extra logos.
```

---

## Cena 1 · Gancho (0–8 s)

```
[Personagem] [Cenário e câmera]
She walks toward the camera on the sidewalk and stops, the hospital sign framed over her shoulder. She points
back at the building with her thumb, then looks into the lens.
She says, in Brazilian Portuguese: "Se alguém da sua família precisar, em qual hospital você quer ser atendido?
Se a resposta é o Sírio-Libanês, presta atenção."
```

**Na tela (edição):**
- tarja "PLANOS DE SAÚDE";
- selo "EXCLUSIVO PARA CNPJ/MEI · a partir de 3 vidas";
- etiqueta "Hospital Sírio-Libanês · São Paulo".

## Cena 2 · Dor (8–16 s)

```
[Personagem] [Cenário e câmera]
Closer shot. She shakes her head slightly, serious and empathetic, hand on her chest.
She says: "Muita gente paga caro no plano de saúde e, na hora do aperto, descobre que o Sírio não está na rede."
```

**Na tela:** carteirinha com o carimbo "NÃO ATENDE" e "pago caro… e o Sírio não está na rede?".

## Cena 3 · Mito (16–24 s)

```
[Personagem] [Cenário e câmera] Use the entrance-canopy reference.
She raises an eyebrow, half smile, then a confident "no" gesture with her finger.
She says: "E acha que esse hospital é só pra quem paga particular. Não é. Com CNPJ ou MEI, isso muda."
```

**Na tela:** "Só no particular?" riscado, e o selo "CNPJ / MEI" carimbado.

## Cena 4 · Solução (24–32 s)

```
[Personagem] [Cenário e câmera]
She steps aside so the hospital tower fills the right side of the frame, opens her hand toward it, smiling.
She says: "Pelo CNPJ, a partir de três vidas, você pode ter um plano empresarial com o Sírio-Libanês na rede,
dependendo do plano."
```

**Na tela:**
- "Sírio-Libanês: 2º melhor hospital do Brasil · Newsweek 2026";
- "Plano empresarial · a partir de 3 vidas";
- "dependendo do plano".

## Cena 5 · CTA (32–40 s)

```
[Personagem] [Cenário e câmera]
Back to medium close-up, energetic, she points down toward the bottom of the screen twice, then smiles.
She says: "É exclusivo pra CNPJ ou MEI. Toca no botão abaixo, preenche o formulário e veja as opções com o Sírio na rede."
```

**Na tela:**
- setas para baixo;
- botão "SOLICITE SUA COTAÇÃO · Preencha o formulário";
- "✓ Exclusivo para CNPJ/MEI · a partir de 3 vidas";
- texto legal final.

---

## Prompt negativo (para os geradores que aceitam)

```
lab coat, stethoscope, doctor, nurse, patient in bed, hospital interior, deformed letters, misspelled sign,
wrong logo, extra logos, watermark, subtitles, captions, on-screen text, music, phone screen with WhatsApp,
chat bubbles, distorted hands, extra fingers, cartoon, 3D render
```

## Fala completa (para conferir a sincronia e gerar a legenda)

> Se alguém da sua família precisar, em qual hospital você quer ser atendido? Se a resposta é o Sírio-Libanês, presta
> atenção. Muita gente paga caro no plano de saúde e, na hora do aperto, descobre que o Sírio não está na rede. E acha
> que esse hospital é só pra quem paga particular. Não é. Com CNPJ ou MEI, isso muda. Pelo CNPJ, a partir de três
> vidas, você pode ter um plano empresarial com o Sírio-Libanês na rede, dependendo do plano. É exclusivo pra CNPJ ou
> MEI. Toca no botão abaixo, preenche o formulário e veja as opções com o Sírio na rede.

**Tamanho:** 104 palavras, cerca de 2,6 palavras por segundo, então ~40 s (19 a 22 palavras por cena de 8 s).

**Ganchos alternativos para teste A/B (cena 1):**
- "Nem todo mundo que é atendido no Sírio-Libanês paga tudo no particular."
- "Esse é o segundo melhor hospital do Brasil. E ele pode estar no plano da sua empresa."
- "Você tem CNPJ? Então o Sírio-Libanês pode estar mais perto do que você imagina."

## Observações obrigatórias (texto exato, só na tela)

| Cena | Observações |
|---|---|
| 1 e 2 (hospital, rede) | A rede credenciada pode variar conforme plano contratado. · Consulte a disponibilidade da rede hospitalar. · Imagem meramente ilustrativa. |
| 3 (CNPJ/MEI) | Consulte condições e elegibilidade. · Condições sujeitas à análise comercial. |
| 4 (plano empresarial, vidas) | Valores sujeitos à faixa etária e região. · Os valores podem variar conforme perfil do beneficiário. · A rede credenciada pode variar conforme plano contratado. |
| 5 e cartão final | Consulte condições e elegibilidade. · Condições sujeitas à análise comercial. · A rede credenciada pode variar conforme plano contratado. · Consulte a disponibilidade da rede hospitalar. · Cobertura e rede sujeitas à modalidade contratada. · Imagem meramente ilustrativa. |

**"Imagem meramente ilustrativa." vale para o vídeo inteiro:** a apresentadora e o cenário são gerados por IA. Por
isso fica também no texto legal final. O ranking leva a fonte na tela: "Newsweek/Statista, World's Best Hospitals
2026, ranking Brasil".

## Antes de subir

- **Rede da cotação:**
  - Quem chegar pelo anúncio tem que receber uma cotação de plano com o Sírio-Libanês na rede, na acomodação da
    cotação.
  - Pela referência SulAmérica SP, o Sírio está nas categorias Executivo e Prestige
    (`motion/videos/sp-planos-capital-3d/README.md`).
  - Confirme com o cliente o plano exato.
- **Vidas:** está "a partir de 3 vidas", como manda o `CLAUDE.md`. Se a trava do formulário passou para 2, troque na
  fala da cena 4 e nas telas.
- **Botão do Meta:** "Obter cotação".
