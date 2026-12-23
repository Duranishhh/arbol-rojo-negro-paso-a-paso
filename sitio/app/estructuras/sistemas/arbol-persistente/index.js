import { definir, numero, presente, elemento, lista } from '../../../nucleo/definir.js';
import { ArbolPersistente, MAXIMO_VALORES } from './modelo.js';
import { dibujar, dibujarMemoria } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const version = elemento('version', 'Versión', m => m.versiones.map(v => [v.id, v.leia.length ? `${v.id}: ${v.leia.join(', ')}` : `${v.id}: vacía`]));
const valores = lista('valores', 'Valores', { maximo: MAXIMO_VALORES, proponer: (m, azar) => Array.from({ length: azar.entre(5, 8) }, () => azar.entre(1, 99)) });
/** Para buscar interesa a menudo un valor que está en otra versión. */
const deAlguna = presente(m => m.memoria.map(n => n.v));

const operaciones = {
	insertar: { titulo: 'Insertar', principal: true, campos: [numero()] },
	eliminar: { titulo: 'Eliminar', campos: [presente(m => m.actual.leia)], frecuencia: 7 },
	buscar: { titulo: 'Buscar', campos: [deAlguna], ayuda: 'Busca en la versión de la que partes.' },
	elegir: { titulo: 'Partir de…', campos: [version], ayuda: 'En qué versión se busca y de cuál salen los próximos cambios. También puedes tocar su nombre en el dibujo.' },
	olvidar: { titulo: 'Olvidar…', campos: [version], ayuda: 'Borra una versión y los nodos que solo usaba ella.', frecuencia: 6 },
	empezar: { titulo: 'Empezar con…', campos: [valores], ayuda: 'Borra todas las versiones y crea una nueva, insertando estos valores en orden.', frecuencia: 2 }
};

const empezar = (...v) => ['empezar', { valores: v }];
const insertar = valor => ['insertar', { valor }];
const eliminar = valor => ['eliminar', { valor }];
const buscar = valor => ['buscar', { valor }];
const elegir = id => ['elegir', { version: id }];
const olvidar = id => ['olvidar', { version: id }];
const SIETE = empezar(4, 2, 6, 1, 3, 5, 7);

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
		texto: 'Cada versión es un árbol de búsqueda: de izquierda a derecha, de menor a mayor.',
		revisar: m => {
			const mal = m.versiones.filter(v => m.leer(v).some((x, i, todos) => i > 0 && todos[i - 1] >= x));
			return mal.length === 0 || mal;
		}
	},
	{
		texto: 'A cada nodo se llega desde alguna versión.',
		revisar: m => {
			const sobran = m.basura();
			return sobran.length === 0 || sobran;
		}
	}
];

const escenarios = [
	{
		titulo: 'Insertar copiando un camino', texto: 'Para que v1 tenga el 8 se crean cuatro nodos. Los otros cuatro sirven para las dos versiones.',
		preparar: [SIETE], mostrar: [insertar(8)], muestra: ['insertar.hoja', 'colgar.sola', 'subir.comparte', 'nace.comparte']
	},
	{
		titulo: 'Preguntar a una versión antigua', texto: 'El 7 llegó en v3: en v1 no está. El 1 se eliminó en v2: en v1 todavía está.',
		preparar: [empezar(4, 2, 6, 1, 3), insertar(5), eliminar(1), insertar(7)], mostrar: [elegir('v1'), buscar(7), buscar(1)], muestra: ['elegir', 'buscar.soloEnOtras', 'buscar.si']
	},
	{
		titulo: 'Eliminar un nodo con dos hijos', texto: 'Al 4 lo releva el 3. En v0 siguen los dos donde estaban.',
		preparar: [SIETE], mostrar: [eliminar(4)], muestra: ['dosHijos.ver', 'quitar.comparte', 'relevo.copia']
	},
	{
		titulo: 'Dos futuros para un mismo árbol', texto: 'De v0 salen dos versiones que no saben nada la una de la otra. El 3 y el 5 los usan las tres.',
		preparar: [SIETE, insertar(8)], mostrar: [elegir('v0'), insertar(0)], muestra: ['elegir', 'subir.comparte', 'nace.comparte']
	},
	{
		titulo: 'Un árbol torcido comparte poco', texto: 'Se copia un nodo por nivel. Con los datos en orden hay tantos niveles como valores.',
		preparar: [empezar(1, 2, 3, 4, 5)], mostrar: [insertar(6)], muestra: ['colgar.sola', 'subir.resto', 'nace.sola']
	},
	{
		titulo: 'Olvidar una versión', texto: 'Solo se liberan los nodos que no usa nadie más.',
		preparar: [SIETE, insertar(8)], mostrar: [olvidar('v0')], muestra: ['olvidar.suelta', 'olvidar.libera']
	}
];

const retos = [
	{
		titulo: 'Dos nodos y ni uno más', texto: 'Inserta un valor de forma que la versión nueva solo tenga que crear dos nodos.', preparar: [empezar(20, 40, 30, 50)], limite: 1,
		pista: 'El valor tiene que quedar justo debajo de la raíz.', solucion: [insertar(10)],
		logrado: ({ pasos }) => pasos.at(-1).cuenta.nuevos === 2 && pasos.at(-1).clave.startsWith('nace')
	},
	{
		titulo: 'Una versión gratis', texto: 'Crea una versión nueva, que no esté vacía, sin crear ningún nodo.', preparar: [empezar(20, 40, 30, 50)], limite: 1,
		pista: 'Una rama entera también es un árbol. ¿Qué habría que quitar para quedarse solo con ella?', solucion: [eliminar(20)],
		logrado: ({ claves }) => claves.includes('nace.sinCrear')
	}
];

const casosLimite = [
	[buscar(3), eliminar(3), elegir('v0'), insertar(3), elegir('v0'), buscar(3), elegir('v1'), insertar(3), eliminar(3), olvidar('v1'), olvidar('v1'), elegir('v1')],
	[insertar(5), olvidar('v1'), olvidar('v0')],
	[insertar(5), eliminar(5), olvidar('v1'), olvidar('v2')],
	[empezar(5, 5, 2), insertar(2), eliminar(9), buscar(9), eliminar(5), eliminar(2)],
	// Sin sitio para más versiones, ni para más valores o niveles.
	[insertar(1), insertar(2), insertar(3), insertar(4), insertar(5), eliminar(2)],
	[empezar(1, 2, 3, 4, 5, 6, 7), insertar(8), insertar(0), eliminar(3)],
	[empezar(50, 25, 75, 12, 37, 62, 87, 31, 43, 56), insertar(99), eliminar(50), eliminar(25), eliminar(75)],
	// El relevo está pegado, con y sin rama propia, o lejos y con rama.
	[empezar(50, 30, 70, 20), eliminar(50)],
	[empezar(50, 30, 70), eliminar(50), eliminar(30)],
	[empezar(50, 20, 70, 40, 30, 10), eliminar(50), eliminar(40)],
	[empezar(50, 20, 70, 40, 30, 60), eliminar(40), eliminar(20), eliminar(60)],
	[empezar(50, 20, 40, 30), eliminar(40), eliminar(20)],
	[empezar(-999, 999, 0, -500), insertar(500), eliminar(0)]
];

export default definir({
	id: 'arbol-persistente',
	textos,
	guia,
	estados: ['activo', 'comparando', 'nuevo', 'encontrado', 'borrar', 'frontera', 'visitado', 'descartado'],
	variantes: {
		camino: {
			titulo: 'Con copia del camino',
			resumen: 'Se copian los nodos que van de la raíz al cambio y se comparten todas las demás ramas.',
			modelo: ArbolPersistente,
			dibujar,
			vistas: { todo: { titulo: 'Nodos y versión', dibujar }, memoria: { titulo: 'Solo los nodos', dibujar: dibujarMemoria } },
			vistaMovil: 'memoria',
			contadores: { nuevos: 'Nodos nuevos', compartidos: 'Nodos compartidos' },
			leyenda: { visitado: 'Está en el camino', frontera: 'Ocupará el sitio del que se quita', descartado: 'No es de esta versión' },
			operaciones,
			reglas,
			escenarios,
			retos,
			casosLimite
		}
	}
});
