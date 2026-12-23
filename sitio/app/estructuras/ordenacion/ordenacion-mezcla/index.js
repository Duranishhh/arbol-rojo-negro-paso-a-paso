import { definir, lista, opcion } from '../../../nucleo/definir.js';
import { ArribaAbajo, AbajoArriba } from './modelo.js';
import { dibujarArbol, dibujarTramos } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

/** Más valores darían un nivel más de árbol, y ya no se leería bien. */
const MAXIMO_ARBOL = 8;
const MAXIMO_TRAMOS = 10;

const cargar = (...valores) => ['cargar', { valores }];
const ORDENAR = ['ordenar', {}];
const VUELTA = ['vuelta', {}];

const operaciones = (maximo, propias = {}) => ({
	ordenar: { titulo: 'Ordenar', principal: true, ayuda: 'De menor a mayor, hasta el final' },
	...propias,
	cargar: {
		titulo: 'Cargar valores', campos: [lista('valores', 'Valores', { maximo, min: 1, max: 99 })],
		ayuda: `Escribe hasta ${maximo} números entre 1 y 99, separados por comas.`
	},
	generar: {
		titulo: 'Otros datos', ayuda: 'Prepara siete valores de un tipo concreto.',
		campos: [opcion('tipo', 'Tipo', [['azar', 'Al azar'], ['casi', 'Casi ordenados'], ['reves', 'Al revés'], ['ordenados', 'Ya ordenados'], ['repetidos', 'Con repetidos']])]
	}
});

// ---- Reglas -------------------------------------------------------------------------

/** Los que tienen delante, dentro del mismo tramo, a uno mayor. */
const malColocados = tramo => tramo.filter(Boolean).filter((d, i, valores) => i > 0 && valores[i - 1].v > d.v);
const cumplen = mal => mal.length === 0 || mal;

/** Los tramos del árbol que no están partidos ahora mismo. */
const enteros = tramo => (tramo.partes ? tramo.partes.flatMap(enteros) : [tramo]);

function trozos(fila, tamano) {
	return Array.from({ length: Math.ceil(fila.length / tamano) }, (_, k) => fila.slice(k * tamano, (k + 1) * tamano));
}

const NADIE_SE_PIERDE = {
	texto: 'Cada valor está en un solo sitio, el arreglo o el auxiliar. No se pierde ni se repite ninguno.',
	revisar: m => new Set([...m.casillas, ...m.auxiliar].filter(Boolean).map(d => d.id)).size === m.casillas.length
};

// ---- Retos --------------------------------------------------------------------------

const distintos = m => new Set(m.casillas.map(d => d.v)).size;
const ordenadoCon = (m, cuantos) => m.terminado && m.casillas.length === cuantos && distintos(m) === cuantos;

/** ¿Estaban ya en orden al cargarlos? Entonces, ordenados, siguen teniendo los ids seguidos. */
function llegaronEnOrden(m) {
	const llegada = m.casillas.map(d => Number(d.id.slice(1)));
	return llegada.every((id, i) => i === 0 || llegada[i - 1] < id);
}
const cuenta = (claves, clave) => claves.filter(c => c === clave).length;

const COSTES = [
	{ operacion: 'Comparaciones', mejor: 'n log n', medio: 'n log n', peor: 'n log n', porque: 'Cada comparación coloca un valor, así que en cada nivel hay menos comparaciones que valores. Y los niveles son muy pocos, porque cada uno dobla el largo de los tramos.' },
	{ operacion: 'Movimientos', mejor: 'n log n', medio: 'n log n', peor: 'n log n', porque: 'En cada nivel todos van al auxiliar y vuelven, aunque ya estuvieran bien.' },
	{ operacion: 'Mezclar dos tramos', medio: 'n', peor: 'n', porque: 'Cada comparación deja a un valor colocado.' }
];

const casosLimite = [
	[cargar(5), ORDENAR],
	[cargar(2, 1), ORDENAR, ORDENAR],
	[cargar(1, 2), ORDENAR],
	[cargar(3, 1, 2), ORDENAR],
	[cargar(7, 7, 7, 7, 7), ORDENAR],
	[cargar(8, 7, 6, 5, 4, 3, 2, 1), ORDENAR]
];

export default definir({
	id: 'ordenacion-mezcla',
	textos,
	guia,
	estados: ['activo', 'comparando'],
	variantes: {
		arribaAbajo: {
			titulo: 'De arriba abajo',
			resumen: 'Se parte por la mitad hasta tener valores sueltos, y se mezcla a la vuelta.',
			modelo: ArribaAbajo,
			dibujar: dibujarArbol,
			operaciones: operaciones(MAXIMO_ARBOL),
			reglas: [
				{ texto: 'Los tramos en azul están en orden por dentro.', revisar: m => cumplen(enteros(m.raiz).filter(t => t.enOrden).flatMap(t => malColocados(m.casillas.slice(t.desde, t.hasta + 1)))) },
				{ texto: 'Lo que llega al auxiliar va siempre de menor a mayor.', revisar: m => cumplen(malColocados(m.auxiliar)) },
				NADIE_SE_PIERDE
			],
			costes: COSTES,
			memoria: 'un segundo arreglo tan largo como el primero, y la pila de llamadas, que es muy corta.',
			escenarios: [
				{ titulo: 'Partir y mezclar', texto: 'Ocho valores se parten hasta quedar sueltos y se van juntando en orden.', preparar: [cargar(5, 2, 8, 6, 7, 1, 4, 3)], mostrar: [ORDENAR], muestra: ['parte.inicio', 'parte.pareja', 'mezcla.elige', 'mezcla.resto', 'mezcla.vuelve'] },
				{ titulo: 'Un número impar de valores', texto: 'Las mitades no salen iguales, y no pasa nada.', preparar: [cargar(9, 4, 7, 1, 6)], mostrar: [ORDENAR], muestra: ['mezcla.conUno', 'mezcla.agota'] },
				{ titulo: 'Con repetidos', texto: 'En los empates pasa primero el de la izquierda, y nadie se cuela.', preparar: [cargar(5, 8, 5, 2)], mostrar: [ORDENAR], muestra: ['mezcla.igual', 'repetidos.conservan'] },
				{ titulo: 'Ya ordenados', texto: 'Hacen falta menos comparaciones, pero se parte y se mueve lo mismo que siempre.', preparar: [cargar(3, 7, 10, 14, 21, 25)], mostrar: [ORDENAR], muestra: ['pareja.queda', 'mezcla.resto'] }
			],
			retos: [
				{
					titulo: 'La última mezcla, casi gratis', texto: 'Carga ocho valores distintos y desordenados, y ordénalos de forma que la última mezcla solo haga cuatro comparaciones.', limite: 2,
					pista: 'Una mezcla compara poco cuando uno de los dos tramos se acaba enseguida.', solucion: [cargar(4, 1, 3, 2, 8, 6, 7, 5), ORDENAR],
					logrado: ({ modelo, claves }) => ordenadoCon(modelo, 8) && !llegaronEnOrden(modelo) && comparacionesFinales(claves) === 4
				},
				{
					titulo: 'Todo el trabajo posible', texto: 'Carga ocho valores que obliguen a hacer 17 comparaciones, y ordénalos.', limite: 2,
					pista: 'En cada mezcla, los dos tramos tienen que llegar empatados casi hasta el final.', solucion: [cargar(1, 5, 3, 7, 2, 6, 4, 8), ORDENAR],
					logrado: ({ modelo }) => modelo.terminado && modelo.casillas.length === 8 && modelo.trabajo.comparaciones === 17
				}
			],
			casosLimite
		},
		abajoArriba: {
			titulo: 'De abajo arriba',
			resumen: 'Sin partir: se mezclan tramos de 1, después de 2, después de 4… hasta que solo queda uno.',
			modelo: AbajoArriba,
			dibujar: dibujarTramos,
			operaciones: operaciones(MAXIMO_TRAMOS, { vuelta: { titulo: 'Una vuelta', ayuda: 'Mezcla los tramos de dos en dos una sola vez' } }),
			reglas: [
				{ texto: 'Cada tramo del arreglo está en orden por dentro.', revisar: m => cumplen(trozos(m.casillas, m.tamano).flatMap(malColocados)) },
				{ texto: 'Lo que llega al auxiliar también va por tramos en orden, el doble de largos.', revisar: m => cumplen(trozos(m.auxiliar, 2 * m.tamano).flatMap(malColocados)) },
				NADIE_SE_PIERDE
			],
			costes: COSTES,
			escenarios: [
				{ titulo: 'Tramos de 1, de 2 y de 4', texto: 'Tres vueltas bastan para ordenar ocho valores.', preparar: [cargar(5, 2, 8, 6, 7, 1, 4, 3)], mostrar: [ORDENAR], muestra: ['vuelta.unos', 'mezcla.elige', 'vuelta.fin', 'vuelta.ultima'] },
				{ titulo: 'Uno se queda sin pareja', texto: 'El último espera vuelta tras vuelta hasta que hay con quién mezclarlo.', preparar: [cargar(9, 4, 7, 1, 6)], mostrar: [ORDENAR], muestra: ['vuelta.suelto', 'mezcla.conUno'] },
				{ titulo: 'Con repetidos', texto: 'En los empates pasa primero el de la izquierda, y nadie se cuela.', preparar: [cargar(5, 8, 5, 2)], mostrar: [ORDENAR], muestra: ['mezcla.igual', 'repetidos.conservan'] },
				{ titulo: 'Ya ordenados', texto: 'No se da cuenta de que ya está: da todas las vueltas igualmente.', preparar: [cargar(3, 7, 10, 14, 21, 25)], mostrar: [ORDENAR], muestra: ['pareja.sigue', 'mezcla.resto'] }
			],
			retos: [
				{
					titulo: 'El que nunca tiene pareja', texto: 'Carga los valores que hagan falta para que el último se quede sin pareja en tres vueltas seguidas, y ordénalos.', limite: 2,
					pista: 'Los demás tienen que emparejarse entre ellos en las tres vueltas.', solucion: [cargar(9, 8, 7, 6, 5, 4, 3, 2, 1), ORDENAR],
					logrado: ({ modelo, claves }) => modelo.terminado && cuenta(claves, 'vuelta.suelto') === 3
				},
				{
					titulo: 'Ocho valores, doce comparaciones', texto: 'Carga ocho valores distintos y desordenados con los que baste hacer doce comparaciones, y ordénalos.', limite: 2,
					pista: 'En cada mezcla, uno de los dos tramos tiene que pasar entero antes que el otro.', solucion: [cargar(8, 7, 6, 5, 4, 3, 2, 1), ORDENAR],
					logrado: ({ modelo }) => ordenadoCon(modelo, 8) && !llegaronEnOrden(modelo) && modelo.trabajo.comparaciones === 12
				}
			],
			casosLimite: [...casosLimite, [cargar(3, 1, 2), VUELTA, VUELTA, VUELTA], [cargar(10, 9, 8, 7, 6, 5, 4, 3, 2, 1), VUELTA, ORDENAR]]
		}
	}
});

/** Cuántas comparaciones hace la última mezcla, que es la que no «vuelve» a una mitad. */
function comparacionesFinales(claves) {
	const desde = claves.lastIndexOf('mezcla.empieza');
	return claves.slice(desde).filter(c => ['mezcla.elige', 'mezcla.agota', 'mezcla.igual'].includes(c)).length;
}
