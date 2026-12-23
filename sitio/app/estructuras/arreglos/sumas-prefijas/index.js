import { definir, numero, posicion, lista } from '../../../nucleo/definir.js';
import { SumasPrefijas } from './modelo.js';
import { Diferencias } from './modelo-diferencias.js';
import { SumasDelPlano } from './modelo-plano.js';
import { dibujarSumas, dibujarDiferencias } from './dibujo.js';
import { dibujarPlano } from './dibujo-plano.js';
import textos from './textos.js';
import guia from './guia.js';

const valor = numero('valor', 'Valor', { min: -99, max: 99 });
const valores = lista('valores', 'Valores', { maximo: 10, min: -99, max: 99 });

/** Los dos bordes de un tramo. Las propuestas caen cada una en su mitad. */
const tramo = (cuantas, [desde, tituloDesde], [hasta, tituloHasta]) => [
	{ ...posicion(m => cuantas(m) - 1, tituloDesde, desde), proponer: (m, azar) => azar.entero(Math.ceil(cuantas(m) / 2)) },
	{ ...posicion(m => cuantas(m) - 1, tituloHasta, hasta), proponer: (m, azar) => cuantas(m) - 1 - azar.entero(Math.ceil(cuantas(m) / 2)) }
];

const deFila = tramo(m => m.valores.length, ['desde', 'Desde la posición'], ['hasta', 'Hasta la posición']);
const enPosicion = posicion(m => m.valores.length - 1);

/** Lo que tendría que haber en cada casilla, sumando desde cero. */
const sumaHasta = (datos, i) => datos.slice(0, i).reduce((s, d) => s + d.v, 0);

const sumas = {
	titulo: 'Sumas', resumen: 'Cada casilla de abajo guarda la suma de todo lo que tiene a su izquierda.',
	modelo: SumasPrefijas, dibujar: dibujarSumas,
	estados: ['activo', 'comparando', 'nuevo', 'encontrado', 'descartado', 'solucion', 'error'],
	operaciones: {
		sumar: { titulo: 'Sumar un tramo', principal: true, campos: deFila, ayuda: 'La suma entre dos posiciones, con una resta.' },
		cambiar: { titulo: 'Cambiar un valor', campos: [valor, enPosicion], ayuda: 'Hay que rehacer las sumas de su derecha.' },
		construir: { titulo: 'Construir', campos: [valores], ayuda: 'Pon tus valores y se calculan sus sumas.' }
	},
	reglas: [
		{ texto: 'Cada casilla de abajo es la suma de todos los valores que tiene a su izquierda.', revisar: m => culpables(m.sumas, i => sumaHasta(m.valores, i)) },
		{ texto: 'Hay una suma más que valores, y la primera es 0.', revisar: m => m.sumas.length === m.valores.length + 1 && (m.sumas[0]?.v ?? 0) === 0 }
	],
	escenarios: [
		{
			titulo: 'Construir y sumar un tramo', texto: 'Una pasada para prepararlo todo y, después, una resta.',
			mostrar: [['construir', { valores: [12, 9, 15, 10, 20, 11, 30] }], ['sumar', { desde: 2, hasta: 5 }]], muestra: ['construir.cero', 'acumular.suma', 'sumar.hasta', 'sumar.desde', 'sumar.resta']
		},
		{ titulo: 'Un tramo que empieza en 0', texto: 'Para esto sirve la primera casilla.', mostrar: [['sumar', { desde: 0, hasta: 3 }]], muestra: ['sumar.desdeCero', 'sumar.resta'] },
		{ titulo: 'Un solo valor', texto: 'Dos sumas vecinas se diferencian justo en lo que hay entre ellas.', mostrar: [['sumar', { desde: 4, hasta: 4 }]], muestra: ['sumar.pideUno', 'sumar.resta'] },
		{ titulo: 'Cambiar un valor sale caro', texto: 'Un cambio arriba obliga a rehacer todo lo de su derecha.', mostrar: [['cambiar', { valor: 50, posicion: 2 }], ['sumar', { desde: 1, hasta: 3 }]], muestra: ['cambiar.valor', 'acumular.resto', 'cambiar.fin'] }
	],
	retos: [
		{
			titulo: 'El tramo que suma 45', texto: 'Encuentra un tramo cuya suma sea exactamente 45. Tienes una sola oportunidad.', limite: 1,
			pista: 'Busca en la fila de abajo dos sumas que se lleven 45.', solucion: [['sumar', { desde: 2, hasta: 4 }]],
			logrado: ({ pasos }) => pasos.at(-1).clave === 'sumar.resta' && pasos.at(-1).datos.total.texto === '45'
		},
		{
			titulo: 'El cambio más barato', texto: 'Cambia un valor de forma que solo haya que rehacer una suma.', limite: 1,
			pista: 'Se rehacen las que están a su derecha.', solucion: [['cambiar', { valor: 40, posicion: 7 }]],
			logrado: ({ pasos }) => pasos.at(-1).clave === 'cambiar.fin' && pasos.at(-1).datos.cuantas.texto === '1'
		}
	],
	casosLimite: [
		[['construir', { valores: [5] }], ['sumar', { desde: 0, hasta: 0 }], ['cambiar', { valor: -99, posicion: 0 }], ['cambiar', { valor: -99, posicion: 0 }]],
		[['construir', { valores: [0, 0, 0] }], ['construir', { valores: Array(10).fill(-99) }], ['sumar', { desde: 9, hasta: 0 }], ['cambiar', { valor: 1, posicion: 9 }]],
		[['construir', { valores: [4, 4] }], ['sumar', { desde: 1, hasta: 1 }]]
	]
};

/** Las casillas ya calculadas que no valen lo que deberían. */
function culpables(datos, esperado) {
	const mal = datos.filter((d, i) => d && d.v !== esperado(i));
	return mal.length === 0 || mal;
}

const sumarA = (cambio, desde, hasta) => ['sumarTramo', { valor: cambio, desde, hasta }];

const diferencias = {
	titulo: 'Diferencias', resumen: 'Justo al revés: sumar algo a un tramo entero tocando solo dos casillas.',
	modelo: Diferencias, dibujar: dibujarDiferencias,
	estados: ['activo', 'comparando', 'nuevo', 'encontrado', 'visitado'],
	contadores: { cambios: 'Diferencias cambiadas' },
	operaciones: {
		sumarTramo: { titulo: 'Sumar a un tramo', principal: true, campos: [numero('valor', 'Cuánto', { min: -99, max: 99 }), ...deFila], ayuda: 'Le suma lo mismo a todas las posiciones del tramo.' },
		reconstruir: { titulo: 'Poner al día', ayuda: 'Acumula las diferencias y recupera los valores.' },
		leer: { titulo: 'Leer uno', campos: [enPosicion], ayuda: 'Cuánto vale una posición, sin poner al día las demás.' },
		construir: { titulo: 'Construir', frecuencia: 2, campos: [valores], ayuda: 'Pon tus valores y se calculan sus diferencias.' }
	},
	reglas: [
		{
			texto: 'Sumando las diferencias desde la izquierda sale lo que tiene que valer cada posición.',
			revisar: m => {
				let acumulado = 0;
				const mal = m.diferencias.filter((d, i) => {
					acumulado += d?.v ?? 0;
					return d && acumulado !== m.reales[i];
				});
				return mal.length === 0 || mal;
			}
		},
		{ texto: 'Los valores que no están atenuados están al día.', revisar: m => culpables(m.valores.map(d => (d.viejo ? null : d)), i => m.reales[i]) }
	],
	costes: [
		{ operacion: 'Sumar algo a un tramo', medio: '1', peor: '1', porque: 'Dos casillas, mida lo que mida el tramo.' },
		{ operacion: 'Poner al día los valores', medio: 'n', peor: 'n', porque: 'Una sola pasada, haya los cambios pendientes que haya.' },
		{ operacion: 'Leer un valor sin ponerlo al día', mejor: '1', medio: 'n', peor: 'n', porque: 'Hay que sumar todas las diferencias que tiene delante.' }
	],
	memoria: 'una diferencia por valor.',
	escenarios: [
		{ titulo: 'Sumar a un tramo y ponerlo al día', texto: 'Dos cambios abajo y una pasada para verlos arriba.', mostrar: [sumarA(6, 2, 4), ['reconstruir', {}]], muestra: ['tramo.entra', 'tramo.sale', 'reconstruir.suma', 'reconstruir.fin'] },
		{ titulo: 'De dónde salen las diferencias', texto: 'Cada una dice cuánto se sube o se baja al cruzar su raya.', mostrar: [['construir', { valores: [10, 14, 14, 9, 20, 20] }]], muestra: ['dif.primera', 'dif.resta', 'dif.resto'] },
		{ titulo: 'Tres sumas y una sola pasada', texto: 'Los cambios se apuntan todos antes de tocar los valores.', mostrar: [sumarA(5, 1, 4), sumarA(-3, 3, 6), sumarA(10, 2, 3), ['reconstruir', {}]], muestra: ['tramo.sale', 'reconstruir.suma', 'reconstruir.fin'] },
		{ titulo: 'Un tramo que llega al final', texto: 'Detrás no hay nadie: basta con un cambio.', mostrar: [sumarA(8, 5, 7)], muestra: ['tramo.sinSalida'] },
		{ titulo: 'Leer un solo valor', texto: 'Lo que se ahorra al sumar se paga al leer.', preparar: [sumarA(6, 2, 4)], mostrar: [['leer', { posicion: 4 }]], muestra: ['leer.pide', 'leer.total'] }
	],
	retos: [
		{
			titulo: 'Una torre', texto: 'Partiendo de seis ceros, consigue 0, 2, 5, 5, 2, 0 en tres operaciones, contando la de ponerlo al día.', preparar: [['construir', { valores: [0, 0, 0, 0, 0, 0] }]], limite: 3,
			pista: 'Un piso ancho debajo y otro más estrecho encima.', solucion: [sumarA(2, 1, 4), sumarA(3, 2, 3), ['reconstruir', {}]],
			logrado: ({ modelo }) => modelo.valores.map(d => (d.viejo ? '?' : d.v)).join() === '0,2,5,5,2,0'
		}
	],
	casosLimite: [
		[['reconstruir', {}], ['leer', { posicion: 0 }], sumarA(0, 1, 2), sumarA(7, 0, 0), ['reconstruir', {}], sumarA(-4, 7, 0), ['leer', { posicion: 0 }], ['reconstruir', {}]],
		[['construir', { valores: [5] }], sumarA(3, 0, 0), ['reconstruir', {}], ['construir', { valores: [1, 2] }], ['construir', { valores: [-99, 99, -99, 99, -99, 99, -99, 99, -99, 99] }], sumarA(99, 1, 1), sumarA(99, 1, 1), sumarA(-99, 2, 8), ['leer', { posicion: 9 }]]
	]
};

const plano = {
	titulo: 'En dos dimensiones', resumen: 'La suma de cualquier rectángulo, con cuatro casillas.',
	modelo: SumasDelPlano, dibujar: dibujarPlano,
	estados: ['activo', 'comparando', 'nuevo', 'encontrado', 'descartado', 'solucion', 'error'],
	parametros: { filas: { titulo: 'Filas', min: 2, max: 4, inicial: 3 }, columnas: { titulo: 'Columnas', min: 3, max: 5, inicial: 4 } },
	operaciones: {
		sumar: {
			titulo: 'Sumar un rectángulo', principal: true, ayuda: 'Se elige con sus dos filas y sus dos columnas de los bordes.',
			campos: [...tramo(m => m.filas, ['arriba', 'Desde la fila'], ['abajo', 'Hasta la fila']), ...tramo(m => m.columnas, ['izquierda', 'Desde la columna'], ['derecha', 'Hasta la columna'])]
		},
		cambiar: { titulo: 'Cambiar un valor', campos: [valor, posicion(m => m.filas - 1, 'Fila', 'fila'), posicion(m => m.columnas - 1, 'Columna', 'columna')], ayuda: 'Hay que rehacer las sumas de debajo y a la derecha.' },
		construir: { titulo: 'Construir', frecuencia: 2, ayuda: 'Vuelve a calcular la tabla de sumas, paso a paso.' }
	},
	reglas: [
		{
			texto: 'Cada suma cuenta todos los valores que hay por encima y a su izquierda.',
			revisar: m => {
				const mal = m.sumas.flatMap((fila, f) => fila.filter((d, c) => d && d.v !== m.valores.slice(0, f).reduce((s, v) => s + sumaHasta(v, c), 0)));
				return mal.length === 0 || mal;
			}
		},
		{ texto: 'La fila y la columna de más están llenas de ceros.', revisar: m => m.sumas.every((fila, f) => (fila[0]?.v ?? 0) === 0 && (f > 0 || fila.every(d => d.v === 0))) }
	],
	costes: [
		{ operacion: 'Construir la tabla', medio: 'n', peor: 'n', porque: 'Aquí n es el número de casillas: cuatro números por cada una.' },
		{ operacion: 'Sumar un rectángulo', medio: '1', peor: '1', porque: 'Cuatro casillas, tenga el tamaño que tenga.' },
		{ operacion: 'Cambiar un valor', mejor: '1', medio: 'n', peor: 'n', porque: 'Se rehace todo lo que queda debajo y a la derecha.' }
	],
	memoria: 'otra tabla como la de los valores, con una fila y una columna más.',
	escenarios: [
		{ titulo: 'Las cuatro esquinas', texto: 'Se quita lo que sobra y se devuelve lo que se quitó dos veces.', mostrar: [['sumar', { arriba: 1, izquierda: 1, abajo: 2, derecha: 2 }]], muestra: ['rectangulo.encima', 'rectangulo.lado', 'rectangulo.esquina', 'rectangulo.total'] },
		{ titulo: 'Construir la tabla', texto: 'La misma idea al revés: sumar dos vecinas y quitar lo repetido.', mostrar: [['construir', {}]], muestra: ['plano.bordes', 'plano.vecinas', 'plano.repetida', 'plano.valor'] },
		{ titulo: 'Un rectángulo pegado al borde', texto: 'Los ceros evitan tener que tratarlo aparte.', mostrar: [['sumar', { arriba: 0, izquierda: 1, abajo: 1, derecha: 3 }]], muestra: ['rectangulo.sinEncima', 'rectangulo.sinEsquina'] },
		{ titulo: 'Cambiar un valor', texto: 'Se estropean todas las sumas que lo incluían.', mostrar: [['cambiar', { valor: 20, fila: 1, columna: 1 }]], muestra: ['plano.cambia', 'plano.rehace'] }
	],
	retos: [
		{
			titulo: 'Un rectángulo que sume 24', texto: 'Encuentra uno de dos filas por dos columnas cuya suma sea 24.', limite: 3,
			pista: 'Cuatro valores que sumen 24 tocan a 6 de media.', solucion: [['sumar', { arriba: 1, izquierda: 1, abajo: 2, derecha: 2 }]],
			logrado: ({ pasos }) => pasos.some((p, i) => p.clave === 'rectangulo.total' && p.datos.total.texto === '24' && esDeDosPorDos(pasos.slice(0, i).findLast(q => q.clave === 'rectangulo.pide').datos))
		}
	],
	casosLimite: [
		[['sumar', { arriba: 2, izquierda: 3, abajo: 0, derecha: 0 }], ['sumar', { arriba: 1, izquierda: 0, abajo: 1, derecha: 0 }], ['cambiar', { valor: -99, fila: 0, columna: 0 }], ['cambiar', { valor: -99, fila: 0, columna: 0 }], ['construir', {}]]
	]
};

function esDeDosPorDos({ arriba, abajo, izquierda, derecha }) {
	return abajo.texto - arriba.texto === 1 && derecha.texto - izquierda.texto === 1;
}

export default definir({ id: 'sumas-prefijas', textos, guia, variantes: { sumas, diferencias, plano } });
