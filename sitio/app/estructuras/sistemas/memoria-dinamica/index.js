import { definir, numero, elemento } from '../../../nucleo/definir.js';
import { PrimerAjuste, MejorAjuste, casillas, fin } from './modelo.js';
import { Companeros } from './modelo-companeros.js';
import { dibujarLista, dibujarMitades } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const reservar = (...tamanos) => tamanos.map(valor => ['reservar', { valor }]);
const liberar = (...bloques) => bloques.map(bloque => ['liberar', { bloque }]);

const comun = {
	parametros: { casillas: { titulo: 'Memoria', opciones: [[16, '16 casillas'], [32, '32 casillas']], inicial: 16 } },
	operaciones: {
		reservar: {
			titulo: 'Reservar', principal: true, ayuda: 'Pide un bloque del tamaño escrito',
			campos: [numero('valor', 'Casillas', { min: 1, max: m => m.total, proponer: (m, azar) => azar.entre(1, azar.real() < 0.8 ? 6 : m.total) })]
		},
		liberar: { titulo: 'Liberar', campos: [elemento('bloque', 'Bloque', m => m.bloques.map(b => [b.id, `${b.v}, de ${casillas(b.usa)}`]))], ayuda: 'Devuelve un bloque. También puedes tocarlo.', frecuencia: 7 },
		vaciar: { titulo: 'Liberar todo' },
		explicar: { titulo: '¿Qué estoy viendo?', ayuda: 'Explica el dibujo pieza a pieza', frecuencia: 2 }
	}
};

const TODO_CUBIERTO = {
	texto: 'Bloques y huecos cubren toda la memoria sin pisarse.',
	revisar: m => m.trozos[0].inicio === 0 && fin(m.trozos.at(-1)) === m.total && m.trozos.every((t, i) => t.tam > 0 && (i === 0 || fin(m.trozos[i - 1]) === t.inicio))
};

/** Lo que comparten el primer y el mejor ajuste. */
const conLista = {
	dibujar: dibujarLista,
	contadores: { mirados: 'Huecos mirados' },
	reglas: [
		TODO_CUBIERTO,
		{
			texto: 'Nunca hay dos huecos pegados: si se tocan, se juntan.',
			revisar: m => {
				const pegados = m.trozos.filter((t, i) => t.libre && (m.trozos[i - 1]?.libre || m.trozos[i + 1]?.libre));
				return pegados.length === 0 || pegados;
			}
		},
		{
			texto: 'Las flechas pasan por todos los huecos, de izquierda a derecha.',
			revisar: m => {
				const enLista = [];
				for (let h = m.primero; h && enLista.length <= m.trozos.length; h = h.sig) {
					enLista.push(h);
				}
				return enLista.length === m.huecos.length && m.huecos.every((h, i) => h === enLista[i]);
			}
		}
	],
	memoria: 'el tamaño de cada bloque, apuntado a su lado. La lista va dentro de los propios huecos.'
};

const LIBERAR = { operacion: 'Liberar', mejor: '1', medio: 'n', peor: 'n', porque: 'Aquí n es el número de huecos. Se recorre la lista hasta encontrar el sitio del nuevo hueco. Juntarlo con sus vecinos es inmediato.' };

// Con los bloques puestos así quedan dos huecos, de 6 y de 5 casillas.
const huecosDe6y5 = [...reservar(6, 2, 5, 3), ...liberar('A', 'C')];

const casosLimite = [
	[['vaciar', {}], ['explicar', {}], ...reservar(16), ['explicar', {}], ...reservar(1), ...liberar('A', 'A'), ['explicar', {}]],
	[...reservar(99, 4, 4, 4, 4), ...liberar('Z', 'B', 'D', 'C'), ...reservar(12), ['vaciar', {}]],
	[...reservar(1, 1, 1, 1, 1, 1, 1, 1, 1), ...liberar('A', 'C', 'E', 'B', 'D')],
	{ parametros: { casillas: 32 }, acciones: Array.from({ length: 33 }, () => reservar(1)[0]) }
];

export default definir({
	id: 'memoria-dinamica',
	textos,
	guia,
	estados: ['activo', 'nuevo', 'encontrado', 'descartado', 'comparando', 'borrar'],
	leyenda: { encontrado: 'El hueco elegido', nuevo: 'Lo que se acaba de reservar o liberar', descartado: 'Aquí no', borrar: 'Se va a devolver', comparando: 'El compañero' },
	comun,
	variantes: {
		primero: {
			titulo: 'Primer ajuste',
			resumen: 'Se usa el primer hueco en el que quepa, sin mirar los demás.',
			modelo: PrimerAjuste,
			estados: ['activo', 'nuevo', 'encontrado', 'descartado', 'borrar'],
			...conLista,
			costes: [
				{ operacion: 'Reservar', mejor: '1', medio: 'n', peor: 'n', porque: 'Aquí n es el número de huecos, no el de casillas. Se para en cuanto aparece uno que sirva.' },
				LIBERAR
			],
			escenarios: [
				{
					titulo: 'El primero que sirva', texto: 'El primer hueco es pequeño. El segundo vale y ya no se mira el tercero, que era más justo.',
					preparar: [...reservar(2, 1, 6, 2, 4, 1), ...liberar('A', 'C', 'E')], mostrar: reservar(4), muestra: ['primero.corto', 'primero.cabe', 'colocar.sobra']
				},
				{
					titulo: 'Tres huecos que se hacen uno', texto: 'Al liberar el bloque de en medio se juntan los tres.',
					preparar: [...reservar(4, 3, 5, 4), ...liberar('A', 'C')], mostrar: [...liberar('B'), ...reservar(10)], muestra: ['liberar.hueco', 'unir.derecha', 'unir.tambien', 'primero.cabe']
				},
				{
					titulo: 'Hay sitio, pero no cabe', texto: 'Nueve casillas libres repartidas en tres huecos.',
					preparar: [...reservar(3, 2, 3, 2, 3, 3), ...liberar('A', 'C', 'E')], mostrar: reservar(5), muestra: ['primero.cortoUltimo', 'falla.separados']
				},
				{
					titulo: 'Gastar el hueco grande', texto: 'Un bloque de 5 rompe el hueco de 6, y luego el de 6 no cabe. Prueba lo mismo con el mejor ajuste.',
					preparar: huecosDe6y5, mostrar: reservar(5, 6), muestra: ['colocar.sobra', 'falla.separados']
				},
				{
					titulo: 'Devolver, paso a paso', texto: 'Sin vecinos libres, con uno a un lado y con uno al otro.',
					preparar: reservar(3, 3, 3, 3, 2, 2), mostrar: liberar('B', 'C', 'E', 'D'), muestra: ['unir.nadie', 'unir.izquierda', 'unir.tambien']
				}
			],
			retos: [
				{
					titulo: 'Sitio para siete', texto: 'La memoria está llena. Libera solo dos bloques y consigue que quepa uno de 7.', preparar: reservar(3, 4, 2, 4, 3), limite: 3,
					pista: 'Dos huecos solo se juntan si se tocan.', solucion: [...liberar('A', 'B'), ...reservar(7)],
					logrado: ({ modelo, operaciones }) => operaciones.filter(o => o === 'liberar').length === 2 && modelo.bloques.some(b => b.tam === 7)
				},
				{
					titulo: 'Libres, pero separadas', texto: 'Partiendo de la memoria vacía, consigue que una petición falle por estar las casillas libres repartidas.', limite: 7,
					pista: 'Llena la memoria con unos pocos bloques y devuelve dos que no se toquen.', solucion: [...reservar(5, 5, 6), ...liberar('A', 'C'), ...reservar(8)],
					logrado: ({ claves }) => claves.includes('falla.separados')
				}
			],
			casosLimite
		},
		mejor: {
			titulo: 'Mejor ajuste',
			resumen: 'Se miran todos los huecos y se usa aquel donde menos sobre.',
			modelo: MejorAjuste,
			estados: ['activo', 'nuevo', 'encontrado', 'descartado', 'borrar'],
			...conLista,
			leyenda: { activo: 'El mejor por ahora, o lo que acaba de cambiar', encontrado: 'El hueco elegido', nuevo: 'Lo que se acaba de reservar o liberar', descartado: 'Aquí no', borrar: 'Se va a devolver' },
			costes: [
				{ operacion: 'Reservar', mejor: '1', medio: 'n', peor: 'n', porque: 'Aquí n es el número de huecos. Hay que mirarlos todos, salvo que aparezca uno exacto.' },
				LIBERAR
			],
			escenarios: [
				{
					titulo: 'Donde menos sobre', texto: 'Hay que verlos todos para saber cuál es el más justo.',
					preparar: [...reservar(6, 1, 5, 1, 2, 1), ...liberar('A', 'C', 'E')], mostrar: reservar(3), muestra: ['mejor.primero', 'mejor.gana', 'mejor.corto', 'mejor.elegido']
				},
				{
					titulo: 'Uno exacto', texto: 'Si no sobra nada, no hace falta mirar los demás.',
					preparar: [...reservar(5, 2, 3, 2, 4), ...liberar('A', 'C', 'E')], mostrar: reservar(3), muestra: ['mejor.primero', 'mejor.justo', 'colocar.justo']
				},
				{
					titulo: 'Guardar el hueco grande', texto: 'El de 5 va a su hueco justo, y así el de 6 cabe después.',
					preparar: huecosDe6y5, mostrar: reservar(5, 6), muestra: ['mejor.primero', 'mejor.justo', 'colocar.justo']
				},
				{
					titulo: 'Restos que no sirven', texto: 'Aquí el mejor ajuste sale perdiendo: deja dos huecos de 1. Con el primer ajuste caben los tres.',
					preparar: huecosDe6y5, mostrar: reservar(4, 5, 2), muestra: ['mejor.gana', 'colocar.sobra', 'falla.separados']
				}
			],
			retos: [
				{
					titulo: 'Ni una migaja', texto: 'Hay huecos de 6 y de 5. Llénalos del todo con tres peticiones.', preparar: huecosDe6y5, limite: 3,
					pista: 'Piensa a qué hueco irá cada una: siempre al más justo.', solucion: reservar(5, 4, 2), logrado: ({ modelo }) => modelo.libres === 0
				}
			],
			casosLimite: [...casosLimite, [...reservar(5, 1, 5, 1, 4), ...liberar('A', 'C'), ...reservar(4, 6)]]
		},
		companeros: {
			titulo: 'Compañeros',
			resumen: 'Solo hay trozos de 1, 2, 4, 8… Se parten por la mitad y solo se juntan las dos mitades de un mismo trozo.',
			modelo: Companeros,
			dibujar: dibujarMitades,
			costes: [
				{ operacion: 'Reservar', mejor: '1', medio: 'log n', peor: 'log n', porque: 'Aquí n son las casillas de la memoria. Como mucho se parte una vez por cada tamaño, y hay muy pocos.' },
				{ operacion: 'Liberar', mejor: '1', medio: 'log n', peor: 'log n', porque: 'El compañero se calcula, no se busca. Como mucho se junta una vez por cada tamaño.' }
			],
			memoria: 'una lista de huecos por cada tamaño, más lo que sobra dentro de los bloques: puede ser casi la mitad.',
			reglas: [
				TODO_CUBIERTO,
				{
					texto: 'Cada trozo mide una potencia de 2 (1, 2, 4, 8…) y empieza en un múltiplo de su tamaño.',
					revisar: m => {
						const mal = m.trozos.filter(t => !Number.isInteger(Math.log2(t.tam)) || t.inicio % t.tam !== 0);
						return mal.length === 0 || mal;
					}
				},
				{
					texto: 'Nunca hay dos compañeros libres a la vez: se juntan.',
					revisar: m => {
						const mal = m.huecos.filter(h => h.tam < m.total && m.huecos.some(o => o !== h && o.tam === h.tam && Math.floor(o.inicio / (2 * o.tam)) === Math.floor(h.inicio / (2 * h.tam))));
						return mal.length === 0 || mal;
					}
				}
			],
			escenarios: [
				{
					titulo: 'Partir por la mitad', texto: 'Para un bloque de 3 se parte la memoria hasta llegar a un trozo de 4.',
					mostrar: reservar(3), muestra: ['compa.redondea', 'compa.unico', 'compa.parte', 'compa.sobra']
				},
				{
					titulo: 'Volver a juntarlo todo', texto: 'Una sola devolución deshace tres particiones.',
					preparar: reservar(2), mostrar: liberar('A'), muestra: ['compa.libre', 'compa.une', 'compa.sigue']
				},
				{
					titulo: 'Se tocan, pero no son compañeros', texto: 'Dos huecos iguales y pegados que no se juntan.',
					preparar: [...reservar(4, 4, 4, 4), ...liberar('B')], mostrar: [...liberar('C'), ...reservar(8)], muestra: ['compa.vecino', 'compa.separados']
				},
				{
					titulo: 'Elegir el hueco más pequeño', texto: 'Se usa el que obliga a partir menos.',
					preparar: [...reservar(4, 2, 7), ...liberar('A')], mostrar: reservar(2, 1), muestra: ['compa.elige', 'compa.entra', 'compa.unico', 'compa.parte']
				},
				{
					titulo: 'El compañero está partido', texto: 'Mientras quede algo en uso en la otra mitad, no se juntan.',
					preparar: reservar(4, 1, 2, 8), mostrar: liberar('A', 'B', 'C'), muestra: ['compa.partido', 'compa.une', 'compa.sigue']
				}
			],
			retos: [
				{
					titulo: 'Desperdiciar siete', texto: 'Con una sola petición, deja siete casillas reservadas que no use nadie.', limite: 1,
					pista: '¿Qué tamaño se le da a un bloque que pasa por muy poco de una potencia de 2?', solucion: reservar(9), logrado: ({ modelo }) => modelo.bloques.length === 1 && modelo.bloques[0].tam - modelo.bloques[0].usa === 7
				},
				{
					titulo: 'Ocho seguidas que no valen', texto: 'Partiendo de la memoria vacía, consigue dos huecos de 4 que se toquen y no se junten.', limite: 6,
					pista: 'Los compañeros van de dos en dos desde el principio: el primero con el segundo, el tercero con el cuarto.', solucion: [...reservar(4, 4, 4, 4), ...liberar('B', 'C')],
					logrado: ({ modelo }) => modelo.huecos.some(h => h.tam === 4 && modelo.huecos.some(o => o.tam === 4 && o.inicio === h.inicio + 4))
				}
			],
			casosLimite: [...casosLimite, [...reservar(16), ...liberar('A'), ...reservar(8, 8), ...liberar('A', 'B', 'C')], [...reservar(9, 1), ['explicar', {}], ...liberar('A')], [...reservar(4, 4, 4, 4), ...liberar('A', 'C'), ...reservar(3)]]
		}
	}
});
