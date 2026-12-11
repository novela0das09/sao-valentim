# Mapa 3D, modelos, texturas e trilha sonora

Este guia diz onde cada coisa mora e como acrescentar recursos sem quebrar o que já existe.

## Atenção antes de mexer
- `mapa.html` e `fichas.html` foram **gerados por scripts** (`fazer_mapa.py` e `fazer_fichas.py`), mas as fontes desses scripts não estão no repositório.
- **Não rode `fazer_fichas.py`:** ele lê `../fichas/index.html`, que não existe aqui, e apagaria as mudanças.
- Hoje a fonte de verdade são os próprios `mapa.html` e `fichas.html`. Edite direto neles.
- Depois de mudar um arquivo, suba a versão dele onde ele é carregado, para os navegadores não usarem a cópia velha:
  - `app.js?v=` e `sons.js?v=`, em `index.html`;
  - `mapa.html?v=` e `fichas.html?v=`, em `app.js`.

## Mapa 3D (`mapa.html`)
- **Biblioteca:** three.js 0.160, carregado do jsDelivr. O cache de arquivos (`THREE.Cache`) está ligado.
- **Cenas:** a cidade (`scene`) e quatro mapas à parte, cada um com o seu grupo e a sua câmera inicial: Remanso (`remCena`), Mata (`mataCena`), Estrada com o ônibus (`estrCena`) e O Sonho (`sonho`). Quem troca de cena são as funções `entrarRemanso`, `entrarMata`, `entrarEstrada` e `entrarSonho`.
- **Estado compartilhado:** o mestre grava em `mesa/cena3d` o que `estadoCena()` devolve: `nivel` (seca, normal ou cheia), `rem`, `mata`, `estr`, `sonho`, `noite`, `nevoa`, `navio`, câmera travada e susto. Os jogadores aplicam com `aplicaCena()`. Os sons automáticos leem esse mesmo estado.
- **Água:** `NIVEIS = { seca: -10.6, normal: -2, cheia: 7.2 }`. Na seca, Remanso mostra mais da cidade velha (`aplicaRemSeca`).
- **Lugares:** os botões de lugar da cidade estão em `LUG_M` e na barra de câmeras (`#cams`). Os de Remanso ficam em `REM_CAMS` (`#cams-rem`).
  - Para criar um lugar: some uma entrada com `pos` (posição da câmera) e `alvo` (ponto que ela olha) na lista da cena certa.
  - Para os NPCs irem até o lugar, ponha o nome também em `LUGARES_NPC`.
- **Pistas (brilho âmbar):** `pista(título, x, y, z, texto)` em Remanso, `pistaM(...)` na Mata. Só o mestre vê e clica (botão Pistas).
  - O `mapa.html` é público. Por isso título e texto de pista, as notas de lugar do mestre e o Lacre **não ficam no código**: ali fica só uma chave (`'§p001'`, `'§n058'`), e `seg()` busca o texto em `mestre/textos`, que só o mestre lê.
  - Os textos ficam em `segredos-mestre.json`, **só no computador do mestre** (está no `.gitignore`). Para criar uma pista nova: escolha uma chave nova, use `'§chave'` no código, ponha `"chave": "texto"` no JSON e importe de novo na aba Mesa → Textos secretos.
- **Câmera:**
  - `colideCamera()` impede a câmera de atravessar construções.
  - Para um objeto **não** bloquear a câmera, deixe o material transparente ou marque `userData.standee`.
  - Objetos com mais de 6000 triângulos, mais de 60 m de largura ou menos de 1,2 m de altura não entram na colisão.
- **Teste local:** com `?local`, `window.__mapaTeste` dá acesso à câmera, aos controles e à colisão, para testes automáticos. Esse gancho não existe no site publicado.

## Modelos (`modelos.js` e `modelos/`)
- **Onde estão:** `modelos.js` guarda 147 modelos GLB dentro do próprio arquivo, em base64 (`window.MODELOS`), com a chave `kit/nome`.
- **Kits:** são os de `KITS`, em `mapa.html`.

| Kit | Pasta | Escala | Texturas |
|---|---|---|---|
| `u` | `modelos/urbano/` | `R` | várias, em `Textures/` |
| `r` | `modelos/ruas/` | 7 | `colormap.png` |
| `c` | `modelos/carros/` | 1,75 | `colormap.png` |
| `m` | `modelos/moveis/` | 2,1 | nenhuma (cor no vértice) |
| `n` | `modelos/natureza/` | 6,5 | nenhuma (cor no vértice) |
| `k` | `modelos/comercial/` | 6,6 | `colormap.png` |
| `w` | `modelos/barcos/` | 2,1 | `colormap.png` |
| `g` | `modelos/cemiterio/` | 2,4 | `colormap.png` |

- **Texturas dos modelos:** cada GLB aponta para `Textures/<arquivo>.png`, procurado dentro da pasta do kit. Não renomeie nem mova esses PNGs.
- **Usar um modelo:** `inst('<kit>', '<nome>', x, y, z, ângulo, escala, ...)`. Modelos repetidos viram `InstancedMesh`.
- **Acrescentar um modelo:** converta o GLB para base64 e ponha em `window.MODELOS` com a chave `kit/nome`. Se ele usar PNG, ponha o arquivo em `modelos/<kit>/Textures/`. Prefira modelos do mesmo estilo (low-poly, paleta da Kenney) para a cidade, a mata e Remanso continuarem parecendo o mesmo mundo.

## Texturas de cenário (`texturas/`)
- **Quais carregam:** só as da lista `TEXTURAS`, em `mapa.html`: grama, lodo, lama, terra, calçamento, reboco, reboco_amarelo, reboco_velho, madeira, tábua, telha e concreto. Todas em JPG, carregadas por `carregaTex()`.
- **Paredes e telhados dos modelos:** `PAREDE_TEX` troca o material deles (`wall_lines` vira reboco, `roof` vira telha e assim por diante).
- **Acrescentar uma textura:** ponha `texturas/<nome>.jpg`, de preferência sem emenda visível e com até 512 KB, some o nome em `TEXTURAS` e use `TEX['<nome>']` (com `repetida()` para ladrilhar).
- **Achados da auditoria (nada foi apagado):**
  - `lodo.jpg` e `lama_folhas.jpg` são o mesmo arquivo.
  - Sem uso: `mata.jpg`, `lama_folhas.jpg`, `cidade.jpg` (na raiz) e `asphalt.png`, `grass.png` e `rock.png` (no kit urbano).

## Imagens (`img/`)
`comedia.png`, `tragedia.png`, `vazia.png` (as máscaras) e `neblina.jpg` são usadas pela entrada do site (`index.html`).

## Trilha sonora (`sons.js` e a aba Sons em `app.js`)

| Caminho no banco | O que guarda | Quem lê | Quem escreve |
|---|---|---|---|
| `sons/lib/<id>` | sons enviados pelo mestre (nome, tipo `ambiente` ou `efeito`) | todos | mestre |
| `sons_arq/<id>` | o arquivo de áudio (até 3 MB) | todos | mestre |
| `sons/estado/loops` | ambientes tocando agora | todos | mestre |
| `sons/estado/efeito` | último efeito disparado (toca uma vez) | todos | mestre |
| `sons/estado/auto` | o que as regras automáticas ligaram | todos | mestre |
| `sons/auto/regras/<id>` | regras automáticas | todos | mestre |
| `sons/auto/ligado` | liga e desliga o automático | todos | mestre |
| `sons/vol` | volume dos sons e da música, igual para todos (`{ sons, musica }`, de 0 a 1) | todos | mestre |
| `sons_priv/<uid>` | último som privado para aquela pessoa | ela e o mestre | mestre |

- **Sons prontos:** gerados no navegador, sem arquivo. Estão em `AMB` (ambientes em loop) e `EFE` (efeitos). A lista com os nomes é `SV.SONS_PRONTOS`.
  - Para criar um som pronto: escreva a função em `AMB` ou `EFE` e some `['chave', 'Nome', 'ambiente' | 'efeito']` na lista.
- **Sons do mestre:** a aba Sons tem upload de MP3 ou OGG (até 3 MB). O som fica disponível para todos.
- **Volume e mudo:** o volume dos sons e o da música são do mestre e valem para todos (`sons/vol`, aba Sons → Volume da mesa). Silenciar é de cada aparelho (guardado no navegador). Nada disso mexe na call.
- **Regras automáticas:**
  - Cada regra tem `{ nome, mapa, periodo, clima, agua, sons }`. Campo vazio vale qualquer.
  - Quem aplica é o navegador do mestre (`autoAplica`), toda vez que a cena ou o estado do som muda. Ele só desliga o que a própria regra ligou.
- **Som privado:** `SV.sons.privado([uids], id)`. Vem pelo cartão "Som só para alguém" da aba Sons ou pela mensagem particular da Mesa. O mestre ouve junto.

### Música e painel de trilha (`trilha.js`)
- **Painel:** botão ♪ Trilha na borda esquerda do mapa, só para o mestre. Abas Sessões, Vilões (Presença, Aparição, Manifestação, Confronto), Categorias, Personagens e Motivos; busca; botões Cortar música, Silêncio e Ambiente; lista do que está em loop, com × para desligar.
- **Catálogo:** fica em `mestre/trilha` (só o mestre lê), com as sessões, as notas de direção e os vilões. O código público não tem esses textos. Vem do arquivo `segredos-trilha.json`, que fica só no computador do mestre e fora do Git (o `.gitignore` cobre `segredos*.json`). Reimportar mantém os arquivos anexados e as escolhas feitas no painel.
- **Arquivo de cada música:** o `+` ao lado da faixa envia o MP3 (até 15 MB). Música grande vai em partes de 4 MB: `sons_arq/<id>`, `sons_arq/<id>_p1`, `sons_arq/<id>_p2`… (cabe nas regras que já estão no ar). Cada aparelho guarda uma cópia no navegador (IndexedDB), então a música baixa uma vez só.
- **Canal de música:** `sons/estado/musica = { id, loop, n, t }`. Toca uma por vez, com troca suave. `{ corte: true }` corta seco; `{ silencio: true }` faz a música e os ambientes sumirem devagar, e os efeitos e sons privados continuam. "Ambiente" tira a música e reaplica os sons automáticos da cena.
- **Volume da música:** separado do volume dos sons; o mestre define e vale para todos (aba Sons → Volume da mesa).

## Regras do banco (`database.rules.json`)
Cole o arquivo em Firebase → Realtime Database → Regras e publique. Os caminhos novos desta versão são:
- `sons_priv`;
- `mesa/cheia`;
- a validação de `pedidos` (só o mestre manda mensagem marcada como dele);
- as travas de `fichas/<id>`: jogador não muda `nivel`, `nex`, `perfil` nem `ocupacao`, e ficha nova de jogador nasce com nível 1 e NEX 0.

## Peças dentro dos cenários e cópias dos NPCs (27/11/2026)

- **Arrastar dentro das casas:** a peça entra pela porta e anda pelos cômodos. Ela anda na altura do andar em que está, sobe ou desce a escada degrau por degrau quando entra pela ponta certa e passa por baixo da escada sem subir. Olhando um andar (botões Andar), as peças dos andares escondidos somem junto.
- **Cópias dos NPCs:** além da peça do vale, um NPC pode ter uma cópia em cada cenário (`c_<ficha>_<cenário>`), com o lugar de dia, de noite e de madrugada. A tabela fica em `mestre/rotinaCen` (só o mestre). Quando o mestre muda o horário, cada cópia vai para o lugar do horário; sem lugar, ela se esconde. NPC escondido na ficha fica escondido também nas cópias; NPC morto não aparece.
- **No painel Peças, dentro de um cenário:** "Cópia" põe uma cópia do NPC ali, com lugar no horário atual; "Guardar os lugares" grava onde as cópias estão como o lugar delas no horário atual (cópia escondida = fora daquele cenário naquele horário); "×" numa cópia tira a cópia e a linha dela da tabela.

## Temporada 2: ferramentas do mestre para os jogadores novos (11/12/2026)

- **Ponto de retorno:** a tag git `pre-temporada2` marca o site antes destas mudanças.
- **Arquivo de personagens** (`app.js`: `arquivar`, `restaurar`, `arquivados`; Central → Jogadores): "Arquivar" (dois toques) copia a ficha, as peças do mapa, o perfil público e o NPC para `mestre/arquivo/<id>`, confere a cópia e só então tira da mesa. A lista de ids fica em `users/<mestre>/arquivados` (só ids, sem conteúdo): impede que o navegador de um jogador antigo recrie a ficha e esconde o perfil dele de "outros personagens". "Restaurar" devolve tudo.
- **Siglas explicadas** (`siglas.js`): PV, PD, NEX, RA, RB e DT viram `<abbr class="sigla">` em todo texto visível; balão no toque (celular) e title no mouse. Para não marcar um trecho, ponha a classe `sem-siglas` no elemento.
- **Silêncio segurado** (`sons.js`: `silencio`, `quieto`, `voltarSom`; `sons/estado/quieto`): música e ambientes somem em ~2 s e as regras automáticas esperam até o mestre mandar voltar (ou tocar música/ligar ambiente).
- **Quadro de pistas** (`quadro.js`, Central → Pistas; `mestre/quadro` = `{ conc, p, soltas }`): conclusões, ligação pista → conclusão, quem já sabe, pista falsa, pistas soltas, revelar no mural e aviso da regra das 3 pistas. As pistas amarelas do mapa entram sozinhas.
- **Folha da sessão** (Central → Visão geral): pistas que faltam, progresso por conclusão, som agora e Silêncio.
- **Labirinto da Escuridão** (`lab.js`, Central → Labirinto; `mesa/regras/lab` = `{ on, max, luz: { <fid>: n } }`): uma cena, não um mapa. Luz por personagem, vinheta de lanterna na tela do jogador (com "Atenuar" local), e textos/sons "Só você vê" pelo canal `sons_priv/<uid>` (campo `txt`). Não precisa de regra nova no banco.
