import { definir, numero, presente, posicion } from '../../../nucleo/definir.js';
import { Arreglo, ArregloEnMemoria, esGuardado } from './modelo.js';
import { dibujarFila, dibujarMemoria } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const con = (...valores) => valores.map(valor => ['insertarFinal', { valor }]);

/** Deja pedir también posiciones que no valen, para que se vea qué pasa. */
const cualquiera = (ultima, validas) => ({
	...posicion(ultima),
	proponer: (m, azar) => azar.entero(azar.real() < 0.85 ? Math.max(1, validas(m)) : ultima(m) + 1)
});

const enUso = cualquiera(m => m.capacidad, m => m.tamano);
const enMemoria = cualquiera(m => m.capacidad, m => m.capacidad);

const sinOrden = {
	titulo: 'Sin orden',
	resumen: 'Los valores se quedan donde se ponen, seguidos desde la posición 0. Las casillas libres van al final.',
	modelo: Arreglo,
	dibujar: dibujarFila,
	estados: ['activo', 'comparando', 'nuevo', 'encontrado', 'borrar', 'visitado', 'error'],
	leyenda: { activo: 'Lo que se mueve o se mira', nuevo: 'Entra', visitado: 'Ya mirado', borrar: 'Sale', error: 'No se puede' },
	parametros: { capacidad: { titulo: 'Capacidad', min: 4, max: 12, inicial: 8 } },
	contadores: { finales: 'Veces que se pregunta si ya se acabó' },
	operaciones: {
		insertarFinal: { titulo: 'Insertar al final', principal: true, campos: [numero()], ayuda: 'Va a la primera casilla libre' },
		insertarEn: { titulo: 'Insertar en…', frecuencia: 6, campos: [numero(), cualquiera(m => m.capacidad - 1, m => m.tamano + 1)], ayuda: 'Mueve a los demás para hacerle sitio en la posición que elijas.' },
		eliminarEn: { titulo: 'Eliminar en…', campos: [enUso], ayuda: 'Quita el de esa posición y mueve a los demás para tapar el hueco.' },
		eliminarRapido: { titulo: 'Eliminar rápido', frecuencia: 2, campos: [enUso], ayuda: 'Quita el de esa posición y lo tapa con el último. Cambia el orden.' },
		leer: { titulo: 'Leer', campos: [enUso], ayuda: 'Mira qué hay en una posición.' },
		escribir: { titulo: 'Escribir', campos: [numero(), enUso], ayuda: 'Cambia el valor de una posición.' },
		buscar: { titulo: 'Buscar', campos: [presente(m => m.valores())], ayuda: 'Mira casilla por casilla' },
		buscarCentinela: { titulo: 'Buscar con centinela', frecuencia: 2, campos: [presente(m => m.valores())], ayuda: 'Pone el valor al final para ahorrar preguntas' },
		vaciar: { titulo: 'Vaciar' }
	},
	reglas: [
		{
			texto: 'Los valores ocupan las primeras casillas, sin huecos, y el tamaño dice cuántas son.',
			revisar: m => {
				const mal = m.casillas.flatMap((d, i) => (esGuardado(d) === (i < m.tamano) ? [] : [`a[${i}]`]));
				return mal.length === 0 || mal;
			}
		},
		{ texto: 'El tamaño nunca pasa de la capacidad.', revisar: m => m.tamano <= m.capacidad }
	],
	escenarios: [
		{ titulo: 'Insertar en medio', texto: 'Los de detrás se apartan uno a uno, empezando por el último.', preparar: con(12, 7, 30, 5, 21), mostrar: [['insertarEn', { valor: 18, posicion: 1 }]], muestra: ['insertar.ultimo', 'correr', 'insertar.tapa'] },
		{
			titulo: 'Al final, al principio y uno de más', texto: 'Insertar al final no mueve a nadie. Al principio los mueve a todos. Y si está lleno, no entra.',
			parametros: { capacidad: 6 }, preparar: con(9, 14, 3, 25), mostrar: [['insertarFinal', { valor: 40 }], ['insertarEn', { valor: 8, posicion: 0 }], ['insertarFinal', { valor: 17 }]],
			muestra: ['insertar.final', 'correr', 'lleno']
		},
		{
			titulo: 'Eliminar sin perder el orden', texto: 'Los de detrás se mueven para tapar la casilla. Si se quita el último, no se mueve nadie.', preparar: con(12, 7, 30, 5, 21, 18),
			mostrar: [['eliminarEn', { posicion: 1 }], ['eliminarEn', { posicion: 4 }]], muestra: ['eliminar.vecino', 'correr', 'eliminar.tamano', 'eliminar.elUltimo']
		},
		{ titulo: 'Eliminar tapando con el último', texto: 'El mismo valor, con un solo movimiento. El orden cambia.', preparar: con(12, 7, 30, 5, 21, 18), mostrar: [['eliminarRapido', { posicion: 1 }]], muestra: ['eliminar.salta'] },
		{ titulo: 'Buscar algo que ya se quitó', texto: 'Su copia vieja sigue ahí, pero la búsqueda no llega hasta ella.', preparar: [...con(16, 4, 27, 11, 33), ['eliminarEn', { posicion: 4 }]], mostrar: [['buscar', { valor: 33 }]], muestra: ['buscar.distinto', 'buscar.soloCopia'] },
		{ titulo: 'Buscar con centinela', texto: 'Un valor de más al final hace que la búsqueda se pare sola.', preparar: con(16, 4, 27, 11), mostrar: [['buscarCentinela', { valor: 50 }]], muestra: ['centinela.pone', 'centinela.no'] }
	],
	retos: [
		{
			titulo: 'Mover solo a dos', texto: 'Inserta un valor de forma que se muevan exactamente dos.', preparar: con(6, 13, 22, 9, 31), limite: 1,
			pista: 'Se mueven todos los que quedan detrás del nuevo.', solucion: [['insertarEn', { valor: 50, posicion: 3 }]],
			logrado: ({ pasos }) => pasos.at(-1).clave === 'insertar.tamano' && pasos.at(-1).cuenta.movimientos === 2
		},
		{
			titulo: 'Fuera el primero, en un movimiento', texto: 'Quita el 14, que está en la posición 0, moviendo un solo valor. El orden da igual.', preparar: con(14, 8, 26, 3, 19), limite: 1,
			pista: 'El último puede ir a cualquier sitio.', solucion: [['eliminarRapido', { posicion: 0 }]],
			logrado: ({ modelo, claves }) => claves.includes('eliminar.salta') && !modelo.valores().includes(14)
		}
	],
	casosLimite: [
		[['eliminarEn', { posicion: 0 }], ['leer', { posicion: 0 }], ['buscar', { valor: 3 }], ['buscarCentinela', { valor: 3 }], ['vaciar', {}], ...con(3), ['eliminarEn', { posicion: 0 }], ['eliminarRapido', { posicion: 0 }]],
		[...con(1, 2, 3, 4, 5, 6, 7, 8, 9), ['insertarEn', { valor: 0, posicion: 0 }], ['buscarCentinela', { valor: 8 }], ['buscarCentinela', { valor: 99 }], ['eliminarEn', { posicion: 0 }]],
		[...con(5, 5, 5), ['insertarEn', { valor: 5, posicion: 1 }], ['buscar', { valor: 5 }], ['eliminarEn', { posicion: 1 }]],
		[...con(1, 2), ['insertarEn', { valor: 9, posicion: 5 }], ['leer', { posicion: 2 }], ['escribir', { valor: 9, posicion: 8 }], ['eliminarEn', { posicion: 200 }]]
	]
};

const direcciones = {
	titulo: 'Direcciones',
	resumen: 'La misma fila vista como memoria: dónde empieza cada posición y cómo se calcula sin buscarla.',
	modelo: ArregloEnMemoria,
	dibujar: dibujarMemoria,
	estados: ['activo', 'nuevo', 'encontrado', 'visitado', 'error'],
	leyenda: { encontrado: 'Leído', nuevo: 'Recién escrito', error: 'Fuera del arreglo' },
	parametros: {
		capacidad: { titulo: 'Capacidad', min: 4, max: 8, inicial: 6 },
		bytes: { titulo: 'Cada valor ocupa', opciones: [[2, '2 bytes'], [4, '4 bytes'], [8, '8 bytes']], inicial: 4 },
		base: { titulo: 'Base', opciones: [[1000, '1000'], [2048, '2048'], [5320, '5320']], inicial: 1000 }
	},
	operaciones: {
		leer: { titulo: 'Leer', principal: true, campos: [enMemoria], ayuda: 'De la posición a su dirección.' },
		escribir: { titulo: 'Escribir', campos: [numero(), enMemoria], ayuda: 'Calcula la dirección y cambia lo que hay.' },
		recorrer: { titulo: 'Recorrer', ayuda: 'De la primera a la última' }
	},
	reglas: [
		{ texto: 'La posición 0 empieza en la base.', revisar: m => m.direccion(0) === m.base },
		{ texto: 'Cada valor empieza justo donde acaba el anterior.', revisar: m => m.casillas.every((_, i) => i === 0 || m.direccion(i) === m.direccion(i - 1) + m.bytes) }
	],
	costes: [
		{ operacion: 'Leer o escribir una posición', medio: '1', peor: '1', porque: 'Una multiplicación y una suma, sin importar cuántos valores haya.' },
		{ operacion: 'Recorrerlo entero', medio: 'n', peor: 'n' }
	],
	memoria: 'la capacidad por los bytes de cada valor. Ninguna dirección se guarda: solo la base.',
	escenarios: [
		{ titulo: 'Dónde está la posición 3', texto: 'Una multiplicación y una suma llevan directamente a ella.', mostrar: [['leer', { posicion: 3 }]], muestra: ['memoria.salto', 'memoria.lee'] },
		{ titulo: '¿Por qué se empieza en 0?', texto: 'La posición cuenta los valores que hay delante.', mostrar: [['leer', { posicion: 0 }]], muestra: ['memoria.sinSalto'] },
		{ titulo: 'Valores más grandes', texto: 'Con 8 bytes por valor, la misma posición queda más lejos.', parametros: { capacidad: 6, bytes: 8, base: 2048 }, mostrar: [['escribir', { valor: 99, posicion: 5 }]], muestra: ['memoria.escribe'] },
		{ titulo: 'Una posición de más', texto: 'Con 6 casillas, la 6 no existe. La cuenta sale igual, y ese es el peligro.', mostrar: [['leer', { posicion: 6 }]], muestra: ['memoria.fuera'] },
		{ titulo: 'Recorrerlo entero', texto: 'De uno a otro, sumando siempre lo mismo.', mostrar: [['recorrer', {}]], muestra: ['recorrer.sigue', 'recorrer.fin'] }
	],
	retos: [
		{
			titulo: 'De la dirección a la posición', texto: 'Lee el valor que empieza en la dirección 1016.', limite: 1,
			pista: 'Mira cuánto hay desde la base y cuántos valores caben en ese tramo.', solucion: [['leer', { posicion: 4 }]],
			logrado: ({ pasos }) => pasos.at(-1).clave === 'memoria.lee' && pasos.at(-1).datos.direccion.texto === '1016'
		},
		{
			titulo: 'Un salto de 40 bytes', texto: 'Escribe un valor saltando exactamente 40 bytes desde la base.', parametros: { capacidad: 8, bytes: 8, base: 5320 }, limite: 1,
			pista: 'Cada valor ocupa 8 bytes.', solucion: [['escribir', { valor: 77, posicion: 5 }]],
			logrado: ({ pasos }) => pasos.at(-1).clave === 'memoria.escribe' && pasos.at(-1).datos.salto.texto === '40'
		}
	],
	casosLimite: [[['escribir', { valor: -999, posicion: 0 }], ['escribir', { valor: 5, posicion: 6 }], ['leer', { posicion: 300 }], ['recorrer', {}]]]
};

export default definir({ id: 'arreglo', textos, guia, variantes: { 'sin-orden': sinOrden, direcciones } });
