// Cómo leer los dibujos: las piezas y los estados que se repiten en todo el sitio.

import { h } from '../ui/dom.js';
import { encabezado, direccion } from '../ui/encabezado.js';
import { muestra } from '../ui/muestra.js';

const d = (id, v) => ({ id, v });
const nodo = (id, v, sig = null, ant = null) => ({ id, v, sig, ant });

const PIEZAS = [
	['Casilla', 'Un hueco de memoria con posición fija. Pegada a otras forma un arreglo. El número pequeño es su posición, no su valor.', l => l.fila('a', [d('d1', 12), d('d2', 7), null, null])],
	['Valor', 'Lo que se guarda. Puede cambiar de casilla, y entonces se ve viajar.', l => l.fila('a', [d('d1', 12), d('d2', 7), d('d3', 25)]), { activo: ['d2'] }],
	['Nodo con enlace', 'Dos partes: el valor y un punto del que sale la flecha. Va suelto porque puede estar en cualquier sitio de la memoria.', l => {
		const b = nodo('n2', 9);
		l.lista([nodo('n1', 4, b), b]);
	}],
	['Nulo', 'Una diagonal en lugar del punto: aquí no hay nadie después.', l => l.lista([nodo('n1', 9)])],
	['Puntero con nombre', 'Relleno si pertenece a la estructura (cabeza, cima, raíz). Solo el contorno si se usa durante la operación.', l => {
		const b = nodo('n2', 9);
		l.lista([nodo('n1', 4, b), b]);
		l.puntero('cabeza', 'n1', { fijo: true });
		l.puntero('actual', 'n2');
	}],
	['Árbol', 'Cada nodo cuelga de su padre. Izquierda y derecha importan: un hijo único se dibuja en su lado.', l => l.arbol({ id: 'n1', v: 8, izq: { id: 'n2', v: 3, izq: null, der: { id: 'n4', v: 6 } }, der: { id: 'n3', v: 10 } })],
	['Nodo de varias claves', 'Una cápsula con ranuras. Las discontinuas están libres.', l => l.arbolMulti({ id: 'n1', claves: [d('d1', 20), d('d2', 40)], hijos: [] }, { capacidad: 3 })],
	['Grafo', 'Círculos unidos por líneas. Con punta de flecha, solo se puede ir en ese sentido. El número sobre la línea es lo que cuesta.', l => l.grafo([{ id: 'A', x: -90, y: 0, texto: 'A' }, { id: 'B', x: 0, y: -45, texto: 'B' }, { id: 'C', x: 90, y: 0, texto: 'C' }], [{ id: 'e1', de: 'A', a: 'B', peso: 4 }, { id: 'e2', de: 'B', a: 'C', peso: 1 }, { id: 'e3', de: 'A', a: 'C', peso: 7 }], { dirigido: true })]
];

const ESTADOS = [
	['activo', 'Aquí estamos', 'Lo que se mira o acaba de cambiar en este paso.'],
	['comparando', 'Comparando', 'Se está decidiendo algo con estos valores.'],
	['nuevo', 'Nuevo', 'Acaba de llegar.'],
	['encontrado', 'Encontrado', 'Es lo que se buscaba, o ya está en su sitio definitivo.'],
	['borrar', 'A punto de borrarse', 'En el siguiente paso desaparece.'],
	['frontera', 'En espera', 'Ya se conoce, pero aún no le ha llegado el turno.'],
	['visitado', 'Visitado', 'Ya se ha terminado con él.'],
	['descartado', 'Descartado', 'Se sabe que no es, y no hace falta mirarlo.'],
	['error', 'Rompe una regla', 'Aquí está el problema.']
];

const TECLAS = [['→', 'Paso siguiente'], ['←', 'Paso anterior'], ['Espacio', 'Reproducir o pausar'], ['Inicio', 'Primer paso'], ['Fin', 'Último paso'], ['Enter', 'Ejecutar con el valor escrito'], ['+ y −', 'Acercar y alejar'], ['0', 'Encajar en la vista'], ['/', 'Buscar una estructura']];

document.body.append(encabezado(), h('main.guia', {},
	h('h1', {}, 'Cómo leer los dibujos'),
	h('p.guia-entrada', {}, 'Todas las estructuras usan las mismas piezas y los mismos colores. Con estos dos minutos se entienden las demás.'),
	h('section', {}, h('h2', {}, 'Las piezas'), h('ul.guia-piezas', {}, PIEZAS.map(([titulo, texto, dibujar, marcas]) =>
		h('li', {}, muestra(dibujar, marcas, { descripcion: titulo, alto: 168 }), h('h3', {}, titulo), h('p', {}, texto))))),
	h('section', {}, h('h2', {}, 'Los estados'), h('p', {}, 'El relleno de una pieza es su dato; el anillo dice qué le pasa. Cada anillo tiene su color y también su trazo, para que se distinga sin depender del color.'),
		h('ul.guia-estados', {}, ESTADOS.map(([estado, titulo, texto]) =>
			h('li', {}, muestra(l => l.nodo('n', 0, 0, { texto: 42 }), { [estado]: ['n'] }, { descripcion: titulo, alto: 92 }), h('div', {}, h('h3', {}, titulo), h('p', {}, texto)))))),
	h('section', {}, h('h2', {}, 'Sacarle partido'), h('ul.guia-consejos', {},
		h('li', {}, h('strong', {}, 'Activa «Predecir». '), 'Antes de cada decisión te pregunta qué va a pasar. Cuesta un poco más y se aprende mucho más que mirando.'),
		h('li', {}, h('strong', {}, 'Mira las reglas. '), 'Cada estructura promete unas pocas cosas. En el panel ves cuándo se rompen por un momento y cuándo vuelven a cumplirse.'),
		h('li', {}, h('strong', {}, 'Vuelve atrás. '), 'Se puede retroceder paso a paso o saltar a cualquier operación anterior.'),
		h('li', {}, h('strong', {}, 'Toca los dibujos. '), 'Al tocar un nodo, su valor pasa al campo. Los grafos se pueden recolocar arrastrando.'),
		h('li', {}, h('strong', {}, 'Comparte un punto exacto. '), 'El botón del enlace copia una dirección que repite tus operaciones.'))),
	h('section', {}, h('h2', {}, 'Teclado'), h('dl.guia-teclas', {}, TECLAS.map(([tecla, que]) => h('div', {}, h('dt', {}, h('kbd', {}, tecla)), h('dd', {}, que))))),
	h('p.guia-salida', {}, h('a.boton.principal', { href: direccion('memoria') }, 'Empezar por la memoria y los punteros'), h('a.boton', { href: './#catalogo' }, 'Ver todas las estructuras'))));
document.documentElement.dataset.listo = 'si';
