import { definir, numero, elemento } from '../../../nucleo/definir.js';
import { UnaPorNumero, Radix, MAXIMO } from './modelo.js';
import { dibujarUnaPorNumero, dibujarRadix } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const insertar = (...prioridades) => prioridades.map(valor => ['insertar', { valor }]);
const extraer = (veces = 1) => Array.from({ length: veces }, () => ['extraer', {}]);
/** Las tareas se numeran según llegan: la primera es la 1. */
const adelantar = (cual, valor) => ['adelantar', { tarea: `t${cual}`, valor }];

const tareasDe = m => (m.enEspera.length === 0 ? [['ninguna', 'no espera ninguna']] : m.enEspera.map(t => [t.id, `${t.v} (${t.prioridad})`]));

/** Casi siempre un número al que se pueda bajar; a veces, uno que no sirve. */
function proponerAdelanto(m, azar) {
	if (m.enEspera.length === 0) {
		return { tarea: 'ninguna', valor: 0 };
	}
	const tarea = azar.elegir(m.enEspera);
	const minimo = azar.real() < 0.9 ? m.suelo ?? 0 : 0;
	return { tarea: tarea.id, valor: azar.entre(minimo, Math.max(minimo, tarea.prioridad - 1)) };
}

const operaciones = proponerNumero => ({
	insertar: {
		titulo: 'Insertar', principal: true, ayuda: 'Llega una tarea con esa prioridad. Cuanto menor es el número, antes sale',
		campos: [numero('valor', 'Prioridad', { min: 0, max: 99, proponer: proponerNumero })]
	},
	extraer: { titulo: 'Extraer la menor', frecuencia: 6, ayuda: 'Sale la tarea con el número más pequeño' },
	adelantar: {
		titulo: 'Adelantar', frecuencia: 4, ayuda: 'Baja el número de una tarea para que salga antes', proponer: proponerAdelanto,
		campos: [elemento('tarea', 'Tarea', tareasDe), numero('valor', 'Prioridad', { min: 0, max: 99 })]
	}
});

// ---- Reglas -------------------------------------------------------------------

const ninguna = culpables => culpables.length === 0 || culpables;

const cadaUnaEnLaSuya = {
	texto: 'Cada tarea está en la cubeta de su número.',
	revisar: m => ninguna(m.cubetas.flatMap((c, i) => c.filter(t => t.prioridad !== i)))
};

const nadaAntesDelCursor = {
	texto: 'En las cubetas anteriores al cursor no hay ninguna tarea.',
	revisar: m => ninguna(m.cubetas.slice(0, m.cursor).flat())
};

const cadaUnaEnSuTramo = {
	texto: 'Cada tarea está en la cubeta cuyo tramo contiene su número.',
	revisar: m => ninguna(m.cubetas.flatMap((c, i) => c.filter(t => m.cubetaDe(t.prioridad) !== i)))
};

const nadaBajoElSuelo = {
	texto: 'Ninguna tarea tiene un número menor que el suelo.',
	revisar: m => ninguna(m.enEspera.filter(t => t.prioridad < m.suelo))
};

// ---- Variantes ----------------------------------------------------------------

const contadores = { miradas: 'Cubetas miradas' };
const llenar = Array.from({ length: MAXIMO + 1 }, (_, i) => i % 2 + 3);

const cubetas = {
	titulo: 'Una por número',
	resumen: 'Una cubeta para cada prioridad y un cursor que recuerda dónde empezar a buscar.',
	modelo: UnaPorNumero,
	dibujar: dibujarUnaPorNumero,
	parametros: { cubetas: { titulo: 'Cubetas', min: 5, max: 10, inicial: 8 } },
	estados: ['activo', 'nuevo', 'borrar', 'descartado'],
	contadores,
	operaciones: operaciones((m, azar) => azar.entre(0, m.cubetas.length - 1)),
	reglas: [cadaUnaEnLaSuya, nadaAntesDelCursor],
	costes: [
		{ operacion: 'Insertar', medio: '1', peor: '1', porque: 'El número dice a qué cubeta ir, sin comparar.' },
		{ operacion: 'Extraer la menor', mejor: '1', medio: 'C', peor: 'C', porque: 'Lo que cuesta es pasar por las cubetas vacías. En el peor caso, el cursor las recorre todas.' },
		{ operacion: 'Adelantar', medio: '1', peor: '1', porque: 'Salir de una cubeta y entrar en otra, si cada tarea sabe dónde está guardada.' }
	],
	memoria: 'una cubeta por cada número posible, aunque esté vacía, y las tareas.',
	escenarios: [
		{
			titulo: 'Directa a su cubeta', texto: 'Entrar es inmediato. Para salir, el cursor busca la primera cubeta con tareas.',
			preparar: insertar(5, 3, 6, 3), mostrar: [...insertar(5), ...extraer(3)], muestra: ['cubetas.entra.detras', 'cubetas.avanza', 'cubetas.sale', 'cubetas.sale.unica']
		},
		{
			titulo: 'El cursor retrocede', texto: 'Ya había pasado de largo, y llega una tarea más urgente.',
			preparar: [...insertar(4, 7), ...extraer()], mostrar: [...insertar(6), ...insertar(2), ...extraer()], muestra: ['cubetas.cursor.quieto', 'cubetas.cursor.retrocede', 'cubetas.sale.unica']
		},
		{
			titulo: 'Cambiar de cubeta', texto: 'Al bajar el número de una tarea, pasa a otra cubeta. A veces arrastra al cursor.',
			preparar: [...insertar(3, 7, 6), ...extraer()], mostrar: [adelantar(2, 4), adelantar(3, 1), ...extraer()], muestra: ['adelantar.sale', 'cubetas.cursor.quieto', 'cubetas.cursor.retrocede']
		},
		{
			titulo: 'Muchas cubetas vacías', texto: 'Una sola tarea, y muy lejos: casi todo el trabajo es mirar cubetas vacías.', parametros: { cubetas: 10 },
			preparar: insertar(9), mostrar: extraer(), muestra: ['cubetas.avanza', 'cubetas.avanza.varias', 'cubetas.sale.unica']
		},
		{
			titulo: 'Como en Dijkstra', texto: 'Lo que entra nunca es menor que lo último que salió. Entonces el cursor solo avanza.',
			preparar: [...insertar(2, 3), ...extraer()], mostrar: [...insertar(5), ...extraer(), ...insertar(4), ...extraer(2)], muestra: ['cubetas.cursor.quieto', 'cubetas.avanza', 'cubetas.sale.unica']
		},
		{
			titulo: 'Un número sin cubeta', texto: 'Solo hay cubetas para los números previstos.',
			preparar: insertar(1, 6), mostrar: insertar(12, 7), muestra: ['cubetas.sinCubeta', 'cubetas.entra']
		}
	],
	retos: [
		{
			titulo: 'Marcha atrás', texto: 'Mete una tarea que lleve el cursor hasta la cubeta 1.', preparar: [...insertar(4, 6), ...extraer()], limite: 1,
			pista: 'El cursor retrocede hasta la cubeta donde entra algo más urgente.', solucion: insertar(1),
			logrado: ({ modelo, claves }) => modelo.cursor === 1 && claves.includes('cubetas.cursor.retrocede')
		},
		{
			titulo: 'Sin mover el cursor', texto: 'Consigue extraer una tarea sin que el cursor se mueva ni una cubeta.', preparar: [...insertar(4, 7, 6), ...extraer()], limite: 2,
			pista: 'La menor tiene que estar justo donde está el cursor. Se puede meter una tarea nueva o adelantar una que ya espera.', solucion: [adelantar(3, 4), ...extraer()],
			logrado: ({ modelo, claves }) => modelo.cursor === 4 && claves.includes('cubetas.sale.unica') && !claves.some(c => c.startsWith('cubetas.avanza') || c === 'cubetas.cursor.retrocede')
		}
	],
	casosLimite: [
		[...extraer(), ['adelantar', { tarea: 'ninguna', valor: 1 }], ...insertar(0), ...extraer(2)],
		[...insertar(...llenar), ...extraer(11)],
		[...insertar(4), adelantar(1, 4), adelantar(1, 6), adelantar(1, 0), ...extraer()],
		{ parametros: { cubetas: 5 }, acciones: [...insertar(5, 4, 99), ...extraer()] }
	]
};

const radix = {
	titulo: 'Montículo radix',
	resumen: 'Pocas cubetas, estrechas para lo próximo y anchas para lo lejano. No admite nada menor que lo último que salió.',
	modelo: Radix,
	dibujar: dibujarRadix,
	parametros: { mayor: { titulo: 'Número mayor', opciones: [[15, '15'], [31, '31'], [63, '63']], inicial: 31 } },
	estados: ['activo', 'comparando', 'nuevo', 'borrar', 'descartado'],
	contadores,
	operaciones: {
		...operaciones((m, azar) => azar.entre(azar.real() < 0.9 ? m.suelo : 0, m.mayor)),
		vaciar: { titulo: 'Vaciar', ayuda: 'Quita todas las tareas y devuelve el suelo a 0' }
	},
	reglas: [cadaUnaEnSuTramo, nadaBajoElSuelo],
	costes: [
		{ operacion: 'Insertar', mejor: '1', medio: 'C', peor: 'C', porque: 'Hay que buscar el tramo que contiene el número. Son pocas cubetas: seis bastan para los números del 0 al 31.' },
		{ operacion: 'Extraer la menor', mejor: '1', medio: 'C', peor: 'n', porque: 'Un reparto puede mover todas las tareas. Pero cada una solo baja de cubeta, así que en toda su espera se mueve menos veces que cubetas hay.' },
		{ operacion: 'Adelantar', medio: '1 amortizado', peor: 'C', porque: 'Su tramo se busca desde la cubeta que tenía hacia abajo. Como nunca vuelve a subir, en toda su espera pasa como mucho una vez por cada cubeta.' }
	],
	memoria: 'las tareas y muy pocas cubetas: cada una que se añade dobla los números que se pueden guardar.',
	escenarios: [
		{
			titulo: 'Un reparto', texto: 'La cubeta ancha se abre, y sus tareas pasan a otras más estrechas.',
			preparar: insertar(14, 9, 20, 11), mostrar: [...insertar(12), ...extraer()], muestra: ['radix.entra', 'radix.busca', 'radix.menor', 'radix.tramos', 'radix.reparte', 'radix.reparte.suelo', 'radix.sale']
		},
		{
			titulo: 'Por debajo del suelo', texto: 'Ya ha salido un 5. ¿Qué pasa si ahora llega un 3? ¿Y otro 5?',
			preparar: [...insertar(5, 12, 20), ...extraer()], mostrar: [...insertar(3), ...insertar(5), ...extraer()], muestra: ['radix.baja', 'radix.entra', 'radix.sale.directa']
		},
		{
			titulo: 'Cada vez más cerca', texto: 'Las tareas bajan de cubeta con cada reparto, hasta llegar a la 0.',
			preparar: insertar(17, 24, 27), mostrar: extraer(3), muestra: ['radix.tramos', 'radix.reparte', 'radix.sale']
		},
		{
			titulo: 'Adelantar una tarea', texto: 'Con un número menor, unas veces cambia de cubeta y otras no.',
			preparar: [...insertar(2, 14, 25), ...extraer()], mostrar: [adelantar(2, 10), adelantar(3, 5), ...extraer()], muestra: ['radix.adelantar.misma', 'adelantar.sale', 'radix.entra', 'radix.busca.una']
		},
		{
			titulo: 'El reparto más pequeño', texto: 'La cubeta 1 guarda un solo número: aquí no hay nada que separar.',
			preparar: insertar(1, 6, 1), mostrar: extraer(2), muestra: ['radix.busca.iguales', 'radix.tramos.una', 'radix.reparte.suelo', 'radix.sale.directa']
		}
	],
	retos: [
		{
			titulo: 'Sin reparto', texto: 'Consigue extraer una tarea sin que haya que repartir ninguna cubeta.', preparar: [...insertar(9, 13, 20), ...extraer()], limite: 2,
			pista: 'La cubeta 0 solo guarda un número. Mira cuál es.', solucion: [...insertar(9), ...extraer()],
			logrado: ({ claves }) => claves.at(-1) === 'radix.sale.directa' && !claves.includes('radix.reparte')
		},
		{
			titulo: 'Bien repartidas', texto: 'Mete dos tareas y extrae la menor. Las tres que queden tienen que acabar en tres cubetas distintas.', preparar: insertar(8, 15), limite: 3,
			pista: 'Al salir el 8, las cubetas 1, 2 y 3 guardarán el 9, del 10 al 11 y del 12 al 15.', solucion: [...insertar(9, 11), ...extraer()],
			logrado: ({ modelo, claves }) => claves.at(-1).startsWith('radix.sale') && modelo.enEspera.length === 3 && modelo.cubetas.every(c => c.length < 2)
		}
	],
	casosLimite: [
		[...extraer(), ['adelantar', { tarea: 'ninguna', valor: 1 }], ...insertar(0), ...extraer(2)],
		[...insertar(...llenar), ...extraer(11), ['vaciar', {}]],
		[...insertar(31, 32, 31), ...extraer(), ...insertar(30, 31), ...extraer(2), ['vaciar', {}], ...insertar(0)],
		[...insertar(7, 12), ...extraer(), adelantar(2, 3), adelantar(2, 12), adelantar(2, 7), ...extraer()],
		{ parametros: { mayor: 63 }, acciones: [...insertar(63, 32, 47, 33, 32), ...extraer(5)] }
	]
};

export default definir({
	id: 'cola-cubetas',
	textos,
	guia,
	estados: ['activo', 'comparando', 'nuevo', 'borrar', 'descartado'],
	leyenda: { activo: 'La cubeta que toca, o lo que cambia', nuevo: 'Acaba de entrar', borrar: 'Sale, o se queda fuera', descartado: 'Cubeta vacía, ya mirada' },
	variantes: { cubetas, radix }
});
