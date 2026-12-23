import { definir, numero, presente, opcion } from '../../../nucleo/definir.js';
import { ArbolOptimo, casilla, nodosDe, costeDelArbol } from './modelo.js';
import { dibujar } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const poner = (valor, veces) => ['poner', { valor, veces }];
/** Las veces de 10, 20, 30... en ese orden. */
const ponerVeces = (...veces) => veces.map((n, i) => poner((i + 1) * 10, n));
const quitar = valor => ['quitar', { valor }];
const CALCULAR = ['calcular', {}];
const ARMAR = ['armar', {}];
const comparar = otro => ['comparar', { otro }];
const HACER_ARBOL = [CALCULAR, ARMAR];

const operaciones = {
	poner: {
		titulo: 'Poner valor', principal: true, ayuda: 'Añade un valor con las veces que se busca. Si ya estaba, cambia sus veces.',
		campos: [numero('valor', 'Valor', { min: 0 }), numero('veces', 'Veces', { min: 1, max: 99, proponer: (m, azar) => azar.entre(1, 20) })]
	},
	quitar: { titulo: 'Quitar', campos: [presente(m => m.valores(), { min: 0 })], frecuencia: 2 },
	calcular: { titulo: 'Calcular la tabla', ayuda: 'Encuentra el coste mínimo de cada tramo de valores' },
	armar: { titulo: 'Armar el árbol', ayuda: 'Lee en la tabla la raíz de cada tramo' },
	comparar: {
		titulo: 'Comparar con…', ayuda: 'Pone al lado otro árbol con los mismos valores',
		campos: [opcion('otro', 'Otro árbol', [['bajo', 'El más bajo'], ['voraz', 'El más buscado arriba'], ['fila', 'Insertados en orden']])]
	},
	vaciar: { titulo: 'Vaciar' }
};

const cumplen = mal => mal.length === 0 || mal;

/** Casillas a las que alguna raíz les daría un coste menor que el apuntado. */
function mejorables(m) {
	return m.datos.flatMap((_, i) => m.datos.map((_, j) => [i, j])).filter(([i, j]) => {
		if (i > j || !m.leer(i, j)) {
			return false;
		}
		const costes = m.datos.slice(i, j + 1).map((_, k) => m.costeDe(i, i + k - 1) + m.costeDe(i + k + 1, j) + m.pesoDe(i, j));
		return Math.min(...costes) !== m.costeDe(i, j);
	}).map(([i, j]) => casilla(i, j));
}

const reglas = [
	{ texto: 'Cada casilla rellena guarda el coste mínimo de su tramo: ninguna otra raíz lo baja.', revisar: m => cumplen(mejorables(m)) },
	{
		texto: 'El árbol es de búsqueda: leído de izquierda a derecha, sus valores van de menor a mayor.',
		revisar: m => cumplen(nodosDe(m.arbol).filter((n, i, todos) => i > 0 && todos[i - 1].v >= n.v))
	},
	{
		texto: 'El árbol completo cuesta lo que dice la casilla del tramo entero.',
		revisar: m => !m.completo || costeDelArbol(m.arbol) === m.costeDe(0, m.datos.length - 1)
	}
];

const escenarios = [
	{
		titulo: 'De la tabla al árbol', texto: 'Cuatro valores y cuántas veces se busca cada uno. La tabla prueba todas las raíces y el árbol sale de leerla.',
		preparar: ponerVeces(4, 2, 6, 3), mostrar: HACER_ARBOL,
		muestra: ['solos', 'diagonal', 'prueba.dosRamas', 'gana', 'tramo', 'fin', 'armar.raiz', 'armar.hijo', 'armar.fin']
	},
	{
		titulo: 'El más buscado no siempre va arriba', texto: 'El 10 es el que más se busca, pero con él de raíz los demás quedan muy abajo.',
		preparar: [...ponerVeces(10, 9, 8, 7), CALCULAR], mostrar: [ARMAR, comparar('voraz')], muestra: ['armar.hijo', 'otro.voraz', 'comparar.caro', 'comparar.donde']
	},
	{
		titulo: 'El más bajo no siempre es el mejor', texto: 'La mayoría de las búsquedas son del 10. Compensa subirlo aunque el árbol se alargue.',
		preparar: [...ponerVeces(30, 5, 3, 2, 1), ...HACER_ARBOL], mostrar: [comparar('bajo')], muestra: ['otro.bajo', 'comparar.caro', 'comparar.donde']
	},
	{
		titulo: 'Todos se buscan igual', texto: 'Sin favoritos hay muchos empates, y repartir los valores a partes iguales ya da el mejor árbol.',
		preparar: ponerVeces(2, 2, 2, 2), mostrar: [...HACER_ARBOL, comparar('bajo')], muestra: ['gana.empate', 'tramo.empate', 'otro.bajo']
	},
	{
		titulo: 'Cambian las búsquedas', texto: 'El 20 se pone de moda. Hay que volver a calcular, y el árbol cambia de forma.',
		preparar: [...ponerVeces(4, 2, 6), ...HACER_ARBOL], mostrar: [poner(20, 15), ...HACER_ARBOL], muestra: ['caduca.todo', 'poner.cambia', 'fin', 'armar.fin']
	}
];

const retos = [
	{
		titulo: 'El 10, a la raíz', texto: 'Cambia las veces de un solo valor para que el mejor árbol tenga el 10 arriba. Después calcula la tabla y arma el árbol.',
		preparar: ponerVeces(4, 2, 6, 3), limite: 3, pista: 'Un valor sube cuando se busca mucho más que los otros.', solucion: [poner(10, 20), ...HACER_ARBOL],
		logrado: ({ modelo }) => modelo.completo && modelo.arbol.v === 10 && modelo.datos.length === 4
			&& [4, 2, 6, 3].filter((veces, i) => modelo.datos[i].v !== (i + 1) * 10 || modelo.datos[i].veces !== veces).length === 1
	},
	{
		titulo: 'El favorito, abajo', texto: 'Con tres valores, consigue un mejor árbol cuya raíz no sea el valor que más se busca.', limite: 5,
		pista: 'Pon el favorito en un extremo y haz que los otros dos se busquen casi tanto como él.', solucion: [...ponerVeces(10, 9, 8), ...HACER_ARBOL],
		logrado: ({ modelo }) => modelo.completo && modelo.datos.length === 3 && modelo.arbol.veces < Math.max(...modelo.datos.map(d => d.veces))
	}
];

const casosLimite = [
	[CALCULAR, ARMAR, comparar('bajo'), quitar(5), ['vaciar', {}]],
	[poner(5, 1), ARMAR, comparar('fila'), ...HACER_ARBOL, comparar('voraz'), poner(5, 1), poner(5, 2), CALCULAR, quitar(8), quitar(5)],
	[...ponerVeces(1, 1), ...HACER_ARBOL, comparar('bajo'), comparar('fila'), comparar('voraz')],
	[...ponerVeces(1, 5, 1), ...HACER_ARBOL, comparar('voraz'), comparar('fila'), CALCULAR, ['vaciar', {}]],
	// Dos formas distintas con el mismo coste.
	[...ponerVeces(3, 2, 1), ...HACER_ARBOL, comparar('bajo'), comparar('voraz')],
	[...ponerVeces(3, 3), ...HACER_ARBOL, poner(20, 7), ...HACER_ARBOL, comparar('fila')],
	// Llena, con el árbol más alto posible y con el más ancho.
	[...ponerVeces(64, 32, 16, 8, 4, 2, 1), poner(99, 1), ...HACER_ARBOL, comparar('bajo'), comparar('fila')],
	[...Array.from({ length: 7 }, (_, i) => poner(993 + i, 99)), ...HACER_ARBOL, comparar('fila')]
];

export default definir({
	id: 'abb-optimo',
	textos,
	guia,
	estados: ['activo', 'comparando', 'nuevo', 'encontrado', 'frontera', 'solucion'],
	leyenda: { activo: 'La casilla de la que se habla', comparando: 'Las ramas que se suman', encontrado: 'La mejor', frontera: 'Tramos que tocan ahora', solucion: 'Donde más se ahorra' },
	variantes: {
		frecuencias: {
			titulo: 'Con frecuencias',
			resumen: 'Una tabla encuentra el mejor árbol a partir de las veces que se busca cada valor.',
			modelo: ArbolOptimo,
			dibujar, operaciones, reglas, escenarios, retos, casosLimite
		}
	}
});
