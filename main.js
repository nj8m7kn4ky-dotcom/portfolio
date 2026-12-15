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

// Cabeçalho: a conta. Em cada grupo de botões, uma forma cheia na tinta, 1 px maior que a forma do botão de cada lado.
// Ela é a mesma em todas as páginas e não fica parada em botão nenhum: com o mouse, ou com o foco do teclado, desliza
// até o botão (0,3 s, easeOutQuad) ou, se estava escondida, surge no lugar (0,3 s, linear); a do outro grupo some no
// mesmo tempo. Ao sair, 50 ms depois, ela some. Com reduced-motion, sem deslizar (style.css). Só entra onde o cabeçalho
// tem as formas (.nav-forma); sem elas, a página fica sem a conta, e sem erro. O aria-current dos links segue no HTML,
// para o leitor de tela dizer a página atual.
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

// Pílula "Ver case" que segue o cursor sobre os cases, centrada nele (a forma, em style.css, seção 13). Só com mouse.
// Enquanto ela está na tela, a seta do mouse some e a pílula fica no lugar dela; fora do case, o cursor de sempre volta.
// É a exceção ao "sem cursor decorativo" (processo/contexto/decisoes.md).
if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
  const casos = 'a.work-card';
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

// Movimento de entrada: só na entrada, uma vez, curto. Palavras dos títulos sobem uma a uma; rótulos aparecem; cards
// sobem ao rolar. Dispara uma vez, quando o topo do bloco passa de 85% da altura da tela (margem de −15% embaixo).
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

// A coluna do case, que flutua (style.css, seção 29; a Koto, escolhida em 14/12). Só com a rolagem de quem lê:
// 1) a parte em leitura: entre as que têm o rótulo acima da linha de 40% da altura da tela, a última cujo bloco (o
//    elemento do rótulo) cruza essa linha; se nenhum cruza (o vão entre os blocos), a do bloco que terminou por último
//    (antes da primeira, a primeira). Assim, onde o Papel fica ao lado de outra parte (os Painéis, os Anúncios), cada
//    uma acende enquanto está na linha, e o vão depois do bloco fica com a parte que acabou de ser lida. Fica na
//    tinta, com o ponto (nas três listas) e no botão da barra;
// 2) abaixo de 1024, a barra sobe do pé da tela quando o sumário da cabeça sai da tela e desce se ele voltar; o botão
//    abre e fecha a lista das partes, e escolher uma parte fecha a lista.
const indices = [...document.querySelectorAll('.case-indice, .case-barra .sumario')];
if (indices.length) {
  const links = [...indices[0].querySelectorAll('a')];
  const alvos = links.map(link => document.querySelector(link.getAttribute('href')));
  const barra = document.querySelector('.case-barra');
  const botao = barra && barra.querySelector('.case-barra-botao');
  const lista = barra && barra.querySelector('.sumario');
  const cabeca = document.querySelector('.e-abertura .sumario');
  let atual = -1;
  const marcar = () => {
    const linha = innerHeight * 0.4;
    let i = 0, dentro = -1, fim = -Infinity;
    alvos.forEach((alvo, n) => {
      if (!alvo || alvo.getBoundingClientRect().top >= linha) return;
      const pe = alvo.parentElement.getBoundingClientRect().bottom;
      if (pe > linha) dentro = n;
      if (pe >= fim) { fim = pe; i = n; }
    });
    if (dentro >= 0) i = dentro;
    if (i !== atual) {
      indices.forEach(indice => indice.querySelectorAll('a').forEach((link, n) => {
        if (n === i) link.setAttribute('aria-current', 'location'); else link.removeAttribute('aria-current');
      }));
      if (botao) botao.textContent = links[i].textContent.replace(/\s+/g, ' ').trim();
      atual = i;
    }
    if (barra && cabeca) barra.classList.toggle('visivel', cabeca.getBoundingClientRect().bottom < 0);
  };
  if (botao && lista) {
    botao.addEventListener('click', () => {
      const abrir = botao.getAttribute('aria-expanded') !== 'true';
      botao.setAttribute('aria-expanded', String(abrir));
      lista.hidden = !abrir;
    });
    lista.querySelectorAll('a').forEach(link => link.addEventListener('click', () => { botao.setAttribute('aria-expanded', 'false'); lista.hidden = true; }));
  }
  addEventListener('scroll', marcar, { passive: true });
  addEventListener('resize', marcar);
  marcar();
}

const ano = document.querySelector('[data-ano]');
if (ano) ano.textContent = new Date().getFullYear();
