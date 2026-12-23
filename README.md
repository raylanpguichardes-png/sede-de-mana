# Sede de Mana

Jogo de luta 3D em arena que roda no navegador, sem instalar nada. Quatro vampiros elfos feitos de mana, sem rosto, brigam com combos, habilidades, ultimates e uma transformação bestial.

![Tela de título](docs/capturas/capa.jpg)

## Jogar

- **Online:** https://sede-de-mana.vercel.app
- **No computador:** abra um servidor na pasta do projeto e entre no endereço que ele mostrar.

```bash
npx serve .
```

O jogo usa módulos JavaScript, então abrir o `index.html` com dois cliques não funciona. É preciso um navegador com WebGL 2.

## Controles

| Ação | Jogador 1 | Jogador 2 |
|---|---|---|
| Andar | WASD | Setas |
| Atacar | Clique esquerdo | J |
| Defender | Clique direito | K |
| Dash | Shift | L |
| Pular | Espaço | M |
| Habilidades | Q e E | U e I |
| Ultimate | R | O |
| Carregar mana | C (segurar) | P (segurar) |
| Forma bestial | F | H |
| Arremessar objetos (só na fera) | G | N |

### No celular

![Luta no celular, com os botões na tela](docs/capturas/celular.jpg)

Jogue com a tela deitada. Arraste no lado esquerdo para andar e use os botões da direita. Segurar o ataque emenda o combo, e deslizar o dedo do dash para o pulo faz o impulso. Dá para adicionar à tela inicial e abrir como aplicativo.

Para ver os controles de toque no computador, abra o endereço com `?toque` no final.

## Personagens

| | |
|---|---|
| ![Vhezkar](docs/capturas/vhezkar_retrato.jpg) | ![Ilzhaë](docs/capturas/ilzhae_retrato.jpg) |
| ![Eclipse das Mil Lâminas](docs/capturas/vhezkar_r2.jpg) | ![Forma bestial de Syvhael](docs/capturas/syvhael_fera.jpg) |

| Personagem | Mana | Arma |
|---|---|---|
| Vhezkar | Negra | Katana do vazio |
| Ilzhaë | Amarela | Arco de luz laminado |
| Bhorgram | Rubra | Manoplas de cristal |
| Syvhael | Azul | Foices gêmeas na corrente |

## Onde mexer

| Arquivo | O que tem |
|---|---|
| `js/roster.js` | Vida, velocidade, força, custos e textos dos personagens |
| `js/fighter.js` | Movimento, combos, parede, dash e forma bestial |
| `js/touch.js`, `js/input.js` | Controles de toque, teclado, mouse e controle |
| `js/skills.js` | Habilidades, ultimates e arremesso |
| `js/ai.js` | Adversário controlado pelo computador |
| `js/arena.js`, `js/nature.js` | Cenários |
| `js/body.js`, `js/mana.js`, `js/weapons.js` | Corpos, material de energia e armas |
| `js/anim.js` | Poses e animação |
| `js/render.js`, `js/fx.js` | Luz, pós-processamento e efeitos |

Não há etapa de compilação: edite e recarregue a página.

## Estado atual

Versão inicial, em desenvolvimento. O modo versus está completo, contra bot ou contra outra pessoa no mesmo computador. O modo história (PvE) ainda não existe. Não há jogo online.

A apresentação completa, com capturas, está em [`docs/Sede-de-Mana.pdf`](docs/Sede-de-Mana.pdf).

## Créditos de terceiros

- [three.js](https://threejs.org) r188, licença MIT
- Fontes Grenze, Grenze Gotisch e Sofia Sans Extra Condensed, licença SIL Open Font License
