import { definir, numero, opcion, lista } from '../../../nucleo/definir.js';
import { ConjuntosHash } from './modelo-hash.js';
import { ConjuntosOrdenados } from './modelo-ordenado.js';
import { dibujarTablas, dibujarArreglos, dibujarCirculos } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const poner = (cual, ...valores) => ['cargar', { cual, valores }];
const anadir = (cual, valor) => ['anadir', { valor, cual }];
const quitar = (cual, valor) => ['quitar', { valor, cual }];
const consultar = (cual, valor) => ['consultar', { valor, cual }];
const unir = ['unir', {}];
const cruzar = ['cruzar', {}];
const restar = orden => ['restar', { orden }];
const contenido = orden => ['contenido', { orden }];

const LIMITES = { min: 0, max: 999 };
const enCual = opcion('cual', 'Conjunto', [['a', 'A'], ['b', 'B']]);

/** Con frecuencia, un valor que ya está en alguno de los dos: es cuando pasan cosas. */
const conRepetidos = probabilidad => (m, azar) => {
	const dentro = [...m.valores('a'), ...m.valores('b')].map(d => d.v);
	return dentro.length > 0 && azar.real() < probabilidad ? azar.elegir(dentro) : azar.entre(1, 40);
};
const valor = probabilidad => numero('valor', 'Valor', { ...LIMITES, proponer: conRepetidos(probabilidad) });

const operaciones = {
	anadir: { titulo: 'Añadir', principal: true, campos: [valor(0.4), enCual] },
	quitar: { titulo: 'Quitar', campos: [valor(0.9), enCual] },
	consultar: { titulo: '¿Está?', campos: [valor(0.7), enCual], ayuda: 'Pregunta si un valor está en un conjunto.' },
	unir: { titulo: 'Unión', ayuda: 'Lo que está en A, en B o en los dos' },
	cruzar: { titulo: 'Intersección', ayuda: 'Lo que está en los dos' },
	restar: { titulo: 'Diferencia', campos: [opcion('orden', 'Cuál', [['ab', 'A menos B'], ['ba', 'B menos A']])], ayuda: 'Lo que está en uno y no en el otro.' },
	contenido: { titulo: '¿Está dentro?', campos: [opcion('orden', 'Pregunta', [['ab', 'A dentro de B'], ['ba', 'B dentro de A']])], ayuda: 'Pregunta si todos los valores de uno están también en el otro.' },
	cargar: { titulo: 'Añadir varios', campos: [enCual, lista('valores', 'Valores', { ...LIMITES, maximo: 8 })], ayuda: 'Añade varios valores de una vez, en un solo paso.', frecuencia: 2 },
	vaciar: { titulo: 'Vaciar' }
};

// ---- Reglas ---------------------------------------------------------------------

/** Los valores que no cumplen algo, mirando también el resultado. */
const culpables = (m, mal) => {
	const datos = ['a', 'b', 'r'].filter(cual => m[cual]).flatMap(cual => mal(cual));
	return datos.length === 0 || datos;
};
const reglaUnicos = {
	texto: 'Ningún conjunto tiene un valor repetido, tampoco el resultado.',
	revisar: m => culpables(m, cual => m.valores(cual).filter((d, k, todos) => todos.some((otro, j) => j < k && otro.v === d.v)))
};
const reglaCubeta = {
	texto: 'Cada valor está en la cubeta que indica su resto.',
	revisar: m => culpables(m, cual => m[cual].flatMap((cubeta, i) => cubeta.filter(d => m.cubetaDe(d.v) !== i)))
};
const reglaOrden = {
	texto: 'Los valores de cada conjunto van de menor a mayor.',
	revisar: m => culpables(m, cual => m.valores(cual).filter((d, k, todos) => k > 0 && todos[k - 1].v >= d.v))
};

// ---- Lo que solo comprueban las pruebas -------------------------------------------

const muchos = [1, 2, 3, 4, 5, 6, 7, 8];
const casosLimite = [
	[unir, cruzar, restar('ab'), contenido('ab'), consultar('a', 3), quitar('b', 3), ['vaciar', {}]],
	[poner('a', 4, 4, 9), unir, cruzar, restar('ab'), restar('ba'), contenido('ab'), contenido('ba'), quitar('a', 9), quitar('a', 4), quitar('a', 4)],
	[poner('b', 7, 2), unir, restar('ba'), contenido('ab')],
	[poner('a', ...muchos), poner('b', ...muchos), anadir('a', 9), poner('b', 9), unir, cruzar, restar('ab'), contenido('ba')],
	[poner('a', 5, 10, 15, 20, 25, 30, 35, 40), poner('b', 0, 45, 50, 55, 60, 65, 70, 75), unir, cruzar],
	[poner('a', 1, 2), poner('b', 3, 4), contenido('ab')],
	[poner('a', 2, 9), poner('b', 1, 2, 3), contenido('ab')]
];

export default definir({
	id: 'conjunto',
	textos,
	guia,
	estados: ['activo', 'comparando', 'encontrado', 'nuevo', 'borrar', 'descartado', 'error'],
	comun: { operaciones, casosLimite },
	variantes: {
		hash: {
			titulo: 'Con tabla hash',
			resumen: 'Una cuenta dice en qué cubeta puede estar cada valor.',
			modelo: ConjuntosHash,
			dibujar: dibujarTablas,
			vistas: { tablas: { titulo: 'Cómo se guardan', dibujar: dibujarTablas }, circulos: { titulo: 'Círculos', dibujar: dibujarCirculos } },
			parametros: { cubetas: { titulo: 'Cubetas', min: 3, max: 7, inicial: 5 } },
			reglas: [reglaUnicos, reglaCubeta],
			costes: [
				{ operacion: 'Saber si un valor está', mejor: '1', medio: '1', peor: 'n', porque: 'Se mira una sola cubeta, y con cubetas suficientes hay pocos valores en cada una. En el peor caso, todos los valores han caído en la misma.' },
				{ operacion: 'Añadir o quitar', mejor: '1', medio: '1', peor: 'n', porque: 'Primero hay que saber si ya está.' },
				{ operacion: 'Unión, intersección o diferencia', medio: 'n', peor: 'n²', porque: 'Una pregunta por cada valor. Aquí n son los valores de los dos conjuntos juntos.' },
				{ operacion: 'Dar los valores en orden', medio: 'n log n', peor: 'n log n', porque: 'Están repartidos por las cubetas: hay que ordenarlos aparte.' }
			],
			escenarios: [
				{
					titulo: 'Lo que está en los dos', texto: 'La intersección: se recorre el conjunto pequeño y, por cada valor, se pregunta en el grande.', preparar: [poner('a', 3, 8, 14, 20, 31, 6), poner('b', 8, 12, 31, 5)],
					mostrar: [cruzar], muestra: ['cruzar.menor', 'cruzar.esta', 'cruzar.pasa', 'cruzar.no', 'cruzar.fin']
				},
				{
					titulo: 'Juntarlos sin repetir', texto: 'La unión copia A entero y después añade de B solo lo que falta.', preparar: [poner('a', 3, 8, 14, 20), poner('b', 8, 12, 5, 20, 9)],
					mostrar: [unir], muestra: ['unir.copia', 'unir.repetido', 'unir.entra', 'unir.fin']
				},
				{
					titulo: 'A menos B no es B menos A', texto: 'Las dos diferencias, con los mismos conjuntos.', preparar: [poner('a', 7, 11, 18, 4), poner('b', 18, 25, 4)],
					mostrar: [restar('ab'), restar('ba')], muestra: ['restar.esta', 'restar.pasa', 'restar.fin']
				},
				{
					titulo: 'Añadir lo que ya estaba', texto: '13 es nuevo y entra. 8 ya estaba, y el conjunto no cambia.', preparar: [poner('a', 8, 23, 10, 6)],
					mostrar: [anadir('a', 13), anadir('a', 8)], muestra: ['anadir.entra', 'anadir.repetido']
				},
				{
					titulo: '¿Está A dentro de B?', texto: 'Hay que encontrarlos todos. En cuanto falta uno, se acaba.', preparar: [poner('a', 16, 4, 9), poner('b', 4, 30, 9, 16, 22)],
					mostrar: [contenido('ab'), anadir('a', 7), contenido('ab'), contenido('ba')], muestra: ['contenido.si', 'contenido.falta', 'contenido.noCabe']
				}
			],
			retos: [
				{
					titulo: 'Nada en común', texto: 'Quita lo que haga falta para que A y B no tengan nada en común, sin dejar vacío ninguno, y compruébalo con la intersección.', preparar: [poner('a', 3, 8, 12, 25), poner('b', 8, 5, 3)], limite: 3,
					pista: 'Busca los valores que están en los dos. Basta con quitarlos de uno.', solucion: [quitar('b', 8), quitar('b', 3), cruzar], logrado: ({ claves }) => claves.includes('cruzar.nada')
				},
				{
					titulo: 'Que A quepa en B', texto: 'Haz los cambios necesarios para que A esté dentro de B, sin dejar A vacío, y compruébalo.', preparar: [poner('a', 4, 9, 15), poner('b', 9, 20)], limite: 3,
					pista: '¿Qué valores de A faltan en B?', solucion: [anadir('b', 4), anadir('b', 15), contenido('ab')], logrado: ({ claves }) => claves.includes('contenido.si')
				}
			]
		},
		ordenado: {
			titulo: 'Con arreglo ordenado',
			resumen: 'Los valores van de menor a mayor, y dos cursores bastan para combinarlos.',
			modelo: ConjuntosOrdenados,
			dibujar: dibujarArreglos,
			vistas: { arreglos: { titulo: 'Cómo se guardan', dibujar: dibujarArreglos }, circulos: { titulo: 'Círculos', dibujar: dibujarCirculos } },
			reglas: [reglaUnicos, reglaOrden],
			costes: [
				{ operacion: 'Saber si un valor está', mejor: '1', medio: 'log n', peor: 'log n', porque: 'Cada mirada descarta la mitad de los que quedan.' },
				{ operacion: 'Añadir o quitar', mejor: 'log n', medio: 'n', peor: 'n', porque: 'El sitio se encuentra enseguida, pero hay que mover a todos los que van detrás.' },
				{ operacion: 'Unión, intersección o diferencia', medio: 'n', peor: 'n', porque: 'Cada comparación hace avanzar al menos un cursor. Aquí n son los valores de los dos conjuntos juntos.' },
				{ operacion: 'Dar los valores en orden', medio: 'n', peor: 'n', porque: 'Ya lo están.' }
			],
			escenarios: [
				{
					titulo: 'Unir con dos cursores', texto: 'Siempre pasa el menor de los dos señalados, y si coinciden pasa una sola vez.', preparar: [poner('a', 3, 8, 14, 20), poner('b', 5, 8, 20, 27, 31)],
					mostrar: [unir], muestra: ['cursores.menor', 'unir.pasa', 'unir.unaVez', 'unir.resto', 'unirEnOrden.fin']
				},
				{
					titulo: 'Solo los que coinciden', texto: 'La intersección avanza por el lado del menor hasta que los dos cursores señalan lo mismo.', preparar: [poner('a', 1, 3, 5, 9), poner('b', 3, 4, 9, 12, 15)],
					mostrar: [cruzar], muestra: ['cruzar.salta', 'cruzar.coincide', 'cruzar.seAcaba', 'cruzar.fin']
				},
				{
					titulo: 'Quitarle a A lo que tiene B', texto: 'La diferencia deja pasar solo los valores de A que B no tiene.', preparar: [poner('a', 4, 7, 11, 18, 26), poner('b', 2, 7, 18)],
					mostrar: [restar('ab')], muestra: ['restar.libre', 'restar.ajeno', 'restar.coincide', 'restar.resto']
				},
				{
					titulo: 'Lo que cuesta el orden', texto: '5 es el menor de todos: encontrar su sitio es rápido, pero hay que mover los seis que ya estaban.', preparar: [poner('a', 10, 20, 30, 40, 50, 60)],
					mostrar: [anadir('a', 5)], muestra: ['mitad.menor', 'orden.hueco', 'orden.ocupa']
				},
				{
					titulo: 'Un «no» en pocas miradas', texto: 'Hay ocho valores, pero para saber que 33 no está basta con mirar tres.', preparar: [poner('a', 4, 9, 15, 22, 28, 35, 41, 60)],
					mostrar: [consultar('a', 33)], muestra: ['mitad.mayor', 'orden.no']
				},
				{
					titulo: '¿Está A dentro de B?', texto: 'Los dos cursores avanzan a la vez hasta que falta uno o se acaba A.', preparar: [poner('a', 6, 15, 21), poner('b', 2, 6, 15, 18, 21)],
					mostrar: [contenido('ab'), quitar('b', 15), contenido('ab')], muestra: ['contenido.coincide', 'contenido.sobra', 'contenido.si', 'contenido.falta']
				}
			],
			retos: [
				{
					titulo: 'Una sola comparación', texto: 'Añade a B un solo valor y une los dos conjuntos de manera que baste con una comparación.', preparar: [poner('a', 40, 50, 60, 70)], limite: 2,
					pista: 'La unión deja de comparar en cuanto uno de los dos se termina.', solucion: [anadir('b', 10), unir],
					logrado: ({ claves, pasos }) => claves.at(-1) === 'unirEnOrden.fin' && pasos.at(-1).cuenta.comparaciones === 1
				},
				{
					titulo: 'Entrar sin empujar', texto: 'Añade a A un valor nuevo sin que se mueva ninguno de los que ya están.', preparar: [poner('a', 12, 30, 47)], limite: 1,
					pista: 'Solo hay que mover a los que van detrás de él.', solucion: [anadir('a', 80)], logrado: ({ claves }) => claves.includes('orden.alFinal')
				}
			]
		}
	}
});
