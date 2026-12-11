'use strict';
const reduzMovimento = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Cabeçalho no celular: o botão Menu abre a lista em tela cheia (Esc fecha e devolve o foco).
const menuBotao = document.querySelector('.menu-botao');
if (menuBotao) {
  const fechar = () => { document.body.classList.remove('menu-aberto'); menuBotao.setAttribute('aria-expanded', 'false'); menuBotao.textContent = 'Menu'; };
  menuBotao.addEventListener('click', () => {
    const abrir = !document.body.classList.contains('menu-aberto');
    // o painel começa logo abaixo do cabeçalho, onde ele estiver
    if (abrir) document.querySelector('.menu-painel').style.top = `${menuBotao.closest('.site-header').getBoundingClientRect().bottom}px`;
    document.body.classList.toggle('menu-aberto', abrir);
    menuBotao.setAttribute('aria-expanded', String(abrir));
    menuBotao.textContent = abrir ? 'Fechar' : 'Menu';
  });
  document.querySelectorAll('.menu-painel a').forEach(link => link.addEventListener('click', fechar));
  addEventListener('keydown', event => {
    if (event.key === 'Escape' && document.body.classList.contains('menu-aberto')) { fechar(); menuBotao.focus(); }
  });
}

// Cabeçalho: some ao rolar para baixo e volta ao subir, em 0,3 s.
// Fica à vista com o menu do celular aberto ou com o foco do teclado nele; com reduced-motion, fica fixo.
const cabecalho = document.querySelector('.site-header');
if (cabecalho && !reduzMovimento) {
  let ultimo = scrollY;
  addEventListener('scroll', () => {
    const y = scrollY, delta = y - ultimo;
    if (Math.abs(delta) < 4) return;
    cabecalho.classList.toggle('escondido', delta > 0 && y > cabecalho.offsetHeight
      && !document.body.classList.contains('menu-aberto') && !cabecalho.contains(document.activeElement));
    ultimo = y;
  }, { passive: true });
  cabecalho.addEventListener('focusin', () => cabecalho.classList.remove('escondido'));
}

// Cabeçalho: a conta, como o ábaco dos botões do cabeçalho da Instrument (05/12, a pedido do Jean; medido no código
// público de instrument.com, o useAbacus). Em cada grupo de botões, uma forma cheia na tinta (desde a versão idêntica, ainda
// em 05/12; antes, no preto do CTA), 1 px maior que a forma do botão de cada lado, como lá. A barra é a mesma em todas
// as páginas, como na home (06/12, a pedido do Jean: "a barra precisa se comportar como na home, não tem meio termo"):
// a conta não fica parada em botão nenhum (lá, e aqui até 06/12, ela ficava no da página atual). Com o mouse,
// ou com o foco do teclado, ela desliza até o botão (0,3 s, easeOutQuad) ou, se estava escondida, surge no lugar (0,3 s,
// linear); a do outro grupo some no mesmo tempo. Ao sair, 50 ms depois, ela some. Com reduced-motion, sem deslizar
// (style.css). Só entra onde o cabeçalho já tem as formas: uma página com o cabeçalho antigo, em texto, fica sem a
// conta, e sem erro. O aria-current dos links segue no HTML, para o leitor de tela dizer a página atual.
if (cabecalho && cabecalho.querySelector('.nav-forma')) {
  const comMouse = matchMedia('(hover: hover)');
  const grupos = [...cabecalho.querySelectorAll('.nav')].map(nav => {
    const conta = document.createElement('span');
    conta.className = 'nav-conta';
    conta.setAttribute('aria-hidden', 'true');
    nav.prepend(conta);
    return { nav, conta, links: [...nav.querySelectorAll('a')] };
  });
  cabecalho.classList.add('com-conta');
  const poe = (grupo, link, anima) => {
    const { nav, conta, links } = grupo;
    links.forEach(item => item.classList.toggle('sob-a-conta', item === link));
    const forma = link && link.querySelector('.nav-forma').getBoundingClientRect();
    if (!forma || !forma.width) {
      conta.className = anima ? 'nav-conta surge' : 'nav-conta';
      conta.style.opacity = '0';
      return;
    }
    const caixa = nav.getBoundingClientRect();
    conta.className = !anima ? 'nav-conta' : conta.style.opacity === '1' ? 'nav-conta anda' : 'nav-conta surge';
    conta.style.transform = `translate(${forma.left - caixa.left - 1}px, ${forma.top - caixa.top - 1}px)`;
    conta.style.width = `${forma.width + 2}px`;
    conta.style.height = `${forma.height + 2}px`;
    conta.style.opacity = '1';
  };
  let sobre = null, espera = 0;
  const entra = link => {
    clearTimeout(espera);
    sobre = link;
    grupos.forEach(grupo => poe(grupo, grupo.links.includes(link) ? link : null, true));
  };
  const sai = () => {
    sobre = null;
    clearTimeout(espera);
    espera = setTimeout(() => { if (!sobre) grupos.forEach(grupo => poe(grupo, null, true)); }, 50);
  };
  grupos.forEach(({ links }) => links.forEach(link => {
    link.addEventListener('mouseenter', () => { if (comMouse.matches) entra(link); });
    link.addEventListener('mouseleave', () => { if (comMouse.matches) sai(); });
    link.addEventListener('focus', () => { if (link.matches(':focus-visible')) entra(link); });
    link.addEventListener('blur', () => { if (sobre === link) sai(); });
  }));
  const repoe = () => grupos.forEach(grupo => poe(grupo, sobre && grupo.links.includes(sobre) ? sobre : null, false));
  repoe();
  addEventListener('resize', repoe);
  if (document.fonts) document.fonts.ready.then(repoe);
}

// Atuação: acordeão nativo (teclado e leitor de tela), um item aberto por vez.
// Abre e fecha em 0,3 s; com reduced-motion, sem animação.
const frentes = document.querySelectorAll('.capabilities details');
if (reduzMovimento) {
  frentes.forEach(item => item.addEventListener('toggle', () => {
    if (item.open) frentes.forEach(outro => { if (outro !== item) outro.open = false; });
  }));
} else {
  const fechada = item => {
    const cs = getComputedStyle(item);
    return item.querySelector('summary').offsetHeight + parseFloat(cs.borderTopWidth) + parseFloat(cs.borderBottomWidth);
  };
  const animar = (item, abrir) => {
    const inicio = item.offsetHeight;
    item.style.overflow = 'hidden';   // durante a animação, o texto não vaza
    if (abrir) item.open = true;
    item.classList.toggle('fechando', !abrir);   // o "+" volta junto com o fechamento
    const fim = abrir ? item.offsetHeight : fechada(item);
    item.dataset.animando = '';
    item.animate({ height: [`${inicio}px`, `${fim}px`] }, { duration: 300, easing: 'ease-out' }).onfinish = () => {
      if (!abrir) item.open = false;
      item.classList.remove('fechando');
      item.style.overflow = '';
      delete item.dataset.animando;
    };
  };
  frentes.forEach(item => item.querySelector('summary').addEventListener('click', event => {
    event.preventDefault();
    if ('animando' in item.dataset) return;
    const abrir = !item.open;
    if (abrir) frentes.forEach(outro => { if (outro !== item && outro.open && !('animando' in outro.dataset)) animar(outro, false); });
    animar(item, abrir);
  }));
}

// Carrossel: o conjunto é repetido antes e depois para dar a volta. Anda sozinho, contínuo (75u por segundo;
// para com o mouse em cima), e também pelas pílulas ← → ou arrastando. Era a exceção ao princípio 9
// (processo/contexto/decisoes.md); com reduced-motion, fica parado. Saiu da home em 11/11: sem .carrossel
// na página, este trecho não roda.
const carrossel = document.querySelector('.carrossel');
if (carrossel) {
  const faixa = carrossel.querySelector('.carrossel-faixa');
  const originais = [...faixa.children];
  const clonar = () => originais.map(card => {
    const copia = card.cloneNode(true);
    copia.setAttribute('aria-hidden', 'true');
    if (copia.matches('a')) copia.setAttribute('tabindex', '-1');
    return copia;
  });
  faixa.prepend(...clonar());
  faixa.append(...clonar());

  // Medidas lidas da própria faixa (com fração de pixel, para não acumular desvio a cada passo).
  // A margem da página já está no padding da faixa (style.css): com deslocamento 0 o primeiro card fica na borda comum.
  const esquerda = indice => faixa.children[indice].getBoundingClientRect().left;
  const passo = () => esquerda(1) - esquerda(0);
  const conjunto = () => esquerda(originais.length) - esquerda(0);
  const inicio = () => -conjunto();

  let posicao = inicio(), animandoAte = 0;
  const aplicar = animar => {
    faixa.classList.toggle('animando', animar);
    faixa.style.transform = `translate3d(${posicao}px,0,0)`;
    // Até quando a seta (ou o foco) anima: o movimento contínuo espera esse prazo, sem depender do transitionend.
    if (animar) animandoAte = performance.now() + parseFloat(getComputedStyle(faixa).transitionDuration) * 1000;
  };
  // Mantém a posição perto do conjunto do meio; as cópias são idênticas, então o salto não aparece.
  const normalizar = () => {
    const c = conjunto(), base = inicio();
    const salto = posicao < base - 0.75 * c ? c : posicao > base + 0.5 * c ? -c : 0;
    if (salto) { posicao += salto; aplicar(false); void faixa.offsetWidth; }
    return salto;
  };
  aplicar(false);
  faixa.addEventListener('transitionend', event => { if (event.target === faixa) normalizar(); });

  // Leitor de tela: a cada passo pelas pílulas, o aviso (invisível) diz a peça que ficou na margem.
  const aviso = carrossel.querySelector('[data-posicao]');
  const anunciar = () => {
    if (!aviso) return;
    const total = originais.length, indice = (Math.round(-posicao / passo()) % total + total) % total;
    aviso.textContent = `Peça ${indice + 1} de ${total}: ${originais[indice].querySelector('.t-nome').textContent}`;
  };
  // A faixa pode estar entre dois cards (ela anda sozinha): a seta leva ao card inteiro seguinte ou anterior.
  const mover = direcao => {
    posicao = new DOMMatrixReadOnly(getComputedStyle(faixa).transform).m41;   // para onde a animação estiver
    aplicar(false); normalizar();
    const p = passo(), base = inicio(), atual = (base - posicao) / p;
    posicao = base - (direcao > 0 ? Math.floor(atual + 0.01) + 1 : Math.ceil(atual - 0.01) - 1) * p;
    aplicar(!reduzMovimento);
    if (reduzMovimento) normalizar();
    anunciar();
  };
  carrossel.querySelectorAll('[data-dir]').forEach(botao => botao.addEventListener('click', () => mover(Number(botao.dataset.dir))));

  // Arrastar: segue o dedo ou o mouse e, ao soltar, continua andando de onde parou
  // (com reduced-motion, encaixa no card mais próximo). Um arrasto de mais de 6 px não abre o link do card.
  let inicioX = 0, inicioPos = 0, arrastando = false, moveu = false;
  faixa.addEventListener('pointerdown', event => {
    if (event.button !== 0) return;
    arrastando = true; moveu = false; inicioX = event.clientX;
    posicao = new DOMMatrixReadOnly(getComputedStyle(faixa).transform).m41;   // para onde a animação estiver
    aplicar(false); inicioPos = posicao;
    faixa.classList.add('arrastando');
  });
  addEventListener('pointermove', event => {
    if (!arrastando) return;
    const delta = event.clientX - inicioX;
    if (Math.abs(delta) > 6) moveu = true;
    posicao = inicioPos + delta;
    inicioPos += normalizar();
    aplicar(false);
  });
  const soltar = () => {
    if (!arrastando) return;
    arrastando = false; faixa.classList.remove('arrastando');
    if (reduzMovimento) {
      const p = passo(), base = inicio();
      posicao = Math.round((posicao - base) / p) * p + base;
      aplicar(false); normalizar();
    }
    setTimeout(() => { moveu = false; });   // depois do clique que segue o arrasto
  };
  addEventListener('pointerup', soltar);
  addEventListener('pointercancel', soltar);
  faixa.addEventListener('click', event => { if (moveu) { event.preventDefault(); event.stopPropagation(); } }, true);
  faixa.addEventListener('dragstart', event => event.preventDefault());

  // Teclado: o card que recebe o foco vem para a margem.
  faixa.addEventListener('focusin', event => {
    const item = event.target.closest('.carrossel-item');
    if (!item || !item.matches(':focus-visible')) return;
    posicao = -[...faixa.children].indexOf(item) * passo();
    aplicar(!reduzMovimento);
  });

  // Anda sozinho: contínuo para a esquerda, medido pelo tempo (igual em telas de 60 ou 120 quadros por segundo).
  // 75u por segundo, a velocidade da Instrument em 1440. Para com o mouse em cima, durante o arrasto,
  // enquanto uma seta anima e fora da tela. As medidas ficam guardadas: nada é medido a cada quadro.
  let tamanhoConjunto = 0, velocidade = 0;
  const medir = () => { tamanhoConjunto = conjunto(); velocidade = 75 * originais[0].getBoundingClientRect().width / 306; };
  medir();
  if (!reduzMovimento) {
    let mouseEmCima = false, naTela = true, anterior = 0;
    carrossel.addEventListener('mouseenter', () => { mouseEmCima = true; });
    carrossel.addEventListener('mouseleave', () => { mouseEmCima = false; });
    new IntersectionObserver(([entrada]) => { naTela = entrada.isIntersecting; }).observe(carrossel);
    const andar = agora => {
      const dt = anterior ? Math.min(agora - anterior, 100) / 1000 : 0;
      anterior = agora;
      if (naTela && !mouseEmCima && !arrastando && agora >= animandoAte) {
        posicao -= velocidade * dt;
        if (posicao < -1.75 * tamanhoConjunto) posicao += tamanhoConjunto;   // a mesma volta de normalizar()
        aplicar(false);
      }
      requestAnimationFrame(andar);
    };
    requestAnimationFrame(andar);
  }

  // Mudou a largura da tela: volta ao começo com as medidas novas.
  let largura = innerWidth;
  addEventListener('resize', () => {
    if (innerWidth === largura) return;
    largura = innerWidth; posicao = inicio(); aplicar(false); medir();
  });
}

// Botão "Ver case" que segue o cursor nos cases, centrado nele: o comportamento de antes de 06/12, de volta a pedido do
// Jean ("como era anteriormente", "como estava otimizado antes"), com a forma do botão da Instrument (style.css, seção 13).
// Só com mouse. Enquanto ela está na tela, a seta do mouse some e a pílula fica no lugar dela (07/12, a pedido do Jean:
// as duas juntas, a seta caía em cima do "Ver case"); fora do case, o cursor de sempre volta.
// É a exceção ao "sem cursor decorativo" (processo/contexto/decisoes.md).
if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
  const casos = 'a.carrossel-item, a.work-card, a.projeto';
  const pilula = document.createElement('span');
  pilula.className = 'pilula-cursor t-rotulo';
  pilula.setAttribute('aria-hidden', 'true');
  pilula.innerHTML = 'Ver case <svg class="arrow-icon" aria-hidden="true" focusable="false" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"><path d="M3.33333 8H12.6667"/><path d="M8 3.33334L12.6667 8L8 12.6667"/></svg>';
  document.body.append(pilula);
  let x = 0, y = 0, pedido = 0;
  const posicionar = () => { pedido = 0; pilula.style.translate = `${x}px ${y}px`; };
  // Mostra ou esconde a pílula e, junto, a seta do mouse sobre os cases (style.css, seção 13: .pilula-na-tela).
  const mostrar = sim => {
    if (sim && !pilula.classList.contains('visivel')) posicionar();
    pilula.classList.toggle('visivel', sim);
    document.documentElement.classList.toggle('pilula-na-tela', sim);
  };
  addEventListener('pointermove', event => {
    x = event.clientX; y = event.clientY;
    if (!pedido) pedido = requestAnimationFrame(posicionar);
    // Ao voltar de um case, o mouse já pode estar sobre outro, e o navegador não avisa a entrada: o movimento acende.
    if (event.pointerType === 'mouse') mostrar(!!event.target.closest?.(casos));
  }, { passive: true });
  // Na rolagem sem mexer o mouse, ela fica com o cursor, e o navegador avisa quando um case entra ou sai de baixo dele.
  document.querySelectorAll(casos).forEach(caso => {
    caso.addEventListener('pointerenter', event => {
      if (event.pointerType !== 'mouse') return;
      x = event.clientX; y = event.clientY;
      mostrar(true);
    });
    caso.addEventListener('pointerleave', () => mostrar(false));
  });
  // Ao abrir um case, ela sai na hora, sem animar: não vai junto na troca de página (o fade de 0,33 s) nem fica presa
  // na tela quando se volta (o navegador guarda a página como estava).
  const esconder = () => {
    pilula.style.transition = 'none';
    mostrar(false);
    pilula.getBoundingClientRect();
    pilula.style.transition = '';
  };
  addEventListener('pageswap', esconder);
  addEventListener('pagehide', esconder);
  addEventListener('pageshow', esconder);
}

// Movimento de entrada (medido na Instrument; identidade: só na entrada, uma vez, curto).
// Palavras dos títulos sobem uma a uma; rótulos aparecem; cards sobem ao rolar. Dispara uma vez, quando o topo
// do bloco passa de 85% da altura da tela (margem de −15% embaixo, como na Instrument).
if (!reduzMovimento && 'IntersectionObserver' in window) {
  document.documentElement.classList.add('anima');
  // Separa as palavras sem desfazer itálicos e quebras de linha.
  document.querySelectorAll('[data-palavras]').forEach(bloco => {
    let i = 0;
    const percorrer = no => {
      [...no.childNodes].forEach(filho => {
        if (filho.nodeType === 3) {
          const frag = document.createDocumentFragment();
          filho.textContent.split(/(\s+)/).forEach(parte => {
            if (!parte) return;
            if (/^\s+$/.test(parte)) { frag.append(parte); return; }
            const span = document.createElement('span');
            span.className = 'palavra'; span.style.setProperty('--i', i++); span.textContent = parte;
            frag.append(span);
          });
          filho.replaceWith(frag);
        } else if (filho.nodeType === 1 && filho.tagName !== 'BR') percorrer(filho);
      });
    };
    percorrer(bloco);
  });
  const observar = new IntersectionObserver(entradas => entradas.forEach(entrada => {
    if (entrada.isIntersecting) { entrada.target.classList.add('visivel'); observar.unobserve(entrada.target); }
  }), { threshold: 0, rootMargin: '0px 0px -15% 0px' });
  const animados = [...document.querySelectorAll('[data-aparecer], [data-subir], [data-palavras], .abertura')];
  animados.forEach(el => observar.observe(el));
  // Garantia: se o observador atrasar (aba em segundo plano, navegador antigo), a posição na rolagem revela;
  // no fim da página, revela também o que ficou abaixo da linha, para nada continuar escondido.
  const conferir = () => {
    const noFim = scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
    const limite = noFim ? Infinity : innerHeight * 0.85;
    animados.forEach(el => { if (!el.classList.contains('visivel') && el.getBoundingClientRect().top < limite) el.classList.add('visivel'); });
  };
  addEventListener('scroll', conferir, { passive: true });
  addEventListener('load', conferir);
  setTimeout(conferir, 1200);
}

const ano = document.querySelector('[data-ano]');
if (ano) ano.textContent = new Date().getFullYear();
