import { definir, numero, presente, lista } from '../../../nucleo/definir.js';
import { MonticuloBinomial, nodosDe } from './modelo.js';
import { dibujar } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const insertar = (...valores) => valores.map(valor => ['insertar', { valor }]);
const unir = (...valores) => ['unir', { valores }];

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
			const mal = m.raices().flatMap(nodosDe).flatMap(n => n.hijos.filter(h => h.dato.v < n.dato.v).map(h => h.dato));
			return mal.length === 0 || mal;
		}
	},
	{
		texto: 'No hay dos árboles del mismo orden.',
		revisar: m => {
			const raices = m.raices();
			const mal = raices.filter(r => raices.some(otra => otra !== r && otra.hijos.length === r.hijos.length));
			return mal.length === 0 || mal.map(r => r.dato);
		}
	},
	{
		texto: 'Los hijos de un nodo de orden 3 son de órdenes 2, 1 y 0; los de uno de orden 2, de órdenes 1 y 0, y así con todos.',
		revisar: m => {
			const mal = m.raices().flatMap(nodosDe).filter(n => n.hijos.some((h, i) => h.hijos.length !== n.hijos.length - 1 - i));
			return mal.length === 0 || mal.map(n => n.dato);
		}
	}
];

export default definir({
	id: 'monticulo-binomial',
	textos,
	guia,
	estados: ['activo', 'comparando', 'nuevo', 'borrar', 'encontrado'],
	variantes: {
		clasico: {
			titulo: 'Clásico',
			resumen: 'De mínimos: en la raíz de cada árbol está su menor valor.',
			modelo: MonticuloBinomial,
			dibujar,
			reglas,
			leyenda: { encontrado: 'Es el mínimo o se queda en su sitio' },
			contadores: { uniones: 'Uniones' },
			operaciones: {
				insertar: { titulo: 'Insertar', principal: true, campos: [numero()], ayuda: 'Suma 1 al tamaño' },
				extraer: { titulo: 'Sacar el mínimo', ayuda: 'Quita la menor de las raíces' },
				consultar: { titulo: 'Consultar el mínimo', ayuda: 'Mira las raíces sin sacar nada' },
				unir: {
					titulo: 'Unir con otro', ayuda: 'Suma un segundo montículo hecho con estos valores',
					campos: [lista('valores', 'Valores del otro', { maximo: 15, proponer: (m, azar) => Array.from({ length: azar.entre(2, 7) }, () => azar.entre(1, 99)) })]
				},
				disminuir: { titulo: 'Disminuir', ayuda: 'Cambia un valor por otro menor', campos: [presente(m => m.valores()), numero('nuevo', 'Nuevo valor')], proponer: proponerDisminuir },
				eliminar: { titulo: 'Eliminar', ayuda: 'Quita un valor cualquiera', campos: [presente(m => m.valores())] },
				vaciar: { titulo: 'Vaciar' }
			},
			escenarios: [
				{
					titulo: 'Una inserción en cadena', texto: 'Hay 7 valores, 111 en binario. Al sumar 1 se lleva una en cada columna.',
					preparar: insertar(14, 6, 21, 9, 17, 11, 25), mostrar: insertar(4), muestra: ['choque.dos', 'choque.une', 'suma.llevada']
				},
				{
					titulo: 'Unir dos montículos', texto: '7 valores más otros 5. En una columna llegan a coincidir tres árboles.',
					preparar: insertar(14, 6, 21, 9, 17, 11, 25), mostrar: [unir(8, 30, 3, 19, 12)], muestra: ['choque.dos', 'choque.tres', 'suma.llevada']
				},
				{
					titulo: 'Sacar el mínimo', texto: 'Al quitar una raíz, sus hijos son otro montículo que hay que sumar.',
					preparar: insertar(20, 8, 31, 5, 27, 13, 40, 18, 9, 24, 15, 33, 11), mostrar: [['extraer', {}]], muestra: ['minimo.gana', 'quitar.hijos', 'choque.une']
				},
				{
					titulo: 'Casi siempre sale barato', texto: 'Cuatro inserciones seguidas: dos no unen nada, una hace una unión y la última, tres.',
					preparar: insertar(10, 22, 7, 16), mostrar: insertar(12, 19, 5, 28), muestra: ['suma.sinChoque', 'choque.une']
				},
				{
					titulo: 'Un valor que baja', texto: 'El 26 pasa a ser 2 y sube por su árbol hasta la raíz.',
					preparar: insertar(26, 17, 21, 6, 14, 11, 25, 9), mostrar: [['disminuir', { valor: 26, nuevo: 2 }]], muestra: ['subir.cambio', 'subir.raiz']
				},
				{
					titulo: 'Eliminar uno cualquiera', texto: 'Se le da un valor menor que todos, sube hasta arriba y se saca.',
					preparar: insertar(26, 17, 21, 6, 14, 11, 25, 9, 30), mostrar: [['eliminar', { valor: 14 }]], muestra: ['eliminar.sube', 'eliminar.sale', 'quitar.hijos']
				}
			],
			retos: [
				{
					titulo: 'Un solo árbol', texto: 'Hay 5 valores en dos árboles. Con una sola operación, deja un único árbol con más nodos que ahora.',
					preparar: insertar(12, 5, 20, 8, 16), limite: 1, pista: 'Solo hay un árbol cuando el tamaño es 1, 2, 4, 8, 16… ¿Cuánto falta para el siguiente?',
					solucion: [unir(30, 7, 14)], logrado: ({ modelo }) => modelo.tamano > 5 && modelo.raices().length === 1
				},
				{
					titulo: 'Tres en la misma columna', texto: 'Hay 2 valores. Une otro montículo que haga coincidir tres árboles del mismo orden.',
					preparar: insertar(12, 5), limite: 2, pista: 'Una columna tiene tres árboles cuando los dos montículos tienen uno ahí y, además, se lleva otro de la anterior.',
					solucion: [...insertar(9), unir(4, 18, 7)], logrado: ({ claves }) => claves.includes('choque.tres')
				}
			],
			casosLimite: [
				[['extraer', {}], ['consultar', {}], ['disminuir', { valor: 1, nuevo: 0 }], ...insertar(5), ['consultar', {}], ['extraer', {}]],
				[unir(...Array.from({ length: 15 }, (_, i) => i)), unir(...Array.from({ length: 15 }, (_, i) => 30 - i)), ...insertar(7, 7), ['extraer', {}], unir(1, 2)],
				[...insertar(3, 3, 3, 3), ['disminuir', { valor: 3, nuevo: 3 }], ['eliminar', { valor: 3 }], ['extraer', {}], ['extraer', {}], ['extraer', {}]],
				[...insertar(6), ['disminuir', { valor: 6, nuevo: 2 }], ['eliminar', { valor: 2 }]],
				[...insertar(1, 2, 3, 4, 5), ['eliminar', { valor: 1 }], ['disminuir', { valor: 5, nuevo: 0 }]]
			]
		}
	}
});
