# Ads 02 · CPF → CNPJ (story 9:16, 58,4 s)

Edição do vídeo "Ads 02 vídeo sem edição", recebido pelo Google Drive em 06/12/2026. O mesmo apresentador do Ads 01
explica que quem tem CNPJ ou MEI e paga plano de saúde no CPF pode contratar um plano empresarial em São Paulo, com
hospitais de primeira linha.

**Original:** iPhone, 2160×3840, HDR HLG, 59,6 s. Tem sete tomadas já emendadas: três abertas (sentado) e quatro de
selfie.

**Mesmo estilo aprovado no Ads 01 v5:**
- corte só nas pausas, com o vídeo contínuo;
- apresentador em tela cheia e em destaque;
- cor original do Drive;
- fachadas reais dos hospitais certos no instante em que são citados;
- legenda palavra a palavra, selos, cartões, trilha, efeitos e cartão final.

Arquivo final: `out/ads-02-cpf-cnpj-sp-story-9x16.mp4` (1080×1920, 30 fps, −14 LUFS).

## Corte: só as pausas (59,6 s → 55,8 s de fala + 2,6 s de cartão final)

**A fala:** está inteira e na ordem original, do "Ei, se você tem CNPJ…" ao "…está em nossos planos".

**O que saiu:** 18 pausas de 0,24 s ou mais, encurtadas para 0,12 s (vírgula) ou 0,2 s (fim de frase). As
respirações longas também saíram.

**Onde cada corte cai:**
- **Troca de tomada:** a troca já existe no original e fica como está.
- **Mesma tomada:** o corte vira um "punch". O enquadramento alterna entre normal e mais perto a cada corte, então o
  pulo não aparece e o rosto ganha destaque.

Os pontos de corte estão em `tools/cuts.json` e o mapa original → editado em `tools/timeline.json`.

### 2 vidas × regra do formulário

O apresentador fala "a partir de duas vidas", como no Ads 01. Seguindo a escolha do cliente para esse apresentador
(27/11/2026), a tela diz **"a partir de 2 vidas"** em quatro lugares:
- no cabeçalho;
- no selo do começo;
- no cartão do "exclusivo";
- no cartão final e no texto legal.

O `CLAUDE.md` diz que o formulário só aceita **3 vidas ou mais**. **Confirmar antes de subir:** que a trava do
formulário aceita 2 vidas.

## Destaque do apresentador

**Tela e cor:**
- **Tela cheia o tempo todo:** nenhum painel cobre o rosto.
- **Cor original:** sem correção de cor, vinheta ou escurecimento.
- **HDR → SDR:** mesma conversão calibrada contra a miniatura do Drive no Ads 01: mobius com 350 nits, saturação 0,9 e
  contraste 1,05 (`tools/prep_video.sh`).

**Zoom:**
- muda a cada corte de pausa: plano aberto 1,00 ↔ 1,07, selfie 1,00 ↔ 1,06;
- punch-in rápido nas palavras fortes: CNPJ, CPF, jogando, explicar, Paulo, MEI, vidas, empresarial, conta, sabia,
  fraco, nacional, colaboradores, mesmo, exclusivo, formulário, economizar, família e nossos;
- o ponto de zoom de cada tomada fica no rosto, para o rosto não descer sobre os cartões.

**Onde fica cada informação:**
- **Topo:** selos curtos logo abaixo do cabeçalho.
- **Terço inferior:** cartões abaixo do queixo.
- **Pé:** texto legal logo acima da legenda.

## Hospitais: fachada real de cada um, no instante do nome

**Sequência** (25,1–31,2 s), no "Dá pra ter acesso ao Sírio-Libanês, Hospital Alemão Oswaldo Cruz, São Luiz, dependendo
do plano":
- **Tela cheia:** entra uma tela azul-marinho com "Hospitais de primeira linha em SP".
- **Fachadas:** cada hospital aparece num cartão grande no instante em que o nome é falado, com nome e unidade.
  - O Sírio-Libanês é vídeo de verdade.
  - As fotos ganham movimento de câmera (aproximação lenta e deslize), como um plano de vídeo.
- **Ranking:** o Sírio e o Oswaldo Cruz levam o selo da posição no Brasil.
- **Apresentador:** continua visível num círculo no canto do cartão.
- **Fecho:** no "dependendo do plano" entra o carimbo laranja "Dependendo do plano".

**Imagens usadas, todas do hospital certo:**

| Hospital | Imagem | Origem |
|---|---|---|
| Sírio-Libanês | Vídeo da entrada com o letreiro "HOSPITAL SÍRIO-LIBANÊS" e o logo azul (`assets/video/sirio-fachada.mp4`) | Banco de vídeos do cliente, uso autorizado (`criativos/_banco-de-videos/hospitais/faixa/sirio-libanes-fachada-02.mp4`). Corte limpo, sem texto. |
| Alemão Oswaldo Cruz | Foto da Unidade Paulista com o letreiro "OSWALDO CRUZ Hospital Alemão" na marquise (`assets/img/oswaldo-cruz-paulista.jpg`) | Enviada pelo cliente em 06/12/2026 |
| São Luiz | Fachada da unidade Itaim, com o logo D'Or e o letreiro vertical "São Luiz" (`assets/img/sao-luiz-itaim.jpg`) | Enviada pelo cliente (a mesma do Ads 01) |

**Selos de ranking:** Newsweek/Statista, World's Best Hospitals 2026, ranking Brasil (o `CLAUDE.md` traz a lista):
- 2º Sírio-Libanês;
- 3º Alemão Oswaldo Cruz.

A fonte aparece no texto legal da cena e do cartão final. O São Luiz Itaim está na lista de hospitais especializados
2026; o cartão dele não leva selo de posição.

Na cena entram "A rede credenciada pode variar conforme plano contratado.", "Consulte a disponibilidade da rede
hospitalar." e "Imagem meramente ilustrativa.".

## Roteiro e grafismos

| Tempo | Fala | Na tela |
|---|---|---|
| 0–7,4 s | "Ei, se você tem CNPJ e ainda paga plano de saúde no CPF, você pode estar jogando dinheiro fora todo mês." | Selo "Tem CNPJ?". Cartão "Plano de saúde no CPF / pago como pessoa física" com ✗ vermelho carimbado no "CPF". Carimbo laranja "Dinheiro fora todo mês". |
| 7,4–9,0 s | "E eu vou te explicar por quê." | Selo "Vou te explicar por quê". |
| 9,0–15,6 s | "Aqui em São Paulo, quem tem CNPJ, até MEI, pode contratar um plano empresarial a partir de duas vidas." | Selos "📍 Aqui em São Paulo" → "✓ CNPJ ou até MEI" → "Plano empresarial" → carimbo "A partir de 2 vidas". A trilha entra no "Aqui". |
| 15,6–22,5 s | "E plano empresarial tem regras de preço, e muitas vezes sai mais em conta que o plano individual." | Cartão "Plano empresarial" com ✓ "outras regras de preço" e ✓ "muitas vezes mais em conta". Selo "Que o plano individual". |
| 22,5–25,1 s | "Você sabia? E não é plano fraco, não." | Selos "Você sabia?" → carimbo verde "E não é plano fraco!". |
| 25,1–31,2 s | "Dá pra ter acesso ao Sírio-Libanês, Hospital Alemão Oswaldo Cruz, São Luiz, dependendo do plano," | Fachada real de cada hospital, com o apresentador no círculo (ver acima). |
| 31,2–36,5 s | "com telemedicina 24 horas, cobertura nacional e reembolso em várias categorias." | Três cartões entram um a um com ✓: Telemedicina 24 horas, Cobertura nacional e Reembolso ("em várias categorias"). |
| 36,5–43,0 s | "Você sabia? Você, seus familiares, sócios e até colaboradores, tudo no mesmo CNPJ." | Selo "Você sabia?". Quatro cartões entram com a fala: Você, Familiares, Sócios e Colaboradores. Carimbo verde "Tudo no mesmo CNPJ". |
| 43,0–47,0 s | "É exclusivo para CNPJ ou MEI, a partir de duas vidas." | Cartão carimbado "Exclusivo para **CNPJ/MEI**" + "A partir de **2 vidas**". O selo do cabeçalho pulsa no "CNPJ". |
| 47,0–51,5 s | "Clique no botão abaixo, preenche o formulário e descubra o quanto você pode economizar." | Selo "Clique no botão abaixo". O botão "Solicite sua cotação / Preencha o formulário" é apertado no "formulário". Selo laranja "Quanto dá pra economizar?". |
| 51,5–55,9 s | "E não se esqueça, a saúde da sua família ou empresa está em nossos planos." | Selos "Não se esqueça" → "Sua família" e "Sua empresa" → carimbo verde "Em nossos planos". |
| 55,9–58,4 s | (sem fala) | Cartão final: botão "Solicite sua cotação", "Exclusivo para CNPJ/MEI · a partir de 2 vidas", "Hospitais de primeira linha\*", "Telemedicina 24 horas" e "Reembolso em categorias", o apresentador no círculo e o texto legal. |

**Topo fixo do começo ao fim:**
- a tarja "PLANOS DE SAÚDE";
- o selo "EXCLUSIVO PARA CNPJ/MEI";
- "a partir de 2 vidas · São Paulo".

**CTA:** só de formulário, sem WhatsApp nem balão de conversa. A fala diz "clique no botão abaixo".

**Paleta:** azul-marinho e verde-água, como no Ads 01. O anúncio não é de uma operadora só.

## Rede e afirmações: conferir antes de subir

- **Sírio-Libanês, Oswaldo Cruz e São Luiz:** são falas do apresentador, sempre com "dependendo do plano".
  - **Fonte da rede:** não há, porque o vídeo não vem de uma cotação.
  - **O que o `CLAUDE.md` pede:** quem chegar pelo anúncio deve receber a cotação de um plano que tenha esses
    hospitais, na acomodação da cotação. Confirmar com o cliente qual plano é.
  - **Referência já registrada:** na SulAmérica SP, o Sírio está nas categorias Executivo e Prestige
    (`motion/videos/sp-planos-capital-3d/README.md`).
- **"Muitas vezes sai mais em conta":** é fala do apresentador. A tela repete "muitas vezes", sem valor, e o texto legal
  de valores acompanha.
- **"Reembolso em várias categorias":** a tela diz "em várias categorias", como a fala. A nota do cartão final diz
  "conforme o plano contratado".
- **Familiares, sócios e colaboradores:** a inclusão segue as regras de cada operadora. Por isso o trecho leva
  "Consulte condições e elegibilidade." e "Condições sujeitas à análise comercial.".
- **"2 vidas":** ver acima.

## Observações obrigatórias (texto exato, só na tela)

| Trecho | Observações |
|---|---|
| Gancho (CNPJ, plano no CPF) | Consulte condições e elegibilidade. · Condições sujeitas à análise comercial. |
| CNPJ/MEI e 2 vidas | Consulte condições e elegibilidade. · Valores sujeitos à faixa etária e região. |
| Plano empresarial: preço, "mais em conta" | Valores referenciais sujeitos às regras da operadora. · Valores sujeitos à faixa etária e região. |
| "Não é plano fraco" | Cobertura e rede sujeitas à modalidade contratada. · Consulte condições e elegibilidade. |
| Hospitais (fachadas) | A rede credenciada pode variar conforme plano contratado. · Consulte a disponibilidade da rede hospitalar. · Imagem meramente ilustrativa. · \*Ranking: Newsweek/Statista, World's Best Hospitals 2026, Brasil. |
| Benefícios | Cobertura e rede sujeitas à modalidade contratada. · Consulte condições e elegibilidade. |
| Você, familiares, sócios, colaboradores | Consulte condições e elegibilidade. · Condições sujeitas à análise comercial. |
| Exclusivo CNPJ/MEI, 2 vidas | Consulte condições e elegibilidade. · Valores sujeitos à faixa etária e região. |
| Botão e "economizar" | Valores referenciais sujeitos às regras da operadora. · Valores sujeitos à faixa etária e região. |
| Fecho (família ou empresa) | Consulte condições e elegibilidade. · Cobertura e rede sujeitas à modalidade contratada. |
| Cartão final | Planos de saúde empresariais para CNPJ/MEI, a partir de 2 vidas. Hospitais citados como exemplos de rede, conforme o plano. · Consulte condições e elegibilidade. · Condições sujeitas à análise comercial. · Valores referenciais sujeitos às regras da operadora. · Valores sujeitos à faixa etária e região. · Os valores podem variar conforme perfil do beneficiário. · A rede credenciada pode variar conforme plano contratado. · Consulte a disponibilidade da rede hospitalar. · Cobertura e rede sujeitas à modalidade contratada. · Imagem meramente ilustrativa. · \*Rede, telemedicina e reembolso conforme o plano contratado. · Ranking: Newsweek/Statista, World's Best Hospitals 2026, Brasil. |

**Tamanho e posição:**
- o texto legal tem 19 px e fica logo acima da legenda;
- quando há cartão no terço inferior, o texto legal cabe numa linha só, para não encostar no cartão;
- tudo fica entre 230 e 1536 px.

**`hyperframes check`:** passa sem erros. Os avisos que ficaram:
- zonas de interface do TikTok e do YouTube Shorts (a regra do cliente, 230–1536 px, é cumprida);
- letra legal abaixo de 28 px (de propósito);
- tempo de leitura do carimbo "A partir de 2 vidas" (o cabeçalho repete a informação o vídeo todo);
- arquivo de legendas grande.

## Áudio

- **Voz:** o áudio do iPhone, sem regravação (`tools/prep_voice.sh`, a mesma cadeia do Ads 01):
  - ganho por tomada, porque as tomadas vieram com volumes diferentes;
  - passa-altas, redução leve de ruído e menos "caixa" da sala;
  - presença e ar para as consoantes;
  - de-esser, compressão e expansor nas pausas;
  - nível de −16 LUFS.
- **Trilha:** sintetizada em Lá menor, ~101 BPM, presa à fala (`tools/synth_audio.py`):
  - piano no gancho;
  - subida no "E eu vou te explicar por quê";
  - groove a partir de "Aqui em São Paulo";
  - refrão no "Clique no botão abaixo" e no fecho;
  - acorde final no cartão final.

  Ela fica abaixo da voz, com compressão pela própria voz (`tools/duck_bgm.sh`).
- **Efeitos:** 50, os mesmos efeitos do ElevenLabs dos outros anúncios:
  - pop nos selos e carimbo nos destaques;
  - ✓ nos benefícios;
  - whoosh e impacto em cada fachada;
  - toque no botão do formulário.
- **Mix final:** −14 LUFS integrado, pico −1 dBTP.

## Como refazer

```bash
# 1. base: SDR calibrado, cortes e voz (o original fica fora do repositório)
bash tools/prep_video.sh <original.mov> <pasta de trabalho>
bash tools/prep_voice.sh <pasta de trabalho>/voice_cut_raw.wav
# 2. legenda: transcrição do áudio cortado + limpeza
python3 -I tools/clean_words.py <pasta de trabalho>/voice_cut_raw.wav
# 3. trilha e efeitos
<venv>/python -I tools/synth_audio.py && bash tools/duck_bgm.sh
# 4. composição, conferência e render
node tools/build.mjs
npx hyperframes check
npx hyperframes render --quality high --fps 30 --sdr --output renders/ads-02-cpf-cnpj-sp.mp4
```

Depois do render: normalizar para −14 LUFS e salvar em `out/ads-02-cpf-cnpj-sp-story-9x16.mp4`.
