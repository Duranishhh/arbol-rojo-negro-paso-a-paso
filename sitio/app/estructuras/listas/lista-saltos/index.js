import { definir, numero, presente, opcion } from '../../../nucleo/definir.js';
import { SaltosAzar, SaltosPerfecta, TOPE } from './modelo.js';
import { enFila, enColumna } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const insertar = (...valores) => valores.map(valor => ['insertar', { valor }]);
/** Pares de valor y altura: así los ejemplos no dependen de la moneda. */
const torres = (...pares) => pares.map(([valor, altura]) => ['insertarCon', { valor, altura: String(altura) }]);
const deUnNivel = (...valores) => torres(...valores.map(v => [v, 1]));

// El ejemplo del artículo de William Pugh, que inventó esta estructura.
const DE_PUGH = torres([3, 1], [6, 4], [7, 1], [9, 2], [12, 1], [19, 1], [21, 1], [25, 3], [26, 1]);

const cuantasAlturas = Array.from({ length: TOPE }, (_, i) => [String(i + 1), i === 0 ? '1 nivel' : `${i + 1} niveles`]);
const culpables = lista => lista.length === 0 || lista;

/** Llama a mirar(nodos, nivel) por cada nivel y junta los que incumplen. */
const porNiveles = (m, mirar) => culpables([...new Set(Array.from({ length: m.niveles }, (_, i) => mirar(m.enNivel(i + 1), i + 1)).flat())]);

const vistas = { fila: { titulo: 'En fila', dibujar: enFila }, columna: { titulo: 'En columna', dibujar: enColumna } };

const reglas = [
	{ texto: 'Cada nivel está en orden, de menor a mayor.', revisar: m => porNiveles(m, (nodos, k) => nodos.filter(n => n.sig[k - 1] && n.v >= n.sig[k - 1].v)) },
	{
		texto: 'Quien está en un nivel está también en todos los de abajo.',
		revisar: m => porNiveles(m, (nodos, k) => (k === 1 ? [] : nodos.filter(n => !m.enNivel(k - 1).includes(n))))
	}
];

export default definir({
	id: 'lista-saltos',
	textos,
	guia,
	estados: ['activo', 'comparando', 'nuevo', 'borrar', 'encontrado', 'solucion', 'frontera', 'error'],
	comun: {
		dibujar: enFila,
		vistas,
		vistaMovil: 'columna',
		leyenda: { solucion: 'Camino recorrido', frontera: 'Donde se bajó en cada nivel' },
		reglas
	},
	variantes: {
		azar: {
			titulo: 'Con moneda',
			estados: ['activo', 'comparando', 'nuevo', 'borrar', 'encontrado', 'solucion', 'frontera'],
			resumen: 'La altura de cada nodo se sortea al insertarlo.',
			modelo: SaltosAzar,
			operaciones: {
				insertar: { titulo: 'Insertar', principal: true, campos: [numero()], ayuda: 'Una moneda decide la altura' },
				insertarCon: { titulo: 'Insertar con altura', campos: [numero(), opcion('altura', 'Altura', cuantasAlturas)], ayuda: 'Eliges tú la altura, sin moneda' },
				buscar: { titulo: 'Buscar', campos: [presente(m => m.nodos.map(n => n.v))] },
				eliminar: { titulo: 'Eliminar', campos: [presente(m => m.nodos.map(n => n.v))] },
				vaciar: { titulo: 'Vaciar' }
			},
			costes: [
				{ operacion: 'Buscar', medio: 'log n', peor: 'n', porque: 'Lo normal es el tiempo medio. El peor caso pide una mala suerte enorme: que casi todas las torres salgan igual de altas.' },
				{ operacion: 'Insertar', medio: 'log n', peor: 'n', porque: 'Casi todo es buscar el sitio. De media se enlazan solo 2 niveles.' },
				{ operacion: 'Eliminar', medio: 'log n', peor: 'n' },
				{ operacion: 'Recorrer en orden', medio: 'n', peor: 'n', porque: 'Basta con seguir el nivel 1.' }
			],
			memoria: 'de media, unos 2 enlaces por nodo: todos tienen 1, la mitad tiene otro más, la cuarta parte otro…',
			escenarios: [
				{ titulo: 'Insertar el 17', texto: 'Se busca su sitio bajando de nivel, se sortea su altura y se engancha en cada nivel.', preparar: DE_PUGH, mostrar: insertar(17), muestra: ['ir.avanza', 'ir.baja', 'moneda.cara', 'moneda.cruz', 'enganchar.previo', 'insertar.fin'] },
				{ titulo: 'Buscar uno que está y otro que no', texto: 'El 26 se alcanza a saltos. Del 20 solo se sabe que falta al llegar al nivel 1.', preparar: DE_PUGH, mostrar: [['buscar', { valor: 26 }], ['buscar', { valor: 20 }]], muestra: ['ir.bajaFin', 'buscar.si', 'llega.mayor', 'buscar.no'] },
				{ titulo: 'Quitar la torre más alta', texto: 'El 6 está en los cuatro niveles. Al quitarlo, el de arriba se queda vacío.', preparar: DE_PUGH, mostrar: [['eliminar', { valor: 6 }]], muestra: ['ir.bajaIgual', 'quitar.nivel', 'quitar.libera', 'quitar.recorta'] },
				{ titulo: 'Desde cero', texto: 'La cabecera crece cuando llega una torre más alta que las demás.', mostrar: torres([20, 1], [10, 3]), muestra: ['insertar.vacia', 'insertar.crece', 'enganchar.alFinal'] },
				{ titulo: 'Mala suerte: todo cruces', texto: 'Sin torres altas no hay atajos, y se recorre como una lista corriente.', preparar: deUnNivel(5, 10, 15, 20, 25, 30, 35), mostrar: [['buscar', { valor: 35 }]], muestra: ['ir.avanza', 'buscar.si'] }
			],
			retos: [
				{
					titulo: 'Un atajo a medida', texto: 'Todas las torres miden 1. Inserta un nodo que permita encontrar el 80 con solo 2 comparaciones, y búscalo.', preparar: deUnNivel(10, 20, 30, 40, 50, 60, 70, 80), limite: 2,
					pista: 'Hace falta una torre de al menos 2 niveles que esté justo antes del 80.', solucion: [...torres([75, 2]), ['buscar', { valor: 80 }]],
					logrado: ({ claves, pasos }) => claves.at(-1) === 'buscar.si' && String(pasos.at(-1).datos.valor.texto) === '80' && pasos.at(-1).cuenta.comparaciones === 2
				},
				{
					titulo: 'Baja dos pisos', texto: 'Quita un solo nodo para que la cabecera pase de 4 niveles a 2.', preparar: torres([5, 1], [12, 2], [18, 4], [24, 1], [30, 2]), limite: 1,
					pista: 'La cabecera es tan alta como la mayor de las torres.', solucion: [['eliminar', { valor: 18 }]],
					logrado: ({ modelo, claves }) => claves.includes('quitar.recorta') && modelo.niveles === 2
				}
			],
			casosLimite: [
				[['buscar', { valor: 1 }], ['eliminar', { valor: 1 }], ['vaciar', {}], ...insertar(5, 5), ['eliminar', { valor: 5 }]],
				[...torres([5, 4]), ['buscar', { valor: 9 }], ['buscar', { valor: 1 }], ['eliminar', { valor: 5 }]],
				[...insertar(...Array.from({ length: 13 }, (_, i) => 13 - i)), ['eliminar', { valor: 13 }], ['vaciar', {}]],
				[...insertar(-999, 999, 0), ['eliminar', { valor: -999 }], ['eliminar', { valor: 7 }]]
			]
		},
		perfecta: {
			titulo: 'Perfecta',
			estados: ['activo', 'comparando', 'nuevo', 'borrar', 'encontrado', 'solucion', 'frontera', 'error'],
			resumen: 'La altura depende del puesto, no de la suerte. A cambio, casi cualquier cambio obliga a rehacer niveles.',
			modelo: SaltosPerfecta,
			reglas: [...reglas, { texto: 'Cada torre tiene la altura que le toca por su puesto.', revisar: m => culpables(m.descolocados()) }],
			operaciones: {
				insertar: { titulo: 'Insertar', principal: true, campos: [numero()], ayuda: 'Si no va al final, se rehacen los niveles' },
				buscar: { titulo: 'Buscar', campos: [presente(m => m.nodos.map(n => n.v))] },
				eliminar: { titulo: 'Eliminar', campos: [presente(m => m.nodos.map(n => n.v))] },
				vaciar: { titulo: 'Vaciar' }
			},
			costes: [
				{ operacion: 'Buscar', medio: 'log n', peor: 'log n', porque: 'Cada nivel descarta más o menos la mitad de lo que queda, como la búsqueda binaria. Sin suerte de por medio.' },
				{ operacion: 'Insertar', mejor: 'log n', medio: 'n', peor: 'n', porque: 'El mejor caso es insertar al final: nadie cambia de puesto.' },
				{ operacion: 'Eliminar', mejor: 'log n', medio: 'n', peor: 'n', porque: 'El mejor caso es quitar el último: nadie cambia de puesto.' }
			],
			memoria: 'casi 2 enlaces por nodo: todos tienen 1, uno de cada dos tiene otro, uno de cada cuatro otro más…',
			escenarios: [
				{ titulo: 'Buscar por mitades', texto: 'El 40 está en el centro. Desde ahí, cada nivel que se baja parte en dos lo que queda.', preparar: insertar(10, 20, 30, 40, 50, 60, 70), mostrar: [['buscar', { valor: 70 }]], muestra: ['ir.avanza', 'buscar.si'] },
				{ titulo: 'El precio de insertar en medio', texto: 'Entra el 25 y hay que rehacer todos los niveles de arriba.', preparar: insertar(10, 20, 30, 40, 50, 60, 70), mostrar: insertar(25), muestra: ['perfecta.seCorren', 'perfecta.desmonta', 'perfecta.nivel', 'perfecta.fin'] },
				{ titulo: 'Insertar al final sale barato', texto: 'El 80 ocupa el puesto 8 y le toca la torre más alta. Los demás se quedan como estaban.', preparar: insertar(10, 20, 30, 40, 50, 60, 70), mostrar: insertar(80), muestra: ['perfecta.final', 'insertar.crece', 'perfecta.dentro'] },
				{ titulo: 'Quitar uno del principio', texto: 'Todos los demás se adelantan un puesto y ninguna altura encaja ya.', preparar: insertar(10, 20, 30, 40, 50), mostrar: [['eliminar', { valor: 10 }]], muestra: ['quitar.nivel', 'perfecta.seAdelantan', 'perfecta.fin'] }
			],
			retos: [
				{
					titulo: 'Sin rehacer nada', texto: 'Inserta un valor sin que haya que rehacer los niveles.', preparar: insertar(10, 20, 30, 40), limite: 1,
					pista: 'Nadie tiene que cambiar de puesto.', solucion: insertar(50),
					logrado: ({ claves }) => claves.includes('perfecta.dentro')
				}
			],
			casosLimite: [
				[['buscar', { valor: 1 }], ['eliminar', { valor: 1 }], ['vaciar', {}], ...insertar(5, 5, 3), ['eliminar', { valor: 3 }], ['eliminar', { valor: 5 }]],
				[...insertar(...Array.from({ length: 13 }, (_, i) => 13 - i)), ['eliminar', { valor: 13 }], ['vaciar', {}]],
				[...insertar(1, 2, 3, 4), ['eliminar', { valor: 4 }], ['eliminar', { valor: 9 }]]
			]
		}
	}
});
