import { definir, numero, opcion, posicion } from '../../../nucleo/definir.js';
import { MemoriaDinamica, MemoriaEstatica, BYTES, NOMBRES, NULO } from './modelo.js';
import { vistasNodos, vistasBloque } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const dato = () => numero('valor', 'Dato', { min: -99, max: 999 });
const puntero = titulo => opcion('puntero', titulo, NOMBRES.map(p => [p, p]));
// Rótulos cortos: en el desplegable solo caben unas doce letras.
const destino = opcion('destino', 'Copiar en él', [
	...NOMBRES.map(p => [p, `lo de ${p}`]), ...NOMBRES.map(p => [`${p}.sig`, `enlace de ${p}`]), [NULO, NULO]
]);

const reservar = (valor, p) => ['reservar', { valor, puntero: p }];
const redirigir = (p, d) => ['redirigir', { puntero: p, destino: d }];
const enlazar = (p, d) => ['enlazar', { puntero: p, destino: d }];
const seguir = p => ['seguir', { puntero: p }];
const liberar = p => ['liberar', { puntero: p }];
const anadir = (...valores) => valores.map(valor => ['anadir', { valor }]);

const dosUnidos = [reservar(5, 'p'), reservar(8, 'q'), enlazar('p', 'q'), redirigir('q', NULO)];
const tresUnidos = [reservar(5, 'p'), reservar(8, 'q'), enlazar('p', 'q'), reservar(12, 'r'), enlazar('q', 'r'), redirigir('q', NULO), redirigir('r', NULO)];

/** Los datos por los que se pasa saliendo de un puntero. */
function camino(m, nombre) {
	const vistos = [];
	for (let n = m.destino(m.punteros[nombre]); n && !vistos.includes(n); n = m.destino(n.sig)) {
		vistos.push(n);
	}
	return vistos.map(n => n.v);
}

export default definir({
	id: 'memoria',
	textos,
	guia,
	leyenda: { error: 'Perdido o colgante', comparando: 'Adonde lleva', visitado: 'Ya hemos pasado por aquí' },
	variantes: {
		dinamica: {
			titulo: 'Nodos sueltos',
			resumen: 'Memoria dinámica: cada nodo se pide y se devuelve por separado, y unos llevan a otros con enlaces.',
			modelo: MemoriaDinamica,
			dibujar: vistasNodos.ancha.dibujar,
			vistas: vistasNodos,
			vistaMovil: 'estrecha',
			estados: ['activo', 'comparando', 'nuevo', 'borrar', 'visitado', 'error'],
			contadores: { liberados: 'Nodos liberados' },
			operaciones: {
				explicar: { titulo: '¿Qué estoy viendo?', ayuda: 'Explica el dibujo pieza a pieza', frecuencia: 2 },
				reservar: { titulo: 'Reservar un nodo', principal: true, campos: [dato(), puntero('Guardar su dirección en')], ayuda: 'Pide dos casillas para un nodo nuevo.' },
				enlazar: { titulo: 'Enlazar', campos: [puntero('Cambiar el enlace del nodo de'), destino], ayuda: 'Hace que un nodo lleve a otro. «Lo de q» es la dirección que guarda q; «enlace de q», la que guarda su nodo.' },
				redirigir: { titulo: 'Redirigir', campos: [puntero('Cambiar el puntero'), destino], ayuda: 'Hace que un puntero lleve a otro sitio. «Lo de q» es la dirección que guarda q; «enlace de q», la que guarda su nodo.' },
				seguir: { titulo: 'Seguir las flechas', campos: [puntero('Salir de')], ayuda: 'Va de nodo en nodo hasta el final.' },
				liberar: { titulo: 'Liberar', campos: [puntero('El nodo de')], ayuda: 'Devuelve las casillas del nodo.' },
				recoger: { titulo: 'Recoger lo perdido', ayuda: 'Busca los nodos a los que ya no se llega y los libera', frecuencia: 2 },
				vaciar: { titulo: 'Empezar de cero' }
			},
			costes: [
				{ operacion: 'Reservar, enlazar o liberar un nodo', medio: '1', peor: '1', porque: 'Se escriben una o dos casillas, haya los nodos que haya.' },
				{ operacion: 'Llegar a un nodo', mejor: '1', medio: 'n', peor: 'n', porque: 'Hay que salir de un puntero y pasar por todos los de antes. Si el puntero lleva directo a él, basta un salto.' }
			],
			memoria: 'solo la de los nodos que hay, más una casilla para el enlace de cada uno.',
			reglas: [
				{
					texto: 'Cada nodo tiene dos casillas seguidas para él solo.',
					revisar: m => {
						const mal = m.nodos.filter(n => m.libres.includes(n.hueco) || m.nodos.some(o => o !== n && o.hueco === n.hueco));
						return mal.length === 0 || mal;
					}
				},
				{
					texto: 'Todo enlace guarda una dirección o es nulo: nunca queda sin rellenar.',
					revisar: m => {
						const mal = m.nodos.filter(n => !n.sig);
						return mal.length === 0 || mal;
					}
				}
			],
			escenarios: [
				{ titulo: 'Qué es cada cosa', texto: 'Casillas, direcciones, nodos, enlaces y punteros, uno a uno.', preparar: dosUnidos, mostrar: [['explicar', {}], seguir('p')], muestra: ['explicar.direccion', 'explicar.enlace', 'explicar.puntero', 'seguir.salta'] },
				{ titulo: 'Crear un nodo y enlazarlo', texto: 'Se pide sitio, se escribe y otro nodo guarda su dirección.', preparar: [reservar(5, 'p')], mostrar: [reservar(8, 'q'), enlazar('p', 'q')], muestra: ['reservar.sitio', 'reservar.apunta', 'enlazar.nodo'] },
				{ titulo: 'Un nodo perdido', texto: 'El único puntero que llevaba a él se va a otro sitio.', preparar: [reservar(5, 'p'), reservar(8, 'q')], mostrar: [redirigir('p', 'q'), ['recoger', {}]], muestra: ['redirigir.puntero', 'perdido.uno', 'recoger.barre'] },
				{ titulo: 'Un puntero colgante', texto: 'Se libera un nodo que otro sigue señalando, y el sitio cambia de dueño.', preparar: [reservar(5, 'p'), redirigir('q', 'p')], mostrar: [liberar('p'), reservar(9, 'r'), seguir('q')], muestra: ['liberar.libres', 'liberar.cuelgan', 'llegar.ajeno'] },
				{ titulo: 'Meter uno en medio', texto: 'Primero el enlace del nuevo; después, el del anterior.', preparar: [...dosUnidos, reservar(7, 'q')], mostrar: [enlazar('q', 'p.sig'), enlazar('p', 'q'), seguir('p')], muestra: ['enlazar.nodo', 'seguir.fin'] },
				{ titulo: 'El mismo cambio, al revés', texto: 'Si se empieza por el enlace equivocado, se pierde todo lo que venía detrás.', preparar: [...tresUnidos, reservar(7, 'q')], mostrar: [enlazar('p', 'q')], muestra: ['enlazar.llega', 'perdido.varios'] }
			],
			retos: [
				{
					titulo: 'Un hueco en la cadena', texto: 'Desde p se pasa por 5 y por 9. Consigue que se pase por 5, 7 y 9 sin perder ningún nodo.',
					preparar: [reservar(5, 'p'), reservar(9, 'q'), enlazar('p', 'q'), redirigir('q', NULO)], limite: 3,
					pista: 'Antes de tocar el enlace de 5, copia lo que guarda en el enlace del nodo nuevo.',
					solucion: [reservar(7, 'q'), enlazar('q', 'p.sig'), enlazar('p', 'q')],
					logrado: ({ modelo }) => camino(modelo, 'p').join() === '5,7,9' && modelo.perdidos().length === 0
				},
				{
					titulo: 'Dejarlo todo limpio', texto: 'Libera los dos nodos sin perder ninguno y acaba con los tres punteros nulos.', preparar: dosUnidos, limite: 6,
					pista: 'Si liberas primero el 5, su enlace ya no sirve. Guarda antes en otro puntero cómo llegar al 8.',
					solucion: [redirigir('q', 'p.sig'), liberar('p'), redirigir('p', NULO), liberar('q'), redirigir('q', NULO)],
					logrado: ({ modelo, claves }) => modelo.nodos.length === 0 && !claves.some(c => c.startsWith('perdido.')) && !claves.includes('vaciar') && NOMBRES.every(p => modelo.punteros[p].v === NULO)
				}
			],
			casosLimite: [
				[['explicar', {}], seguir('p'), liberar('q'), enlazar('p', 'q'), redirigir('p', 'q.sig'), redirigir('p', NULO), ['recoger', {}]],
				[...[1, 2, 3, 4, 5].map(v => reservar(v, 'p')), reservar(6, 'q'), ['recoger', {}], reservar(6, 'q')],
				[reservar(1, 'p'), ...[2, 3, 4, 5].flatMap(v => [reservar(v, 'q'), enlazar('q', 'p'), redirigir('p', 'q')]), reservar(6, 'r'), seguir('p')],
				[reservar(5, 'p'), reservar(8, 'q'), enlazar('p', 'q'), enlazar('p', 'p'), seguir('p'), enlazar('p', NULO), redirigir('p', 'q')],
				[reservar(5, 'p'), redirigir('q', 'p'), reservar(8, 'r'), liberar('p'), redirigir('r', 'q'), redirigir('r', 'p'), redirigir('p', NULO), liberar('q')],
				[reservar(5, 'p'), enlazar('p', 'p'), seguir('p'), liberar('p'), liberar('p'), redirigir('q', 'p'), reservar(5, 'r'), liberar('p')],
				[reservar(5, 'p'), reservar(8, 'q'), enlazar('p', 'q'), enlazar('q', 'p'), seguir('p'), redirigir('p', NULO), redirigir('q', NULO), ['explicar', {}], ['recoger', {}]],
				[...tresUnidos, redirigir('q', 'p'), redirigir('p', 'p.sig'), redirigir('q', 'p.sig')],
				[...dosUnidos, redirigir('q', 'p.sig'), liberar('q'), seguir('p'), reservar(6, 'r'), seguir('p')]
			]
		},
		estatica: {
			titulo: 'Un bloque seguido',
			resumen: 'Memoria estática: todas las casillas se reservan juntas y de una vez, y ya no cambian de número.',
			modelo: MemoriaEstatica,
			dibujar: vistasBloque.ancha.dibujar,
			vistas: vistasBloque,
			vistaMovil: 'estrecha',
			estados: ['activo', 'nuevo', 'encontrado', 'error'],
			leyenda: { error: 'De otro: no se puede usar' },
			parametros: { casillas: { titulo: 'Casillas del bloque', min: 3, max: 8, inicial: 5 } },
			operaciones: {
				explicar: { titulo: '¿Qué estoy viendo?', ayuda: 'Explica el dibujo pieza a pieza', frecuencia: 2 },
				anadir: { titulo: 'Añadir', principal: true, campos: [dato()], ayuda: 'Guarda el dato en la primera casilla sin usar' },
				guardar: { titulo: 'Guardar en…', campos: [dato(), posicion(m => m.datos.length - 1)], ayuda: 'Escribe el dato en la posición que elijas.' },
				leer: { titulo: 'Leer', campos: [posicion(m => m.datos.length - 1)], ayuda: 'Va directo a una posición.' },
				vaciar: { titulo: 'Vaciar' }
			},
			costes: [
				{ operacion: 'Leer o guardar en una posición', medio: '1', peor: '1', porque: 'La dirección se calcula. No se pasa por las demás.' },
				{ operacion: 'Crecer cuando está lleno', medio: 'n', peor: 'n', porque: 'Hay que pedir otro bloque mayor y copiarlo todo.' }
			],
			memoria: 'la de todas las casillas del bloque, se usen o no. A cambio, ni un enlace.',
			reglas: [
				{
					texto: 'Cada posición está 4 bytes más allá de la anterior.',
					revisar: m => m.datos.every((_, i) => i === 0 || m.direccion(i) === m.direccion(i - 1) + BYTES)
				},
				{ texto: 'El puntero bloque guarda siempre dónde empieza la posición 0.', revisar: m => m.enlace.v === m.direccion(0) }
			],
			escenarios: [
				{ titulo: 'Un bloque de casillas', texto: 'Qué es, qué hay que recordar y cómo se llega a una posición.', preparar: anadir(4, 15, 23), mostrar: [['explicar', {}], ['leer', { posicion: 2 }]], muestra: ['bloque.seguidas', 'bloque.recuerda', 'calcular.cuenta', 'leer.dato'] },
				{ titulo: 'Un salto y ya está', texto: 'Se calcula la dirección, sin pasar por las de antes.', parametros: { casillas: 8 }, preparar: anadir(7, 3, 18, 42, 11, 26), mostrar: [['leer', { posicion: 5 }]], muestra: ['calcular.cuenta', 'leer.dato'] },
				{ titulo: 'No puede crecer', texto: 'La casilla de al lado ya es de otro.', parametros: { casillas: 4 }, preparar: anadir(6, 2, 9), mostrar: anadir(14, 30), muestra: ['anadir.entra', 'anadir.lleno'] },
				{ titulo: 'Reservadas y sin usar', texto: 'Lo que no se usa también ocupa.', parametros: { casillas: 8 }, preparar: anadir(5), mostrar: [['guardar', { valor: 21, posicion: 4 }], ['leer', { posicion: 6 }]], muestra: ['guardar.escribe', 'leer.vacia'] }
			],
			retos: [
				{
					titulo: 'Apunta a la 120', texto: 'Guarda un 7 justo en la dirección 120, a la primera.', limite: 1, pista: 'El bloque empieza en la 108. Cuenta de 4 en 4 cuántas casillas hay que saltar.',
					solucion: [['guardar', { valor: 7, posicion: 3 }]], logrado: ({ modelo }) => modelo.datos[3]?.v === 7
				}
			],
			casosLimite: [
				[['leer', { posicion: 0 }], ['guardar', { valor: 3, posicion: 0 }], ['guardar', { valor: 4, posicion: 0 }], ['vaciar', {}], ['explicar', {}]],
				anadir(1, 2, 3, 4, 5, 6)
			]
		}
	}
});
