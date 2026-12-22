// La portada: una demostración, la ruta de estudio y el catálogo entero.

import { h, icono } from '../ui/dom.js';
import { encabezado, direccion, buscador } from '../ui/encabezado.js';
import { secuencia } from '../ui/muestra.js';
import { leer } from '../ui/preferencias.js';
import { FAMILIAS, todas, fichaDe } from '../estructuras/catalogo.js';
import { RUTA, COMPARACIONES, NECESIDADES } from '../estructuras/rutas.js';
import { NIVELES } from '../textos-comunes.js';

const progreso = leer('progreso', {});
const lista = existe => (existe && !existe.pendiente ? existe : null);
const visible = id => lista(fichaDe(id));

// ---- La demostración ----------------------------------------------------------

const nodos = () => {
	const c = { id: 'n3', v: 9, sig: null };
	const a = { id: 'n1', v: 4, sig: c };
	return { a, c, b: { id: 'n2', v: 7, sig: null } };
};

function pasoLista(preparar, suelto) {
	return l => {
		const { a, b, c } = nodos();
		preparar(a, b, c);
		l.lista(suelto === false ? [a, b, c] : [a, c], { sueltos: suelto ? [{ nodo: b, junto: c }] : [] });
		l.puntero('cabeza', 'n1', { fijo: true });
	};
}

const demostracion = [
	{ frase: 'Una lista con dos nodos. Cada uno guarda un valor y una flecha hacia el siguiente.', dibujar: pasoLista(() => {}), marcas: {} },
	{ frase: 'Queremos meter un 7 entre ellos. Primero se crea su nodo, que aún no señala a nadie.', dibujar: pasoLista(() => {}, true), marcas: { nuevo: ['n2'] } },
	{ frase: 'El 7 señala al 9. La lista sigue intacta: nadie señala todavía al 7.', dibujar: pasoLista((a, b, c) => { b.sig = c; }, true), marcas: { nuevo: ['n2'], activo: ['n2.sig'] } },
	{ frase: 'Y ahora el 4 señala al 7. Con eso ya está dentro, y nadie ha tenido que moverse.', dibujar: pasoLista((a, b, c) => { b.sig = c; a.sig = b; }, false), marcas: { nuevo: ['n2'], activo: ['n1.sig'] } }
];

// ---- La ruta: una lista enlazada de verdad --------------------------------------

function ruta() {
	const paradas = RUTA.flatMap(t => t.paradas).filter(visible);
	const aqui = paradas.find(id => !progreso[id]?.visto) || null;
	const hechas = paradas.filter(id => progreso[id]?.visto).length;
	return h('section.ruta', { id: 'ruta', 'aria-labelledby': 'titulo-ruta' },
		h('div.cabecera-seccion', {}, h('h2', { id: 'titulo-ruta' }, 'Por dónde empezar'),
			h('p', {}, 'La ruta también es una lista enlazada: cada parada señala a la siguiente. ', hechas > 0 && `Llevas ${hechas} de ${paradas.length}.`)),
		RUTA.map(tramo => {
			const suyas = tramo.paradas.map(visible).filter(Boolean);
			return suyas.length > 0 && h('div.tramo', {}, h('h3', {}, tramo.titulo), h('ol.cadena', {}, suyas.map(e => {
				const estado = progreso[e.id]?.visto ? '.hecha' : e.id === aqui ? '.aqui' : '';
				return h(`li.eslabon${estado}`, {},
					e.id === aqui && h('span.puntero-aqui', { 'aria-hidden': 'true' }, hechas ? 'sigue aquí' : 'empieza aquí'),
					h('a', { href: direccion(e.id), 'aria-current': e.id === aqui ? 'step' : undefined }, h('span.dato', {}, e.titulo), h('span.enlace', { 'aria-hidden': 'true' })));
			})));
		}));
}

// ---- El catálogo: casillas contiguas, como un arreglo ----------------------------

function catalogo() {
	const filtros = h('div.filtros', { role: 'radiogroup', 'aria-label': 'Dificultad' }, [['0', 'Todas'], ...Object.entries(NIVELES)].map(([n, t]) =>
		h('button.variante', { type: 'button', role: 'radio', 'aria-checked': String(n === '0'), onclick: e => filtrar(n, e.currentTarget) }, t)));
	const familias = FAMILIAS.map(f => ({ ...f, visibles: f.estructuras.filter(e => !e.pendiente) })).filter(f => f.visibles.length > 0);
	const secciones = familias.map(f => h('section.familia', { id: f.id, 'aria-labelledby': `f-${f.id}` },
		h('div.familia-titulo', {}, h('h3', { id: `f-${f.id}` }, f.titulo), h('p', {}, f.resumen)),
		h('ul.casillas', {}, f.visibles.map(e => h(`li${progreso[e.id]?.visto ? '.vista' : ''}`, { 'data-nivel': e.nivel }, h('a', { href: direccion(e.id) },
			h('strong', {}, e.titulo), h('span.que-es', {}, e.resumen), h(`span.nivel.nivel-${e.nivel}`, {}, NIVELES[e.nivel], progreso[e.id]?.visto && [icono('visto'), h('span.oculto', {}, 'Ya la has visto')])))))));
	function filtrar(n, boton) {
		[...filtros.children].forEach(b => b.setAttribute('aria-checked', String(b === boton)));
		secciones.forEach(s => {
			let quedan = 0;
			s.querySelectorAll('li[data-nivel]').forEach(li => {
				li.hidden = n !== '0' && li.dataset.nivel !== n;
				quedan += li.hidden ? 0 : 1;
			});
			s.hidden = quedan === 0;
		});
	}
	return h('section.catalogo', { id: 'catalogo', 'aria-labelledby': 'titulo-catalogo' },
		h('div.cabecera-seccion', {}, h('h2', { id: 'titulo-catalogo' }, `Las ${todas().length} estructuras`), filtros),
		h('nav.indice', { 'aria-label': 'Familias' }, familias.map(f => h('a', { href: `#${f.id}` }, f.titulo))),
		secciones);
}

function necesidades() {
	const filas = NECESIDADES.map(([que, ids]) => [que, ids.map(visible).filter(Boolean)]).filter(([, e]) => e.length > 0);
	return h('section.necesidades', { 'aria-labelledby': 'titulo-necesidades' }, h('div.cabecera-seccion', {}, h('h2', { id: 'titulo-necesidades' }, '¿Cuál me conviene?')),
		h('dl', {}, filas.map(([que, estructuras]) => h('div', {}, h('dt', {}, que), h('dd', {}, estructuras.map(e => h('a', { href: direccion(e.id) }, e.titulo)))))));
}

function comparaciones() {
	const posibles = COMPARACIONES.filter(c => visible(c.a.split('.')[0]) && visible(c.b.split('.')[0]));
	return posibles.length > 0 && h('section.comparaciones', { 'aria-labelledby': 'titulo-comparar' },
		h('div.cabecera-seccion', {}, h('h2', { id: 'titulo-comparar' }, 'Dos a la vez'), h('p', {}, 'Las mismas operaciones en las dos, y a mirar la diferencia.')),
		h('ul', {}, posibles.map(c => h('li', {}, h('a', { href: `comparar.html?a=${c.a}&b=${c.b}` }, icono('comparar'), c.texto)))));
}

document.body.append(encabezado(), h('main.portada', {},
	h('section.entrada', {},
		h('div.entrada-texto', {},
			h('h1', {}, 'Las estructuras de datos se entienden viéndolas cambiar'),
			h('p', {}, 'Elige una, haz operaciones y avanza a tu ritmo. Cada paso te dice qué ha cambiado y por qué. Sin una línea de código.'),
			buscador({ grande: true }),
			h('p.entrada-enlaces', {}, h('a', { href: '#ruta' }, 'Empezar por el principio'), h('a', { href: '#catalogo' }, 'Ver todas'), h('a', { href: 'guia.html' }, 'Cómo leer los dibujos'))),
		secuencia(demostracion)),
	ruta(), catalogo(), necesidades(), comparaciones()),
h('footer.pie', {}, h('p', {}, 'Proyecto libre, con licencia MIT. La primera versión nació sobre el motor de ', h('a', { href: 'https://www.cs.usfca.edu/~galles/visualization/' }, 'David Galles (USF)'), '. ',
	h('a', { href: 'https://github.com/Duranishhh/estructuras-de-datos-paso-a-paso' }, 'Código en GitHub'), '.')));
// En el móvil, cada tramo se desliza: se deja a la vista la parada que toca.
const parada = document.querySelector('.eslabon.aqui');
if (parada) {
	parada.parentElement.scrollLeft = parada.offsetLeft - parada.parentElement.offsetLeft - 60;
}
document.documentElement.dataset.listo = 'si';
if (location.hash) {
	document.getElementById(location.hash.slice(1))?.scrollIntoView();
}
