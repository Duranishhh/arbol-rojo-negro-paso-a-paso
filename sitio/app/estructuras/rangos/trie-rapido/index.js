import { definir, numero } from '../../../nucleo/definir.js';
import { TrieRapido, CIFRAS, TOTAL } from './modelo.js';
import { dibujar } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const limites = { titulo: 'Número', min: 0, max: TOTAL - 1 };
const cualquiera = numero('valor', 'Número', limites);
const deDentro = numero('valor', 'Número', {
	...limites,
	proponer: (m, azar) => {
		const dentro = m.hojas().map(h => h.v);
		return dentro.length > 0 && azar.real() < 0.7 ? azar.elegir(dentro) : azar.entero(TOTAL);
	}
});

const insertar = (...valores) => valores.map(valor => ['insertar', { valor }]);
const eliminar = (...valores) => valores.map(valor => ['eliminar', { valor }]);
const todos = Array.from({ length: TOTAL }, (_, n) => n);

const internos = m => m.tablas.slice(0, CIFRAS).flatMap(Object.values);

/** En las tablas están los prefijos de cada número, y ninguno más. */
function prefijosJustos(m) {
	const hacenFalta = new Set(['', ...m.hojas().flatMap(h => Array.from(h.prefijo, (_, i) => h.prefijo.slice(0, i + 1)))]);
	const mal = internos(m).filter(n => !hacenFalta.delete(n.prefijo));
	m.hojas().forEach(h => hacenFalta.delete(h.prefijo));
	hacenFalta.forEach(prefijo => mal.push(`tabla${prefijo.length}`));
	return mal.length === 0 || mal;
}

function listaEnOrden(m) {
	const hojas = m.hojas();
	const mal = hojas.filter((h, i) => h.ant !== (hojas[i - 1] || null) || h.sig !== (hojas[i + 1] || null));
	return mal.length === 0 || mal;
}

/** Con un hijo, un atajo al mayor o al menor de debajo; con dos, ninguno. */
function atajosCorrectos(m) {
	const mal = internos(m).filter(n => {
		const debajo = m.hojas().filter(h => h.prefijo.startsWith(n.prefijo));
		const [cero, uno] = n.hijos;
		const esperado = Boolean(cero) === Boolean(uno) ? null : cero ? debajo.at(-1) : debajo[0];
		return n.atajo !== esperado;
	});
	return mal.length === 0 || mal;
}

export default definir({
	id: 'trie-rapido',
	textos,
	guia,
	estados: ['activo', 'comparando', 'nuevo', 'encontrado', 'borrar'],
	variantes: {
		xfast: {
			titulo: 'Números de 4 cifras',
			resumen: 'Los números del 0 al 15 en binario, con una tabla de prefijos por nivel.',
			modelo: TrieRapido,
			dibujar,
			contadores: { preguntas: 'Preguntas a tablas', saltos: 'Enlaces seguidos', creados: 'Nodos creados' },
			leyenda: { comparando: 'Se pregunta en esta tabla' },
			operaciones: {
				insertar: { titulo: 'Insertar', principal: true, campos: [cualquiera], ayuda: 'Guarda un número y sus prefijos' },
				siguiente: { titulo: 'Siguiente', campos: [cualquiera], ayuda: 'El menor de los que son mayores' },
				anterior: { titulo: 'Anterior', campos: [cualquiera], ayuda: 'El mayor de los que son menores' },
				consultar: { titulo: 'Consultar', frecuencia: 2, campos: [deDentro], ayuda: 'Dice si está' },
				eliminar: { titulo: 'Eliminar', frecuencia: 7, campos: [deDentro], ayuda: 'Quita un número y los prefijos que sobren' },
				vaciar: { titulo: 'Vaciar' }
			},
			reglas: [
				{ texto: 'En las tablas están todos los prefijos de cada número, y ninguno de más.', revisar: prefijosJustos },
				{ texto: 'La lista de abajo pasa por todos los números, de menor a mayor.', revisar: listaEnOrden },
				{ texto: 'Cada nodo con un hueco tiene su atajo, y lleva al número correcto.', revisar: atajosCorrectos }
			],
			escenarios: [
				{
					titulo: 'El siguiente de uno que no está', texto: 'Dos preguntas a las tablas, un atajo y un paso por la lista. Nadie baja desde la raíz.',
					preparar: insertar(1, 4, 5, 10, 13), mostrar: [['siguiente', { valor: 7 }]], muestra: ['buscar.esta', 'buscar.faltaFin', 'atajo.nodo', 'sig.enLista']
				},
				{
					titulo: 'Cuando el atajo acierta', texto: 'Si el hijo que falta es el 0, el atajo lleva directamente al siguiente.',
					preparar: insertar(1, 4, 5, 10, 13), mostrar: [['siguiente', { valor: 12 }]], muestra: ['atajo.nodo', 'sig.justo']
				},
				{
					titulo: 'Insertar un número', texto: 'Entra en la lista, crea los prefijos que faltan y pone al día los atajos.',
					preparar: insertar(1, 9, 12, 13), mostrar: insertar(2), muestra: ['insertar.entre', 'insertar.camino', 'insertar.sinHueco', 'insertar.atajosNuevos', 'insertar.atajoMejora']
				},
				{
					titulo: 'Eliminar un número', texto: 'Se van con él los prefijos que nadie más usa, y los atajos buscan otro destino.',
					preparar: insertar(1, 2, 9, 12, 13), mostrar: eliminar(2), muestra: ['eliminar.enlazaDos', 'eliminar.atajoCambia', 'eliminar.poda', 'eliminar.atajoNuevo']
				},
				{
					titulo: 'Ni la primera cifra', texto: 'Ningún número empieza por 1. Aun así, la raíz sabe quién es el vecino del 14.',
					preparar: insertar(1, 4, 5), mostrar: [['anterior', { valor: 14 }]], muestra: ['buscar.falta', 'atajo.raiz', 'ant.justo']
				}
			],
			retos: [
				{
					titulo: 'Compartir caminos', texto: 'Guarda cuatro números de forma que entre la raíz y ellos solo haya cuatro prefijos.', limite: 4,
					pista: 'Cuanto más se parezcan al principio, más prefijos comparten.', solucion: insertar(8, 9, 10, 11),
					logrado: ({ modelo }) => modelo.hojas().length === 4 && internos(modelo).length === 5
				},
				{
					titulo: 'Un atajo que acierta', texto: 'Pregunta por el siguiente de un número que no esté y consigue que el atajo lleve justo a él.', limite: 1,
					preparar: insertar(3, 6, 7, 11, 14), pista: 'Busca un nodo al que le falte el hijo 0 y un número que quisiera bajar por ahí.', solucion: [['siguiente', { valor: 8 }]],
					logrado: ({ claves }) => claves.includes('sig.justo')
				}
			],
			casosLimite: [
				[['siguiente', { valor: 3 }], ['anterior', { valor: 3 }], ['consultar', { valor: 3 }], ...eliminar(3), ...insertar(6), ['siguiente', { valor: 6 }], ['anterior', { valor: 6 }], ...insertar(6), ...eliminar(6)],
				[...insertar(0, 15), ...todos.flatMap(valor => [['siguiente', { valor }], ['anterior', { valor }]]), ...eliminar(15, 0)],
				[...insertar(...todos.slice(0, 9)), ...eliminar(...todos.slice(0, 8))]
			]
		}
	}
});
