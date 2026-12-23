import { definir, numero, presente, lista } from '../../../nucleo/definir.js';
import { MonticuloFibonacci, nodosDe, nodosMinimos } from './modelo.js';
import { dibujar } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const insertar = (...valores) => valores.map(valor => ['insertar', { valor }]);
const disminuir = (valor, nuevo) => ['disminuir', { valor, nuevo }];
const eliminar = (...valores) => valores.map(valor => ['eliminar', { valor }]);
const extraer = ['extraer', {}];

/** Un valor de los que hay y otro más pequeño por el que cambiarlo. */
function proponerDisminuir(m, azar) {
	const dentro = m.valores();
	const valor = dentro.length && azar.real() < 0.9 ? azar.elegir(dentro) : azar.entre(1, 99);
	return { valor, nuevo: azar.real() < 0.9 ? Math.max(-999, valor - azar.entre(1, 40)) : Math.min(999, valor + 5) };
}

const reglas = [
	{
		texto: 'Cada padre es menor o igual que sus hijos.',
		revisar: m => {
			const mal = m.nodos().filter(n => n.padre && n.v < n.padre.v);
			return mal.length === 0 || mal;
		}
	},
	{
		texto: 'El puntero al mínimo señala a la menor de las raíces.',
		revisar: m => {
			const menores = m.raices.filter(r => !m.minimo || r.v < m.minimo.v);
			return menores.length === 0 || menores;
		}
	},
	{
		texto: 'Un nodo con 2 hijos encabeza al menos 3 nodos, contándose él; con 3 hijos, 5; con 4, 8. Son los números de Fibonacci.',
		revisar: m => {
			const mal = m.nodos().filter(n => nodosDe(n).length < nodosMinimos(n.hijos.length));
			return mal.length === 0 || mal;
		}
	}
];

export default definir({
	id: 'monticulo-fibonacci',
	textos,
	guia,
	estados: ['activo', 'comparando', 'nuevo', 'borrar', 'encontrado'],
	variantes: {
		clasico: {
			titulo: 'Clásico',
			resumen: 'De mínimos: en la raíz de cada árbol está su menor valor.',
			modelo: MonticuloFibonacci,
			dibujar,
			reglas,
			contadores: { uniones: 'Uniones', cortes: 'Cortes' },
			leyenda: { encontrado: 'El mínimo' },
			ajustes: { deuda: { titulo: 'Mostrar la deuda', inicial: false } },
			operaciones: {
				insertar: { titulo: 'Insertar', principal: true, campos: [numero()], ayuda: 'Añade una raíz y nada más' },
				extraer: { titulo: 'Sacar el mínimo', ayuda: 'Quita el menor y une lo que estaba suelto', frecuencia: 6 },
				consultar: { titulo: 'Consultar el mínimo', ayuda: 'Mira adónde señala el puntero' },
				unir: {
					titulo: 'Unir con otro', ayuda: 'Engancha un segundo montículo con estos valores',
					campos: [lista('valores', 'Valores del otro', { maximo: 10, proponer: (m, azar) => Array.from({ length: azar.entre(2, 6) }, () => azar.entre(1, 99)) })]
				},
				disminuir: { titulo: 'Disminuir', ayuda: 'Cambia un valor por otro menor', campos: [presente(m => m.valores()), numero('nuevo', 'Nuevo valor')], proponer: proponerDisminuir, frecuencia: 10 },
				eliminar: { titulo: 'Eliminar', ayuda: 'Quita un valor cualquiera', campos: [presente(m => m.valores())] },
				vaciar: { titulo: 'Vaciar' }
			},
			escenarios: [
				{
					titulo: 'La extracción lo paga todo', texto: 'Insertar cuesta dos pasos. Al sacar el mínimo aparece todo el trabajo aplazado.',
					preparar: insertar(23, 7, 21, 17, 24, 30, 12), mostrar: [...insertar(3), extraer], muestra: ['insertar.raiz', 'consolidar.choca', 'consolidar.minimo']
				},
				{
					titulo: 'Un corte y luego otro', texto: 'Dos hijos del mismo nodo bajan de valor. Con el primero, el padre queda marcado; con el segundo, también se corta.',
					preparar: [...insertar(4, 31, 16, 25, 9, 28, 14, 35, 1), extraer], mostrar: [disminuir(28, 6), disminuir(14, 5)], muestra: ['corte.hecho', 'cascada.marca', 'cascada.corta']
				},
				{
					titulo: 'Cortes en cascada', texto: 'Hay dos nodos marcados, uno encima del otro. Un solo cambio acaba en tres cortes.',
					preparar: [...insertar(2, 30, 12, 21, 8, 27, 15, 40, 5, 33, 18, 24, 10, 29, 16, 37, 1), extraer, ...eliminar(30, 12, 8, 21, 27), disminuir(29, 7), disminuir(33, 4)],
					mostrar: [disminuir(16, 1)], muestra: ['cascada.corta', 'cascada.raiz', 'minimo.cambia']
				},
				{
					titulo: 'Un árbol que es una cadena', texto: 'Tres inserciones, una extracción y un borrado alargan la cadena en un nodo. Un árbol binomial nunca tendría esta forma.',
					preparar: [...insertar(40, 50, 1), extraer, ...insertar(30, 35, 2), extraer, ['eliminar', { valor: 35 }]],
					mostrar: [...insertar(20, 25, 3), extraer, ['eliminar', { valor: 25 }]], muestra: ['consolidar.une', 'corte.hecho', 'eliminar.sale', 'consolidar.sola']
				},
				{
					titulo: 'Unir sin esfuerzo', texto: 'Dos listas de raíces se enganchan y solo se comparan los dos mínimos.',
					preparar: [...insertar(11, 26, 19, 8, 32, 5), extraer], mostrar: [['unir', { valores: [14, 3, 27, 20] }]], muestra: ['unir.llega', 'unir.encadena', 'minimo.cambia']
				}
			],
			retos: [
				{
					titulo: 'Provoca una cascada', texto: 'Con dos operaciones como mucho, consigue que se corte un nodo cuyo valor no has cambiado.',
					preparar: [...insertar(6, 30, 18, 27, 11, 34, 20, 41, 2), extraer], limite: 2,
					pista: 'Un nodo se corta solo cuando pierde su segundo hijo. Busca uno con padre y dos hijos.',
					solucion: [disminuir(34, 9), disminuir(20, 8)], logrado: ({ claves }) => claves.includes('cascada.corta')
				},
				{
					titulo: 'Ocho en un árbol', texto: 'Hay siete raíces sueltas. En tres operaciones, deja un solo árbol con ocho valores.',
					preparar: insertar(13, 22, 9, 35, 17, 28, 40), limite: 3,
					pista: 'Solo se unen árboles al sacar el mínimo. ¿Cuántos valores tiene que haber justo antes?',
					solucion: [...insertar(50, 60), extraer], logrado: ({ modelo }) => modelo.tamano === 8 && modelo.raices.length === 1
				}
			],
			casosLimite: [
				[extraer, ['consultar', {}], disminuir(3, 1), ['eliminar', { valor: 3 }], ...insertar(5), ['consultar', {}], extraer],
				[['unir', { valores: [8, 3, 5] }], extraer, extraer, extraer],
				Array.from({ length: 21 }, (_, i) => ['insertar', { valor: 40 - i }]),
				[...insertar(3, 3, 3, 3, 3), extraer, disminuir(3, 3), disminuir(3, 2), ['eliminar', { valor: 3 }], extraer, extraer, extraer]
			]
		}
	}
});
