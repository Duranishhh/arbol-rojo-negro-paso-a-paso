import { definir, numero, texto, elemento } from '../../../nucleo/definir.js';
import { TorneoGanadores, TorneoPerdedores, gana } from './modelo.js';
import { dibujarGanadores, dibujarPerdedores } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const jugar = listas => ['jugar', { listas }];
const sacar = (veces = 1) => Array.from({ length: veces }, () => ['extraer', {}]);

const CUATRO = '3 8 15 / 5 7 20 / 1 4 12 / 6 10';
const OCHO = '7 21 / 12 14 / 9 30 / 4 11 / 16 18 / 5 25 / 13 19 / 8 10';

// ---- Campos -------------------------------------------------------------------

const VALORES = '[-−]?\\d{1,3}([\\s,]+[-−]?\\d{1,3}){0,3}';

function proponerListas(_, azar) {
	const larga = azar.entre(2, 4);
	return Array.from({ length: azar.entre(2, 8) }, () => (
		Array.from({ length: azar.entre(1, larga) }, () => azar.entre(1, 60)).sort((a, b) => a - b).join(' ')
	)).join(' / ');
}

const listas = texto('listas', 'Listas', {
	largo: 170, patron: new RegExp(`^\\s*${VALORES}(\\s*/\\s*${VALORES}){1,7}\\s*$`), proponer: proponerListas,
	ayuda: 'separa las listas con una barra, como en 3 8 / 5 7 / 1 9. De 2 a 8 listas, con 4 números cada una como mucho.'
});

// ---- Reglas -------------------------------------------------------------------

const ninguno = mal => mal.length === 0 || mal;

const campeonEsElMenor = {
	texto: 'El campeón es el menor de todas las hojas.',
	revisar: m => !m.campeon || m.hojas.every(d => !gana(d, m.campeon)) || [m.campeon]
};

/** Quién ganaría cada partido con las hojas de ahora, y quién lo perdería. */
function resultados(m) {
	const pasan = [...Array(m.ancho), ...m.hojas];
	const pierden = [];
	for (let i = m.ancho - 1; i >= 1; i--) {
		const [a, b] = [pasan[2 * i], pasan[2 * i + 1]];
		[pasan[i], pierden[i]] = gana(a, b) ? [a, b] : [b, a];
	}
	return { pasan, pierden };
}

/** Entre dos hojas agotadas da igual cuál sea cuál. */
const esElMismo = (a, b) => a.lista === b.lista || (a.v === Infinity && b.v === Infinity);

const cadaNodo = (texto, quien) => ({
	texto,
	revisar: m => {
		if (m.hojas.some(d => !d)) {
			return true;
		}
		const esperado = resultados(m)[quien];
		return ninguno(m.nodos.filter((d, i) => d && !esElMismo(d, esperado[i])));
	}
});

const unaSolaVez = {
	texto: 'Cada jugador está una sola vez a la derecha de las hojas: donde perdió o como campeón.',
	revisar: m => {
		const todos = [...m.nodos, ...m.pasan, m.campeon].filter(Boolean);
		return ninguno(todos.filter((d, i) => todos.findIndex(o => o.lista === d.lista) !== i));
	}
};

// ---- Operaciones --------------------------------------------------------------

const operaciones = {
	extraer: { titulo: 'Sacar al campeón', principal: true, ayuda: 'Sale el menor y se repite solo su camino' },
	mezclar: { titulo: 'Sacarlos a todos', frecuencia: 2, ayuda: 'Hasta agotar las listas, sin detenerse en cada partido' },
	jugar: { titulo: 'Nuevo torneo', campos: [listas], frecuencia: 5, ayuda: 'Los números de una lista van separados por espacios. Entre una lista y otra, una barra: 3 8 / 5 7 / 1 9.' },
	vaciar: { titulo: 'Vaciar' }
};

const cambiar = {
	titulo: 'Cambiar un valor', ayuda: 'Otro valor para el que está en una hoja',
	campos: [elemento('lista', 'Hoja', m => m.sePuedenCambiar().map(letra => [letra, `Lista ${letra}`])), numero('valor', 'Valor nuevo')]
};

const casosLimite = [
	[...sacar(), ['mezclar', {}], ['vaciar', {}], jugar('5 / 5'), ...sacar(3), ['mezclar', {}]],
	[jugar('4 4 / 4 4 / 4'), ...sacar(6)],
	[jugar('9 2 5 / 7 / 3 1'), ['mezclar', {}]],
	[jugar('1 / 2 / 3 / 4 / 5'), ...sacar(6)],
	[jugar('-5 0 / -7 -7 / 100 / 3 / 3 / 3 / 1 2 3 4 / 0'), ['mezclar', {}], ...sacar()]
];

const leyenda = {
	activo: 'El que pasa', comparando: 'Los que juegan', nuevo: 'Acaba de ocupar su hoja', encontrado: 'Campeón, o ya en la salida',
	borrar: 'El rastro del que se va', frontera: 'Partido por repetir'
};

// ---- Variantes ----------------------------------------------------------------

/** Los que han salido, por la letra de su lista. */
const seguidos = (m, cuantos) => m.salida.length >= cuantos && new Set(m.salida.slice(-cuantos).map(d => d.lista)).size === 1;

export default definir({
	id: 'arbol-torneo',
	textos,
	guia,
	estados: ['activo', 'comparando', 'nuevo', 'encontrado', 'borrar', 'frontera'],
	comun: { leyenda, casosLimite, contadores: { nodos: 'Nodos visitados al repetir' } },
	variantes: {
		ganadores: {
			titulo: 'De ganadores',
			resumen: 'Cada nodo guarda al que ganó allí. En la raíz está el campeón.',
			modelo: TorneoGanadores,
			dibujar: dibujarGanadores,
			costes: [...guia.costes, { operacion: 'Cambiar un valor', medio: 'log n', peor: 'log n', porque: 'Se repite un partido por ronda, los que hay entre esa hoja y la final.' }],
			operaciones: { extraer: operaciones.extraer, mezclar: operaciones.mezclar, cambiar, jugar: operaciones.jugar, vaciar: operaciones.vaciar },
			reglas: [cadaNodo('En cada nodo está el menor de los dos que llegan a él.', 'pasan'), campeonEsElMenor],
			escenarios: [
				{
					titulo: 'El torneo y su primer campeón', texto: 'Cuatro listas ordenadas. Se juega el torneo, sale el campeón y se repiten dos partidos de tres.',
					mostrar: [jugar(CUATRO), ...sacar()], muestra: ['jugar.hojas', 'ganar.final', 'sacar.repone', 'repetir.gana', 'repetir.final']
				},
				{
					titulo: 'Ocho listas, tres partidos', texto: 'De los siete partidos del cuadro, solo se repiten los del campeón que se va.',
					preparar: [jugar(OCHO)], mostrar: sacar(), muestra: ['sacar.repone', 'repetir.pierde']
				},
				{
					titulo: 'Una lista se acaba', texto: 'La lista C solo tenía un valor. En su lugar queda un ∞ que pierde todos los partidos.',
					preparar: [jugar('4 9 / 6 13 / 2 / 5 8')], mostrar: sacar(), muestra: ['sacar.agota', 'repetir.pierde']
				},
				{
					titulo: 'Cinco listas para ocho hojas', texto: 'El cuadro necesita parejas completas: las hojas que sobran se rellenan con ∞.',
					mostrar: [jugar('6 11 / 3 / 8 9 / 14 / 5 7')], muestra: ['jugar.relleno', 'ganar.ronda', 'ganar.solo']
				},
				{
					titulo: 'Mezclar hasta el final', texto: 'Los campeones van saliendo uno detrás de otro, y la salida queda ordenada.',
					preparar: [jugar('2 9 / 4 5 / 1 7 / 6')], mostrar: [['mezclar', {}]], muestra: ['mezclar.sale', 'mezclar.agota', 'mezclar.fin']
				},
				{
					titulo: 'Cambiar a un jugador cualquiera', texto: 'La hoja que cambia no es la del campeón. También basta con repetir su camino.',
					preparar: [jugar('5 8 / 9 / 3 6 / 7')], mostrar: [['cambiar', { lista: 'B', valor: 2 }]], muestra: ['cambiar.hoja', 'repetir.final']
				}
			],
			retos: [
				{
					titulo: 'Tres seguidos de la misma lista', texto: 'Prepara un torneo de cuatro listas en el que los tres primeros campeones salgan de la misma.', limite: 4,
					pista: 'Al salir uno, le sustituye el siguiente de su lista. Haz que también sea menor que todos los demás.',
					solucion: [jugar('10 20 / 1 2 3 / 11 21 / 12 22'), ...sacar(3)], logrado: ({ modelo }) => modelo.listas.length === 4 && modelo.salida.length === 3 && seguidos(modelo, 3)
				},
				{
					titulo: 'Destronar al campeón', texto: 'Cambia un solo valor, que no sea el del campeón, para que el campeón sea otro.', preparar: [jugar('5 8 / 9 / 3 6 / 7')], limite: 1,
					pista: 'El campeón vale 3. ¿Qué tendría que valer otro para ganar todos sus partidos?', solucion: [['cambiar', { lista: 'D', valor: 1 }]],
					logrado: ({ modelo, operaciones: hechas }) => hechas[0] === 'cambiar' && modelo.hojas[2].v === 3 && modelo.campeon.lista !== 2
				}
			],
			casosLimite: [...casosLimite, [jugar('1 / 5'), ...sacar(), ['cambiar', { lista: 'A', valor: 3 }], ['cambiar', { lista: 'B', valor: 5 }], ['cambiar', { lista: 'B', valor: -2 }]],
				[jugar('4 6 / 5'), ['cambiar', { lista: 'A', valor: 9 }], ['cambiar', { lista: 'A', valor: 5 }], ...sacar(3)]]
		},
		perdedores: {
			titulo: 'De perdedores',
			resumen: 'Cada nodo guarda al que perdió allí. El campeón va aparte.',
			modelo: TorneoPerdedores,
			dibujar: dibujarPerdedores,
			leyenda: { ...leyenda, activo: 'El que sigue adelante', comparando: 'El que se queda en el nodo' },
			operaciones,
			reglas: [cadaNodo('En cada nodo está el que pierde el partido que se juega allí.', 'pierden'), unaSolaVez, campeonEsElMenor],
			escenarios: [
				{
					titulo: 'Guardar a los que pierden', texto: 'El mismo torneo, pero en los nodos se quedan los perdedores. Al sacar al campeón, su relevo se mide con ellos.',
					mostrar: [jugar(CUATRO), ...sacar()], muestra: ['perder.partido', 'perder.campeon', 'aspira.gana', 'aspira.pierde', 'aspira.campeon']
				},
				{
					titulo: 'El que llega se queda por el camino', texto: 'En ocho listas, el relevo pierde y es el que estaba guardado quien sigue adelante.',
					preparar: [jugar(OCHO)], mostrar: sacar(), muestra: ['sacar.repone', 'aspira.pierde', 'aspira.campeon']
				},
				{
					titulo: 'Empates', texto: 'Cuando dos valen lo mismo, sigue adelante el de la lista que va antes.',
					preparar: [jugar('4 6 / 6 9 / 5 / 6')], mostrar: sacar(), muestra: ['aspira.empate']
				},
				{
					titulo: 'El final de la mezcla', texto: 'Quedan dos valores. Cuando sale el último, el campeón es ∞ y no hay más que hacer.',
					preparar: [jugar('1 7 / 3 / 9 / 2'), ...sacar(3)], mostrar: sacar(2), muestra: ['sacar.agota', 'aspira.nadie', 'fin']
				},
				{
					titulo: 'Mezclar hasta el final', texto: 'Las mismas comparaciones que con ganadores, pero sin mirar nunca la otra rama.',
					preparar: [jugar('2 9 / 4 5 / 1 7 / 6')], mostrar: [['mezclar', {}]], muestra: ['mezclar.sale', 'mezclar.fin']
				}
			],
			retos: [
				{
					titulo: 'Un relevo a la altura', texto: 'Prepara un torneo de ocho listas en el que, al salir el campeón, su relevo gane todos los partidos.', limite: 2,
					pista: 'El relevo es el segundo de la lista del campeón. Tiene que ser menor que los primeros de las otras siete.',
					solucion: [jugar('10 / 11 / 1 2 / 12 / 13 / 14 / 15 / 16'), ...sacar()],
					logrado: ({ modelo }) => modelo.listas.length === 8 && modelo.salida.length === 1 && modelo.campeon.lista === modelo.salida[0].lista && modelo.campeon.v < Infinity
				}
			]
		}
	}
});
