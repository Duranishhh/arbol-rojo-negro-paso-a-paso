import { definir, numero, posicion, opcion } from '../../../nucleo/definir.js';
import { MatrizPorFilas, MatrizPorColumnas } from './modelo.js';
import { MatrizTriangular } from './modelo-triangular.js';
import { MatrizEscalonada } from './modelo-escalonada.js';
import { dibujarMatriz, dibujarLasDos, dibujarTriangular } from './dibujo.js';
import { dibujarEscalonada } from './dibujo-escalonada.js';
import textos from './textos.js';
import guia from './guia.js';

const valor = numero('valor', 'Valor', { min: -99, max: 999 });

/** Deja pedir también la primera que no existe, para que se vea qué pasa. */
const unaDeMas = (cuantas, titulo, nombre) => ({
	...posicion(cuantas, titulo, nombre),
	proponer: (m, azar) => azar.entero(cuantas(m) + (azar.real() < 0.08 ? 1 : 0))
});

const casilla = [unaDeMas(m => m.filas, 'Fila', 'fila'), unaDeMas(m => m.columnas, 'Columna', 'columna')];
const orden = opcion('orden', 'Cómo', [['filas', 'Fila a fila'], ['columnas', 'Columna a columna']]);

const contigua = {
	dibujar: dibujarMatriz,
	estados: ['activo', 'encontrado', 'nuevo', 'visitado', 'descartado', 'error'],
	leyenda: { encontrado: 'Encontrado, o ya en su sitio', nuevo: 'Recién escrito', descartado: 'Va delante: nos lo saltamos', error: 'No es de esa casilla' },
	parametros: {
		filas: { titulo: 'Filas', min: 2, max: 4, inicial: 3 },
		columnas: { titulo: 'Columnas', min: 2, max: 4, inicial: 4 }
	},
	operaciones: {
		leer: { titulo: 'Leer', principal: true, campos: casilla, ayuda: 'De la fila y la columna a la memoria.' },
		escribir: { titulo: 'Escribir', campos: [valor, ...casilla], ayuda: 'Calcula la posición y cambia lo que hay.' },
		localizar: { titulo: 'De quién es…', campos: [posicion(m => m.memoria.length - 1)], ayuda: 'Al revés: de una posición de la memoria a su fila y su columna.' },
		recorrer: { titulo: 'Recorrer', campos: [orden], ayuda: 'Pasa por todas las casillas. Fíjate en los saltos.' },
		trasponer: { titulo: 'Trasponer', ayuda: 'Convierte las filas en columnas. Solo si es cuadrada.' }
	},
	casosLimite: [
		[['leer', { fila: 0, columna: 0 }], ['leer', { fila: 3, columna: 0 }], ['leer', { fila: 0, columna: 4 }], ['leer', { fila: 3, columna: 4 }], ['escribir', { valor: 5, fila: 2, columna: 4 }]],
		[['escribir', { valor: -99, fila: 0, columna: 1 }], ['escribir', { valor: 999, fila: 2, columna: 3 }], ['localizar', { posicion: 11 }], ['localizar', { posicion: 0 }], ['trasponer', {}]]
	]
};

/** La correspondencia entre la tabla y la memoria, que es lo que define la variante. */
const reglas = (seguidas, vecina) => [
	{
		texto: 'Cada casilla de la tabla tiene su propia posición en la memoria, y no sobra ninguna.',
		revisar: m => {
			const posiciones = new Set();
			for (let f = 0; f < m.filas; f++) {
				for (let c = 0; c < m.columnas; c++) {
					posiciones.add(m.posicion(f, c));
				}
			}
			return posiciones.size === m.memoria.length && Math.max(...posiciones) === m.memoria.length - 1;
		}
	},
	{ texto: `Los valores de una misma ${seguidas} van seguidos en la memoria.`, revisar: m => m.posicion(...vecina) === m.posicion(0, 0) + 1 }
];

const vistas = { una: { titulo: 'La matriz y su memoria', dibujar: dibujarMatriz }, dos: { titulo: 'Los dos órdenes a la vez', dibujar: dibujarLasDos } };

const filas = {
	...contigua,
	titulo: 'Por filas', resumen: 'Primero la fila 0 entera, detrás la 1, y así hasta la última.',
	modelo: MatrizPorFilas, vistas,
	reglas: reglas('fila', [0, 1]),
	escenarios: [
		{ titulo: 'Dónde está una casilla', texto: 'De la fila y la columna a su posición, con una multiplicación y una suma.', mostrar: [['leer', { fila: 1, columna: 2 }]], muestra: ['cuenta.salto', 'cuenta.suma', 'leer'] },
		{ titulo: 'Recorrerla fila a fila', texto: 'El mismo orden en que está guardada: ni un salto.', mostrar: [['recorrer', { orden: 'filas' }]], muestra: ['recorrer.vecina', 'recorrer.finSeguido'] },
		{ titulo: 'Recorrerla columna a columna', texto: 'Las mismas casillas, pero saltando por la memoria.', mostrar: [['recorrer', { orden: 'columnas' }]], muestra: ['recorrer.salta', 'recorrer.lineaSaltos', 'recorrer.finSaltos'] },
		{ titulo: 'De la memoria a la tabla', texto: 'Una división dice de qué casilla es una posición.', mostrar: [['localizar', { posicion: 7 }]], muestra: ['vuelta.bloque', 'vuelta.dentro'] },
		{ titulo: 'Una columna que no existe', texto: 'La cuenta da una posición buena, pero de otra fila.', mostrar: [['leer', { fila: 1, columna: 4 }]], muestra: ['fuera.noExiste', 'fuera.deOtra'] },
		{ titulo: 'Trasponer', texto: 'Filas por columnas, sin gastar otra matriz.', parametros: { filas: 3, columnas: 3 }, mostrar: [['trasponer', {}]], muestra: ['trasponer.cambia', 'trasponer.fin'] }
	],
	retos: [
		{
			titulo: 'La que está en la posición 9', texto: 'Lee la casilla que la memoria guarda en la posición 9.', limite: 1,
			pista: 'En cada fila caben 4. ¿Cuántas filas enteras hay antes de la posición 9?', solucion: [['leer', { fila: 2, columna: 1 }]],
			logrado: ({ pasos }) => pasos.at(-1).clave === 'leer' && pasos.at(-1).datos.posicion.texto === '9'
		},
		{
			titulo: 'Sin un solo salto', texto: 'Pasa por todas las casillas sin saltar ni una vez en la memoria.', limite: 1,
			pista: 'Hay que seguir el orden en que se guardaron.', solucion: [['recorrer', { orden: 'filas' }]], logrado: ({ claves }) => claves.includes('recorrer.finSeguido')
		}
	]
};

const columnas = {
	...contigua,
	titulo: 'Por columnas', resumen: 'La misma tabla, guardada columna a columna. La memoria queda en otro orden.',
	modelo: MatrizPorColumnas, vistas,
	reglas: reglas('columna', [1, 0]),
	escenarios: [
		{ titulo: 'La misma casilla, en otro sitio', texto: 'Ahora lo que va delante son columnas enteras.', mostrar: [['leer', { fila: 1, columna: 2 }]], muestra: ['cuenta.salto', 'cuenta.suma', 'leer'] },
		{ titulo: 'Los dos órdenes a la vez', texto: 'Una sola tabla y las dos filas de memoria que pueden salir de ella.', ajustes: { vista: 'dos' }, mostrar: [['escribir', { valor: 99, fila: 2, columna: 1 }]], muestra: ['escribir'] },
		{ titulo: 'Recorrerla fila a fila', texto: 'Lo que por filas iba seguido, aquí va a saltos.', mostrar: [['recorrer', { orden: 'filas' }]], muestra: ['recorrer.salta', 'recorrer.finSaltos'] },
		{ titulo: 'Recorrerla columna a columna', texto: 'En este orden, ni un salto.', mostrar: [['recorrer', { orden: 'columnas' }]], muestra: ['recorrer.vecina', 'recorrer.finSeguido'] },
		{ titulo: 'Una columna de más', texto: 'Aquí, pasarse de columna es salirse de la memoria.', mostrar: [['leer', { fila: 0, columna: 4 }]], muestra: ['fuera.memoria'] }
	],
	retos: [
		{
			titulo: 'La que está en la posición 7', texto: 'Lee la casilla que la memoria guarda en la posición 7.', limite: 1,
			pista: 'En cada columna caben 3. ¿Cuántas columnas enteras hay antes de la posición 7?', solucion: [['leer', { fila: 1, columna: 2 }]],
			logrado: ({ pasos }) => pasos.at(-1).clave === 'leer' && pasos.at(-1).datos.posicion.texto === '7'
		}
	]
};

const dentro = [posicion(m => m.filas - 1, 'Fila', 'fila'), posicion(m => m.columnas - 1, 'Columna', 'columna')];

const triangular = {
	titulo: 'Triangular', resumen: 'Por encima de la diagonal todo son ceros, así que no se guardan.',
	modelo: MatrizTriangular, dibujar: dibujarTriangular,
	estados: ['activo', 'encontrado', 'nuevo', 'descartado', 'error'],
	leyenda: { nuevo: 'Recién escrito', descartado: 'Va delante: nos lo saltamos', error: 'No tiene sitio' },
	parametros: { tamano: { titulo: 'Filas y columnas', min: 3, max: 5, inicial: 4 } },
	operaciones: {
		leer: { titulo: 'Leer', principal: true, campos: dentro, ayuda: 'Prueba también por encima de la diagonal.' },
		escribir: { titulo: 'Escribir', campos: [valor, ...dentro] }
	},
	reglas: [
		{ texto: 'Se guardan solo las casillas de la diagonal y las de debajo.', revisar: m => m.memoria.length === m.tamano * (m.tamano + 1) / 2 },
		{ texto: 'Cada fila guarda un valor más que la anterior, y van seguidas.', revisar: m => Array.from({ length: m.tamano - 1 }, (_, f) => m.posicion(f + 1, 0) - m.posicion(f, 0)).every((d, f) => d === f + 1) }
	],
	costes: [
		{ operacion: 'Leer o escribir una casilla', mejor: '1', medio: '1', peor: '1', porque: 'Una comparación para saber si se guarda y una cuenta para saber dónde.' }
	],
	memoria: 'algo más de la mitad de las casillas: con 5 filas y 5 columnas, 15 en lugar de 25.',
	escenarios: [
		{ titulo: '15 casillas en lugar de 25', texto: 'Las filas miden 1, 2, 3, 4 y 5, y se saltan sumando.', parametros: { tamano: 5 }, mostrar: [['leer', { fila: 3, columna: 2 }]], muestra: ['triangular.guardada', 'triangular.salto', 'leer'] },
		{ titulo: 'Un cero que no está guardado', texto: 'Por encima de la diagonal se responde sin mirar la memoria.', mostrar: [['leer', { fila: 1, columna: 3 }]], muestra: ['triangular.cero'] },
		{ titulo: 'Escribir donde no hay sitio', texto: 'Si se guardara ahí un valor, dejaría de ser triangular.', mostrar: [['escribir', { valor: 88, fila: 0, columna: 2 }]], muestra: ['triangular.sinSitio'] },
		{ titulo: 'Cambiar uno de la diagonal', texto: 'Es el último de su fila.', mostrar: [['escribir', { valor: 88, fila: 2, columna: 2 }]], muestra: ['escribir'] }
	],
	retos: [
		{
			titulo: 'El primero de la última fila', texto: 'Lee el valor que la memoria guarda en la posición 6.', limite: 1,
			pista: 'Suma 1, 2, 3… hasta llegar a 6.', solucion: [['leer', { fila: 3, columna: 0 }]],
			logrado: ({ pasos }) => pasos.at(-1).clave === 'leer' && pasos.at(-1).datos.posicion.texto === '6'
		}
	],
	casosLimite: [Array.from({ length: 16 }, (_, i) => ['leer', { fila: i >> 2, columna: i % 4 }]), [['escribir', { valor: -99, fila: 3, columna: 3 }], ['escribir', { valor: 999, fila: 0, columna: 0 }], ['escribir', { valor: 1, fila: 1, columna: 0 }]]]
};

const fila = (titulo, nombre) => posicion(m => m.principal.length - 1, titulo, nombre);
const enFila = [fila('Fila', 'fila'), posicion(() => 5, 'Columna', 'columna')];

const escalonada = {
	titulo: 'Arreglo de arreglos', resumen: 'Cada fila es un arreglo aparte, y puede medir lo que quiera.',
	modelo: MatrizEscalonada, dibujar: dibujarEscalonada,
	estados: ['activo', 'encontrado', 'nuevo', 'frontera', 'error'],
	leyenda: { nuevo: 'Recién escrito', frontera: 'Apuntado aparte', error: 'No existe' },
	operaciones: {
		leer: { titulo: 'Leer', principal: true, campos: enFila, ayuda: 'Un viaje al arreglo principal y otro a la fila.' },
		escribir: { titulo: 'Escribir', campos: [valor, ...enFila] },
		intercambiar: { titulo: 'Cambiar dos filas', campos: [fila('Una', 'una'), fila('Otra', 'otra')], ayuda: 'Sin mover ni un valor.' }
	},
	reglas: [
		{ texto: 'Cada posición del arreglo principal señala una fila distinta.', revisar: m => new Set(m.principal).size === m.principal.length }
	],
	costes: [
		{ operacion: 'Leer o escribir una casilla', mejor: '1', medio: '1', peor: '1', porque: 'Son dos viajes a la memoria en lugar de uno, pero siempre dos.' },
		{ operacion: 'Cambiar dos filas', mejor: '1', medio: '1', peor: '1', porque: 'Solo cambian dos enlaces, midan lo que midan las filas.' }
	],
	memoria: 'los valores, más un enlace por cada fila.',
	escenarios: [
		{ titulo: 'Dos viajes', texto: 'Primero al arreglo principal y, desde ahí, a la fila.', mostrar: [['leer', { fila: 1, columna: 3 }]], muestra: ['escalonada.principal', 'escalonada.sigue', 'escalonada.lee'] },
		{ titulo: 'Una fila más corta', texto: 'La columna 3 existe en otras filas, pero no en esta.', mostrar: [['leer', { fila: 2, columna: 3 }]], muestra: ['escalonada.corta'] },
		{ titulo: 'Cambiar dos filas', texto: 'Se cruzan los enlaces y los valores se quedan quietos.', mostrar: [['intercambiar', { una: 0, otra: 3 }]], muestra: ['escalonada.aparta', 'escalonada.primerEnlace', 'escalonada.segundoEnlace'] }
	],
	retos: [
		{
			titulo: 'La fila larga, arriba', texto: 'Deja la fila de cinco valores en la posición 0, sin escribir ningún valor.', limite: 1,
			pista: 'Ahora está en la posición 1.', solucion: [['intercambiar', { una: 0, otra: 1 }]],
			logrado: ({ modelo, operaciones }) => modelo.trozo(0).casillas.length === 5 && operaciones.every(o => o === 'intercambiar')
		}
	],
	casosLimite: [[['intercambiar', { una: 2, otra: 2 }], ['intercambiar', { una: 3, otra: 0 }], ['leer', { fila: 0, columna: 3 }], ['leer', { fila: 3, columna: 3 }], ['escribir', { valor: 999, fila: 2, columna: 0 }], ['escribir', { valor: 7, fila: 2, columna: 1 }], ['leer', { fila: 1, columna: 5 }], ['escribir', { valor: 7, fila: 2, columna: 5 }]]]
};

export default definir({ id: 'matriz', textos, guia, variantes: { filas, columnas, triangular, escalonada } });
