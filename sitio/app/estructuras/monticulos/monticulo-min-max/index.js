import { definir, numero, lista } from '../../../nucleo/definir.js';
import { MonticuloMinMax, MonticuloIntervalos, CAPACIDAD, esDeMinimos, padreDe } from './modelo.js';
import { dibujarNiveles, dibujarSoloNiveles, dibujarIntervalos, dibujarSoloIntervalos } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const insertar = (...valores) => valores.map(valor => ['insertar', { valor }]);
const sacarMenor = ['extraerMin', {}];
const sacarMayor = ['extraerMax', {}];
const consultar = ['consultar', {}];

/** Los mismos valores en las dos variantes, para poder compararlas. */
const ONCE = [57, 62, 15, 80, 78, 54, 51, 48, 63, 84, 68];

const operaciones = {
	insertar: { titulo: 'Insertar', principal: true, campos: [numero()], ayuda: 'Añade un valor' },
	extraerMin: { titulo: 'Sacar el menor', frecuencia: 5 },
	extraerMax: { titulo: 'Sacar el mayor', frecuencia: 5 },
	consultar: { titulo: 'Ver los extremos', frecuencia: 2, ayuda: 'Mira el menor y el mayor sin sacarlos' },
	vaciar: { titulo: 'Vaciar' }
};
const { vaciar, ...sinVaciar } = operaciones;

// ---- Reglas -------------------------------------------------------------------

const ninguno = mal => mal.length === 0 || mal;

/** Posiciones por encima de i, de abajo arriba. */
function encima(i) {
	const camino = [];
	for (let p = i; p > 0;) {
		p = padreDe(p);
		camino.push(p);
	}
	return camino;
}

const reglaDeNivel = (texto, esDeEsteTipo, cumple) => ({
	texto,
	revisar: m => ninguno(m.datos.filter((d, i) => encima(i).some(p => esDeEsteTipo(p) && !cumple(m.datos[p].v, d.v))))
});

const reglasMinMax = [
	reglaDeNivel('En un nivel de mínimos, cada valor es menor o igual que todos los que tiene debajo.', esDeMinimos, (a, b) => a <= b),
	reglaDeNivel('En un nivel de máximos, cada valor es mayor o igual que todos los que tiene debajo.', i => !esDeMinimos(i), (a, b) => a >= b)
];

const reglasIntervalos = [
	{
		texto: 'En cada nodo, el de la izquierda no es mayor que el de la derecha.',
		revisar: m => ninguno(m.datos.filter((d, i) => i % 2 === 1 && m.datos[i - 1].v > d.v))
	},
	{
		texto: 'Los valores de cada nodo caben entre los dos extremos de su padre.',
		revisar: m => ninguno(m.datos.filter((d, i) => {
			const p = padreDe(i >> 1);
			return i > 1 && (d.v < m.datos[2 * p].v || d.v > m.datos[2 * p + 1].v);
		}))
	}
];

const casosLimite = [
	[consultar, sacarMenor, sacarMayor, ...insertar(5), consultar, sacarMenor, ...insertar(5), sacarMayor, ...insertar(3, 8), consultar, sacarMayor, ...insertar(8), sacarMenor, consultar],
	[...insertar(4, 9, 7), sacarMayor, ...insertar(9), sacarMayor, sacarMenor, sacarMenor],
	[...insertar(6, 6, 6, 6, 6, 6), sacarMenor, sacarMayor, sacarMenor, sacarMayor],
	[...insertar(...Array.from({ length: CAPACIDAD + 1 }, (_, i) => i)), ...Array(8).fill(sacarMenor), ...Array(8).fill(sacarMayor)],
	[...insertar(...Array.from({ length: CAPACIDAD }, (_, i) => 60 - i)), ...Array(8).fill(sacarMayor), ...Array(8).fill(sacarMenor)]
];

// ---- Variantes ----------------------------------------------------------------

const minMax = {
	titulo: 'Mín-máx',
	resumen: 'Los niveles se turnan: uno de mínimos y uno de máximos.',
	modelo: MonticuloMinMax,
	dibujar: dibujarNiveles,
	vistas: { ambos: { titulo: 'Árbol y arreglo', dibujar: dibujarNiveles }, arbol: { titulo: 'Solo el árbol', dibujar: dibujarSoloNiveles } },
	leyenda: { frontera: 'Los demás hijos y nietos', descartado: 'Sin hijos: nada que arreglar' },
	operaciones: { ...sinVaciar, construir: { titulo: 'Construir', campos: [lista('valores', 'Valores', { maximo: 15 })], ayuda: 'Convierte de una vez una lista desordenada. Sustituye a lo que haya.' }, vaciar },
	reglas: reglasMinMax,
	escenarios: [
		{
			titulo: 'Sacar el menor', texto: 'El último ocupa la raíz y baja de dos en dos niveles, mirando a hijos y nietos.',
			preparar: insertar(...ONCE), mostrar: [sacarMenor], muestra: ['sacar.menor', 'bajar.nieto', 'bajar.cambioNieto', 'extra.bien', 'bajar.hijo']
		},
		{
			titulo: 'Dos caminos para subir', texto: 'Los dos entran en un nivel de máximos. El 99 sube por ahí; el 3 es menor que su padre y se pasa a los mínimos.',
			preparar: insertar(...ONCE.slice(0, 7)), mostrar: insertar(99, 3), muestra: ['padre.sigue', 'padre.cambia', 'padre.cambio', 'abuelo.gana', 'abuelo.cambio']
		},
		{
			titulo: 'Un cambio más al bajar', texto: 'El que baja se salta un nivel y resulta ser mayor que su nuevo padre. Hay que arreglarlo.',
			preparar: [...insertar(...ONCE), sacarMenor], mostrar: [sacarMenor], muestra: ['extra.mal', 'extra.cambio']
		},
		{
			titulo: 'Sacar el mayor', texto: 'No está en la raíz, sino en uno de sus dos hijos.',
			preparar: insertar(...ONCE), mostrar: [consultar, sacarMayor], muestra: ['consultar.niveles', 'sacar.mayor']
		},
		{
			titulo: 'Con tres, con dos y con uno', texto: 'El mayor es primero uno de los dos hijos, después el único hijo y al final la propia raíz.',
			preparar: insertar(20, 50, 35), mostrar: [sacarMayor, sacarMayor, sacarMayor], muestra: ['sacar.mayor', 'sacar.mayorUnHijo', 'sacar.sinHueco', 'sacar.unico']
		},
		{
			titulo: 'Construirlo de una vez', texto: 'Una lista desordenada se arregla de atrás hacia delante.',
			mostrar: [['construir', { valores: [40, 15, 62, 8, 33, 71, 26] }]], muestra: ['construir.copia', 'construir.hojas', 'construir.padre']
		}
	],
	retos: [
		{
			titulo: 'De abajo a la raíz', texto: 'Inserta un solo valor que entre en un nivel de máximos y acabe siendo el menor de todos.', preparar: insertar(...ONCE.slice(0, 7)), limite: 1,
			pista: 'Tiene que cambiarse con su padre y, después, con su abuelo.', solucion: insertar(3), logrado: ({ claves }) => claves.includes('padre.cambio') && claves.includes('abuelo.cambio')
		},
		{
			titulo: 'Un cambio más', texto: 'Saca un solo valor de forma que el que baja tenga que cambiarse también con su nuevo padre.', preparar: insertar(75, 30, 5, 90, 10, 55, 65, 20, 45, 25, 15), limite: 1,
			pista: 'Solo hay dos posibilidades: el menor o el mayor. Mira en cada caso dónde caería el último valor.', solucion: [sacarMayor], logrado: ({ claves }) => claves.includes('extra.cambio')
		}
	],
	casosLimite: [...casosLimite, [['construir', { valores: [5] }]], [['construir', { valores: [5, 5, 1] }]]]
};

const intervalos = {
	titulo: 'De intervalos',
	resumen: 'Dos valores por nodo: los menores a la izquierda y los mayores a la derecha.',
	modelo: MonticuloIntervalos,
	dibujar: dibujarIntervalos,
	vistas: { ambos: { titulo: 'Árbol y arreglo', dibujar: dibujarIntervalos }, arbol: { titulo: 'Solo el árbol', dibujar: dibujarSoloIntervalos } },
	estados: ['activo', 'comparando', 'nuevo', 'encontrado', 'borrar'],
	operaciones,
	reglas: reglasIntervalos,
	escenarios: [
		{
			titulo: 'Sacar el menor', texto: 'El último valor ocupa el hueco y baja por el lado izquierdo.',
			preparar: insertar(...ONCE), mostrar: [sacarMenor], muestra: ['nodo.sale', 'lado.pierde', 'lado.baja', 'dentro.bien', 'dentro.mal', 'dentro.cambio']
		},
		{
			titulo: 'Dentro, por la izquierda o por la derecha', texto: 'El nodo padre decide: el 60 cabe entre sus extremos, el 3 se sale por un lado y el 99, por el otro.',
			preparar: insertar(...ONCE.slice(0, 8)), mostrar: insertar(60, 3, 99), muestra: ['intervalo.dentro', 'intervalo.izquierda', 'intervalo.derecha', 'nodo.ordena', 'lado.raiz']
		},
		{
			titulo: 'Sacar el mayor', texto: 'Es el mismo recorrido por el otro lado: el mayor está a la derecha en la raíz.',
			preparar: insertar(...ONCE), mostrar: [consultar, sacarMayor], muestra: ['consultar.raiz', 'nodo.sale', 'lado.baja', 'dentro.bien']
		},
		{
			titulo: 'Un nodo a medias', texto: 'Con una cantidad impar, el último nodo tiene un solo valor, que cuenta como mínimo y como máximo.',
			preparar: insertar(20, 50, 35), mostrar: [...insertar(28), sacarMenor], muestra: ['nodo.completa', 'nodo.ordena', 'intervalo.dentro', 'lado.pierde.solo']
		}
	],
	retos: [
		{
			titulo: 'Quieto donde cae', texto: 'Inserta un solo valor que no tenga que moverse del nodo en el que entra.', preparar: insertar(...ONCE.slice(0, 8)), limite: 1,
			pista: 'Mira entre qué dos valores está el nodo padre.', solucion: insertar(55), logrado: ({ claves }) => claves.includes('intervalo.dentro')
		},
		{
			titulo: 'De un lado al otro', texto: 'Saca un valor de forma que el que baja tenga que cambiar de lado dentro de un nodo.', preparar: insertar(85, 70, 15, 30, 80, 95, 55, 75, 25), limite: 1,
			pista: 'Solo hay dos posibilidades: el menor o el mayor. Mira en qué nodo caería el último valor en cada caso.', solucion: [sacarMayor], logrado: ({ claves }) => claves.includes('dentro.cambio')
		}
	],
	casosLimite
};

export default definir({
	id: 'monticulo-min-max',
	textos,
	guia,
	estados: ['activo', 'comparando', 'nuevo', 'encontrado', 'borrar', 'frontera', 'descartado'],
	variantes: { minMax, intervalos }
});
