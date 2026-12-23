import { definir, numero, posicion, elemento, lista } from '../../../nucleo/definir.js';
import { ListaPersistente, MAXIMO_LARGO } from './modelo.js';
import { dibujar, dibujarMemoria } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const version = elemento('version', 'Versión', m => m.versiones.map(v => [v.id, v.leia.length ? `${v.id}: ${v.leia.join(', ')}` : `${v.id}: vacía`]));
const valores = lista('valores', 'Valores', { maximo: MAXIMO_LARGO, proponer: (m, azar) => Array.from({ length: azar.entre(3, 5) }, () => azar.entre(1, 99)) });

const operaciones = {
	anadir: { titulo: 'Añadir al inicio', principal: true, campos: [numero()] },
	quitar: { titulo: 'Quitar el primero' },
	cambiar: { titulo: 'Cambiar uno…', campos: [posicion(m => m.actual.leia.length - 1), numero('valor', 'Valor nuevo')], ayuda: 'Crea otra versión con un valor distinto en esa posición. La primera es la 0.' },
	anadirFinal: { titulo: 'Añadir al final', campos: [numero()] },
	unir: { titulo: 'Unir con…', campos: [version], ayuda: 'Pone la versión de la que partes delante de la que elijas.', frecuencia: 2 },
	elegir: { titulo: 'Partir de…', campos: [version], ayuda: 'De qué versión salen los próximos cambios. También puedes tocar su nombre en el dibujo.' },
	olvidar: { titulo: 'Olvidar…', campos: [version], ayuda: 'Borra una versión y los nodos que solo usaba ella.', frecuencia: 7 },
	empezar: { titulo: 'Empezar con…', campos: [valores], ayuda: 'Borra todas las versiones y crea una nueva con estos valores.', frecuencia: 1 }
};

const empezar = (...v) => ['empezar', { valores: v }];
const anadir = valor => ['anadir', { valor }];
const cambiar = (posicionElegida, valor) => ['cambiar', { posicion: posicionElegida, valor }];
const elegir = id => ['elegir', { version: id }];
const olvidar = id => ['olvidar', { version: id }];
const unir = id => ['unir', { version: id }];
const QUITAR = ['quitar', {}];

const iguales = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);

const reglas = [
	{
		texto: 'Cada versión se lee igual que el día en que se creó.',
		revisar: m => {
			const mal = m.versiones.filter(v => !iguales(m.leer(v), v.leia));
			return mal.length === 0 || mal;
		}
	},
	{
		texto: 'Todo nodo es de alguna versión, o de la que se está creando.',
		revisar: m => {
			const sobran = m.basura();
			return sobran.length === 0 || sobran;
		}
	}
];

const escenarios = [
	{
		titulo: 'Dos listas con el mismo final', texto: 'De v0 salen dos versiones distintas. Las tres comparten los nodos 3, 2 y 1.',
		preparar: [empezar(3, 2, 1)], mostrar: [anadir(4), elegir('v0'), anadir(9)], muestra: ['anadir.nodo', 'nace.comparte', 'elegir']
	},
	{
		titulo: 'Cambiar el segundo de cinco', texto: 'Se crean dos nodos. Los otros tres sirven para las dos versiones.',
		preparar: [empezar(5, 8, 3, 9, 6)], mostrar: [cambiar(1, 12)], muestra: ['cambiar.llega', 'cambiar.nodo', 'copiar.uno']
	},
	{
		titulo: 'Cambiar el último: el peor caso', texto: 'Todos los demás llevan hasta él, así que hay que copiarlos todos.',
		preparar: [empezar(5, 8, 3, 9, 6)], mostrar: [cambiar(4, 12)], muestra: ['cambiar.nodoFinal', 'copiar.resto', 'nace.sola']
	},
	{
		titulo: 'Quitar sin borrar', texto: 'La lista sin el primero ya estaba hecha: empieza en el segundo.',
		preparar: [empezar(7, 4, 2)], mostrar: [QUITAR, anadir(5)], muestra: ['quitar.mira', 'quitar.nace']
	},
	{
		titulo: 'Unir dos listas', texto: 'Se copia la de delante. La de detrás se aprovecha entera.',
		preparar: [empezar(6, 1), QUITAR, QUITAR, anadir(3), anadir(5), olvidar('v1'), olvidar('v2'), olvidar('v3')], mostrar: [unir('v0')], muestra: ['unir.junta', 'copiar.ultimo', 'nace.comparte']
	},
	{
		titulo: 'Olvidar una versión', texto: 'Solo se liberan los nodos a los que no llega nadie más.',
		preparar: [empezar(5, 8, 3, 9), cambiar(1, 7), anadir(2)], mostrar: [olvidar('v0')], muestra: ['olvidar.suelta', 'olvidar.libera']
	}
];

const retos = [
	{
		titulo: 'Cuatro versiones, tres nodos', texto: 'Consigue tener cuatro versiones a la vez sin crear ningún nodo más.', preparar: [empezar(3, 2, 1)], limite: 3,
		pista: 'Hay una operación que aprovecha una lista que ya está hecha.', solucion: [QUITAR, QUITAR, QUITAR],
		logrado: ({ modelo }) => modelo.versiones.length === 4 && modelo.memoria.length === 3
	},
	{
		titulo: 'Tres nuevos, dos compartidos', texto: 'Con un solo cambio, crea exactamente tres nodos y comparte los otros dos.', preparar: [empezar(5, 8, 3, 9, 6)], limite: 1,
		pista: 'Se copian el que cambia y todos los que van delante.', solucion: [cambiar(2, 10)],
		logrado: ({ pasos }) => pasos.at(-1).cuenta.nuevos === 3 && pasos.at(-1).cuenta.compartidos === 2
	}
];

const casosLimite = [
	[QUITAR, ['cambiar', { posicion: 0, valor: 3 }], unir('v0'), elegir('v0'), anadir(4), unir('v0'), olvidar('v1'), olvidar('v1')],
	[anadir(4), QUITAR, olvidar('v0'), olvidar('v1'), olvidar('v2'), elegir('v0'), unir('v9')],
	[empezar(1), cambiar(0, 2), ['anadirFinal', { valor: 3 }], cambiar(1, 3), unir('v0'), olvidar('v0')],
	[empezar(1, 2, 3, 4, 5, 6, 7, 8), anadir(9), ['anadirFinal', { valor: 9 }], unir('v0'), cambiar(7, 0), QUITAR],
	// Sin sitio para más versiones.
	[anadir(1), anadir(2), anadir(3), anadir(4), anadir(5), anadir(6), QUITAR, cambiar(2, 9), unir('v1'), ['anadirFinal', { valor: 1 }]],
	// Varios nombres en el mismo nodo, y valores anchos.
	[empezar(-999, 999, -999), anadir(-5), QUITAR, QUITAR, elegir('v1'), QUITAR, QUITAR]
];

export default definir({
	id: 'lista-persistente',
	textos,
	guia,
	estados: ['activo', 'nuevo', 'borrar', 'visitado', 'descartado'],
	variantes: {
		clasica: {
			titulo: 'Con nodos compartidos',
			resumen: 'Se copia lo que va delante del cambio y se comparte lo que va detrás.',
			modelo: ListaPersistente,
			dibujar,
			vistas: { todo: { titulo: 'Nodos y lecturas', dibujar }, memoria: { titulo: 'Solo los nodos', dibujar: dibujarMemoria } },
			vistaMovil: 'memoria',
			contadores: { nuevos: 'Nodos nuevos', compartidos: 'Nodos compartidos' },
			leyenda: { visitado: 'Va delante: se copiará', descartado: 'No es de esta versión' },
			operaciones,
			reglas,
			escenarios,
			retos,
			casosLimite
		}
	}
});
