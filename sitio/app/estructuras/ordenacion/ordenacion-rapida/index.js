import { definir, lista, opcion } from '../../../nucleo/definir.js';
import { Lomuto, Hoare } from './modelo.js';
import { dibujarLomuto, dibujarHoare, dibujarLomutoEstrecho, dibujarHoareEstrecho } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const MAXIMO = 10;
const cargar = (...valores) => ['cargar', { valores }];
const ORDENAR = ['ordenar', {}];
const TRAMO = ['vuelta', {}];

const operaciones = {
	ordenar: { titulo: 'Ordenar', principal: true, ayuda: 'De menor a mayor, hasta el final' },
	vuelta: { titulo: 'Un tramo', ayuda: 'Saca y reparte solo el siguiente tramo de la pila' },
	cargar: {
		titulo: 'Cargar valores', campos: [lista('valores', 'Valores', { maximo: MAXIMO, min: 1, max: 99 })],
		ayuda: `Escribe hasta ${MAXIMO} números entre 1 y 99, separados por comas.`
	},
	generar: {
		titulo: 'Otros datos', ayuda: 'Prepara siete valores de un tipo concreto.',
		campos: [opcion('tipo', 'Tipo', [['azar', 'Al azar'], ['casi', 'Casi ordenados'], ['reves', 'Al revés'], ['ordenados', 'Ya ordenados'], ['repetidos', 'Con repetidos']])]
	}
};

const pivote = inicial => ({ pivote: { titulo: 'Pivote', opciones: [['ultimo', 'El último'], ['primero', 'El primero'], ['mediana', 'Mediana de tres']], inicial } });
const [ULTIMO, PRIMERO, MEDIANA] = ['ultimo', 'primero', 'mediana'].map(p => ({ pivote: p }));

/** Sin vista elegida, como al abrir un enlace compartido, decide el ancho de la pantalla. */
const conVistas = (alLado, debajo) => ({
	dibujar: (l, m) => (l.estrecho ? debajo : alLado)(l, m),
	vistas: { lado: { titulo: 'Pila al lado', dibujar: alLado }, debajo: { titulo: 'Pila debajo', dibujar: debajo } }
});

// ---- Reglas -------------------------------------------------------------------------

const cumplen = mal => mal.length === 0 || mal;

/** Los que están a la izquierda de «desde» y son mayores que alguien del trozo, o al revés. */
function fueraDeLugar(casillas, desde, hasta) {
	const trozo = casillas.slice(desde, hasta + 1).map(d => d.v);
	const [menor, mayor] = [Math.min(...trozo), Math.max(...trozo)];
	return casillas.filter((d, i) => (i < desde && d.v > menor) || (i > hasta && d.v < mayor));
}

const enZona = (m, zona) => (zona && m.pivote ? m.casillas.slice(zona.desde, zona.hasta + 1) : []);

const reglas = (texto, sobraEnGrandes, sobraEnPequenos) => [
	{ texto: 'Los de las casillas verdes ya están en su sitio definitivo.', revisar: m => cumplen(m.definitivos.flatMap((fijo, i) => (fijo ? fueraDeLugar(m.casillas, i, i) : []))) },
	{
		texto: 'Ningún tramo tiene que mezclarse con los demás: a su izquierda no hay nadie mayor, ni a su derecha nadie menor.',
		revisar: m => cumplen([...m.pendientes, m.tramo].filter(Boolean).flatMap(t => fueraDeLugar(m.casillas, t.desde, t.hasta)))
	},
	{
		texto,
		revisar: m => cumplen([...enZona(m, m.pequenos).filter(d => sobraEnPequenos(d.v, m.pivote.v)), ...enZona(m, m.grandes).filter(d => sobraEnGrandes(d.v, m.pivote.v))])
	}
];

// ---- Lo que se repite -----------------------------------------------------------------

const EN_ORDEN = cargar(3, 7, 10, 14, 18, 21, 25, 30);
const casosLimite = [
	[cargar(5), ORDENAR, TRAMO],
	[cargar(2, 1), ORDENAR, ORDENAR, TRAMO],
	[cargar(1, 2), TRAMO],
	[cargar(3, 1, 2), TRAMO, ORDENAR],
	[cargar(10, 9, 8, 7, 6, 5, 4, 3, 2, 1), ORDENAR],
	...[ULTIMO, PRIMERO, MEDIANA].flatMap(parametros => [
		{ parametros, acciones: [cargar(8, 3, 9, 1, 7, 5, 2), ORDENAR] },
		{ parametros, acciones: [cargar(7, 7, 7, 7), ORDENAR] },
		{ parametros, acciones: [cargar(1, 2, 3, 4, 5, 6, 7, 8, 9, 10), ORDENAR] }
	])
];
const costes = [
	{ operacion: 'Comparaciones', mejor: 'n log n', medio: 'n log n', peor: 'n²', porque: 'Si el pivote parte más o menos por la mitad, hacen falta muy pocos niveles de repartos. Si siempre sale el menor o el mayor, cada reparto solo quita uno.' },
	{ operacion: 'Repartir un tramo', medio: 'n', peor: 'n', porque: 'Basta con recorrer el tramo una vez, comparando cada valor con el pivote.' },
	{ operacion: 'Memoria para la pila', medio: 'log n', peor: 'n', porque: 'Con repartos parejos hay pocos tramos esperando a la vez.' }
];
const estados = ['activo', 'comparando', 'encontrado', 'nuevo'];
const leyenda = { encontrado: 'Llega a su sitio definitivo', nuevo: 'Se apunta en la pila' };

const distintos = (m, cuantos) => m.casillas.length === cuantos && new Set(m.casillas.map(d => d.v)).size === cuantos;

/** Ni en orden ni justo al revés al llegar. Los ids se reparten según van llegando. */
function estabaRevuelto(m) {
	const llegada = [...m.casillas].sort((a, b) => a.id.slice(1) - b.id.slice(1)).map(d => d.v);
	const suben = llegada.filter((v, i) => i > 0 && llegada[i - 1] < v).length;
	return suben > 0 && suben < llegada.length - 1;
}

export default definir({
	id: 'ordenacion-rapida',
	textos,
	guia,
	estados,
	comun: { operaciones, vistaMovil: 'debajo', estados, leyenda, costes, casosLimite },
	variantes: {
		lomuto: {
			titulo: 'Lomuto',
			resumen: 'El reparto que ideó Nico Lomuto: se miran los valores de izquierda a derecha, y los menores que el pivote se van juntando al principio.',
			modelo: Lomuto,
			...conVistas(dibujarLomuto, dibujarLomutoEstrecho),
			parametros: pivote('ultimo'),
			reglas: reglas('Los de la zona azul son menores que el pivote, y los de la amarilla, no.', (v, p) => v < p, (v, p) => v >= p),
			escenarios: [
				{ titulo: 'Un reparto tras otro', texto: 'Cada pivote separa a los demás y se queda en su sitio.', parametros: ULTIMO, preparar: [cargar(9, 1, 8, 4, 2, 7, 5)], mostrar: [ORDENAR], muestra: ['lomuto.cambia', 'lomuto.pivote', 'quedan.dos'] },
				{ titulo: 'El peor caso: ya ordenados', texto: 'El pivote siempre es el mayor, y cada reparto solo quita uno.', parametros: ULTIMO, preparar: [EN_ORDEN], mostrar: [ORDENAR], muestra: ['lomuto.menores', 'quedan.todosMenores'] },
				{ titulo: 'Los mismos, con mediana de tres', texto: 'Mirar tres valores para elegir evita quedarse siempre con el mayor. Fíjate en cuántas comparaciones se ahorran.', parametros: MEDIANA, preparar: [EN_ORDEN], mostrar: [ORDENAR], muestra: ['pivote.mediana', 'pivote.ultimo', 'quedan.dos'] },
				{ titulo: 'Todos iguales', texto: 'Otro caso malo, elijas el pivote que elijas: todos caen en el mismo lado.', parametros: ULTIMO, preparar: [cargar(6, 6, 6, 6, 6)], mostrar: [ORDENAR], muestra: ['lomuto.pivotePrimero', 'quedan.nadie'] }
			],
			retos: [
				{
					titulo: 'Repartos perfectos', texto: 'Carga siete valores distintos y ordénalos con solo diez comparaciones.', parametros: ULTIMO, limite: 2,
					pista: 'Cada pivote tiene que dejar a los mismos a un lado que al otro.', solucion: [cargar(1, 3, 2, 6, 5, 7, 4), ORDENAR],
					logrado: ({ modelo }) => modelo.terminado && distintos(modelo, 7) && modelo.trabajo.comparaciones === 10
				},
				{
					titulo: 'El peor caso, desordenado', texto: 'Carga cinco valores distintos que no estén ni en orden ni justo al revés, pero que obliguen a hacer diez comparaciones. Después, ordénalos.', parametros: ULTIMO, limite: 2,
					pista: 'El pivote tiene que salir siempre el mayor o el menor de su tramo.', solucion: [cargar(2, 1, 3, 4, 5), ORDENAR],
					logrado: ({ modelo }) => modelo.terminado && distintos(modelo, 5) && modelo.trabajo.comparaciones === 10 && estabaRevuelto(modelo)
				}
			]
		},
		hoare: {
			titulo: 'Hoare',
			resumen: 'El reparto original, de Tony Hoare: dos punteros se acercan desde los extremos y cambian de sitio a los que están en el lado equivocado.',
			modelo: Hoare,
			...conVistas(dibujarHoare, dibujarHoareEstrecho),
			parametros: pivote('primero'),
			reglas: reglas('En la zona azul no hay nadie mayor que el pivote, ni en la amarilla nadie menor.', (v, p) => v < p, (v, p) => v > p),
			escenarios: [
				{ titulo: 'Dos punteros que se acercan', texto: 'Cada cambio coloca a dos valores a la vez.', parametros: PRIMERO, preparar: [cargar(5, 2, 8, 4, 7, 1, 9)], mostrar: [ORDENAR], muestra: ['hoare.cambia', 'hoare.cruzan', 'quedan.dos'] },
				{ titulo: 'Un mal caso: ya ordenados', texto: 'El pivote siempre es el menor, y cada reparto solo separa a uno.', parametros: PRIMERO, preparar: [cargar(3, 7, 10, 14, 21, 25)], mostrar: [ORDENAR], muestra: ['hoare.juntan', 'quedan.casiTodos'] },
				{ titulo: 'De pivote, el último', texto: 'Este reparto solo funciona si el pivote empieza el primero. Si cogemos el último, antes hay que llevarlo allí.', parametros: ULTIMO, preparar: [cargar(4, 8, 2, 6, 9)], mostrar: [ORDENAR], muestra: ['pivote.primero', 'hoare.cruzan'] },
				{ titulo: 'Todos iguales', texto: 'Los punteros se paran en cada igual, y por eso el corte sale en medio.', parametros: PRIMERO, preparar: [cargar(6, 6, 6, 6, 6, 6)], mostrar: [TRAMO], muestra: ['hoare.iguales', 'quedan.dos'] }
			],
			retos: [
				{
					titulo: 'Tres y tres', texto: 'Carga seis valores distintos con los que el primer reparto deje tres a cada lado, y ordénalos.', parametros: PRIMERO, limite: 2,
					pista: 'El pivote acaba en el lado derecho. ¿Cuántos menores que él hacen falta?', solucion: [cargar(4, 5, 6, 1, 2, 3), ORDENAR],
					logrado: ({ modelo, pasos }) => modelo.terminado && distintos(modelo, 6) && pasos.find(p => ['hoare.cruzan', 'hoare.juntan'].includes(p.clave))?.datos.corte.texto === '2'
				},
				{
					titulo: 'Sin mover a nadie', texto: 'Carga seis valores distintos que se ordenen sin un solo intercambio. Fíjate en cuántas comparaciones cuesta.', parametros: PRIMERO, limite: 2,
					pista: 'Nadie puede estar en el lado equivocado en ningún reparto.', solucion: [cargar(1, 2, 3, 4, 5, 6), ORDENAR],
					logrado: ({ modelo }) => modelo.terminado && distintos(modelo, 6) && modelo.trabajo.intercambios === 0
				}
			]
		}
	}
});
