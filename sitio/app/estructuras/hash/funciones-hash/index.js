import { definir, numero, lista, texto, posicion } from '../../../nucleo/definir.js';
import { PorDivision, PorMultiplicacion, PorPlegado, PorLetras, Directa } from './modelo.js';
import { dibujarDivision, dibujarMultiplicacion, dibujarPlegado, dibujarTexto, dibujarDirecta } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const una = (...claves) => claves.map(valor => ['calcular', { valor }]);
const varias = (...claves) => [['cargar', { claves }]];
const palabras = juntas => [['cargar', { palabras: juntas }]];

const ESTADOS = ['activo', 'comparando', 'nuevo', 'encontrado'];
const leyenda = { activo: 'Lo que se acaba de calcular', comparando: 'Las que han chocado', visitado: 'Letra ya contada', error: 'No tiene casilla' };

// ---- Campos --------------------------------------------------------------------

const PATRONES = [
	azar => Array.from({ length: 8 }, () => azar.entre(1, 99)),
	azar => Array.from({ length: 7 }, (_, i) => 10 * (i + azar.entre(1, 2))),
	azar => { const desde = azar.entre(1, 60); return Array.from({ length: 8 }, (_, i) => desde + i); }
];
const variasClaves = (extra = {}) => lista('claves', 'Claves', { min: 0, max: 999, maximo: 12, proponer: (m, azar) => azar.elegir(PATRONES)(azar), ...extra });

const largas = { min: 0, max: 999999999 };
const clavesLargas = azar => azar.entre(1000, 999999);

const PALABRAS = ['roma', 'amor', 'mora', 'ramo', 'casa', 'saca', 'luna', 'perro', 'gato', 'lista', 'ñu', 'pila', 'cola', 'nodo', 'y'];
const LOTES = ['roma amor mora ramo', 'casa saca luna sol mar', 'pila cola lista nodo hoja', 'lunes martes jueves viernes'];
const ayudaPalabras = 'solo letras de la a a la z, sin tildes, y como mucho 8 por palabra.';
const palabra = texto('valor', 'Palabra', { largo: 8, minusculas: true, patron: /^[a-zñ]+$/i, ayuda: ayudaPalabras, proponer: (m, azar) => azar.elegir(PALABRAS) });
const variasPalabras = texto('palabras', 'Palabras', {
	largo: 80, minusculas: true, patron: /^[a-zñ]{1,8}([ ,]+[a-zñ]{1,8}){0,11}$/i, ayuda: ayudaPalabras, proponer: (m, azar) => azar.elegir(LOTES)
});

// ---- Lo que comparten ----------------------------------------------------------

const operaciones = (clave, claves) => ({
	calcular: { titulo: 'Calcular', principal: true, campos: [clave], ayuda: 'Qué casilla le toca a una clave' },
	cargar: { titulo: 'Repartir varias', campos: [claves], ayuda: 'Vacía la tabla y reparte estas claves de una vez.' },
	cambiar: { titulo: 'Cambiar el tamaño', campos: [numero('casillas', 'Casillas', { min: 5, max: 16 })], frecuencia: 2, ayuda: 'Otra tabla, con las mismas claves.' },
	vaciar: { titulo: 'Vaciar' }
});

const casillas = inicial => ({ titulo: 'Casillas', min: 5, max: 16, inicial });

const reglas = [
	{
		texto: 'Cada clave está en la casilla que dice la cuenta.',
		revisar: m => {
			const mal = m.casillas.flatMap((claves, i) => claves.filter(d => m.indiceDe(d.v) !== i));
			return mal.length === 0 || mal;
		}
	},
	{ texto: 'Una misma clave no aparece dos veces.', revisar: m => new Set(m.claves.map(d => d.v)).size === m.claves.length }
];

/** La casilla en la que está una clave, o una vacía si no está. */
const juntoA = (modelo, clave) => modelo.casillas.find(c => c.some(d => d.v === clave)) ?? [];
const DECENAS = [20, 40, 60, 80, 30, 70];

// ---- Variantes -----------------------------------------------------------------

const division = {
	titulo: 'División',
	resumen: 'Se divide la clave entre el número de casillas. Lo que sobra es la casilla.',
	modelo: PorDivision, dibujar: dibujarDivision, estados: ESTADOS, reglas,
	parametros: { casillas: casillas(11) },
	operaciones: operaciones(numero('valor', 'Clave', { min: 0 }), variasClaves()),
	escenarios: [
		{ titulo: 'Dos claves en la misma casilla', texto: 'Una división y una colisión.', preparar: una(26, 14, 30), mostrar: una(47), muestra: ['division.cabe', 'division.resto', 'cae.colision'] },
		{ titulo: 'Múltiplos de 10 en una tabla de 10', texto: 'Todas caen en la 0 y sobran nueve casillas.', parametros: { casillas: 10 }, mostrar: varias(10, 20, 30, 40, 50, 60), muestra: ['cargar.colision', 'reparto.mismoResto'] },
		{ titulo: 'Las mismas claves con 11 casillas', texto: 'Una casilla más, y el problema desaparece: 11 es primo.', parametros: { casillas: 10 }, preparar: varias(10, 20, 30, 40, 50, 60), mostrar: [['cambiar', { casillas: 11 }]], muestra: ['cambiar.tamano', 'reparto.limpio'] },
		{ titulo: 'Claves pares en una tabla de 8', texto: 'La mitad de la tabla no se usa nunca.', parametros: { casillas: 8 }, mostrar: varias(2, 8, 14, 20, 26, 36), muestra: ['reparto.patron'] },
		{ titulo: 'La primera colisión llega pronto', texto: 'Ocho claves cualesquiera en 13 casillas.', parametros: { casillas: 13 }, mostrar: varias(83, 12, 61, 91, 34, 70, 27, 48), muestra: ['reparto.colisiones'] }
	],
	retos: [
		{
			titulo: 'Fabrica una colisión', texto: 'La casilla 3 la ocupa el 14. Escribe una clave mayor que 100 que choque con él.', preparar: una(14), limite: 3,
			pista: 'Todas las que chocan con 14 están a 11, 22, 33… de distancia.', solucion: una(113),
			logrado: ({ modelo }) => juntoA(modelo, 14).some(d => d.v > 100)
		},
		{
			titulo: 'Un tamaño mejor', texto: 'Cambia el número de casillas para que estas claves no choquen.', parametros: { casillas: 10 }, preparar: varias(...DECENAS), limite: 1,
			pista: 'Prueba con un número primo.', solucion: [['cambiar', { casillas: 11 }]], logrado: ({ modelo }) => DECENAS.every(v => juntoA(modelo, v).length === 1)
		}
	],
	casosLimite: [
		[['cambiar', { casillas: 7 }], ['cambiar', { casillas: 7 }], ...una(0, 0, 3, 999)],
		[...varias(1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12), ...una(12, 13), ['cambiar', { casillas: 5 }]],
		[...varias(4, 4, 4), ...varias(6), ['vaciar', {}], ['vaciar', {}]]
	]
};

const multiplicacion = {
	titulo: 'Multiplicación',
	resumen: 'Se multiplica por 0,618 y los decimales dicen en qué punto de la tabla se cae.',
	modelo: PorMultiplicacion, dibujar: dibujarMultiplicacion, estados: ESTADOS, reglas,
	parametros: { casillas: casillas(10) },
	operaciones: operaciones(numero('valor', 'Clave', { min: 0 }), variasClaves()),
	escenarios: [
		{ titulo: 'De la clave a un punto de la regla', texto: 'Los decimales marcan un punto entre 0 y 1.', preparar: una(12, 30), mostrar: una(63), muestra: ['multiplicacion.parte', 'multiplicacion.casilla'] },
		{ titulo: 'Múltiplos de 10 con 10 casillas', texto: 'Al dividir caían todos en la 0. Aquí se reparten.', mostrar: varias(10, 20, 30, 40, 50, 60), muestra: ['cargar.libre', 'reparto.limpio'] },
		{ titulo: 'Claves seguidas', texto: 'Cada una cae lejos de la anterior.', parametros: { casillas: 13 }, mostrar: varias(1, 2, 3, 4, 5, 6, 7, 8), muestra: ['reparto.limpio'] },
		{ titulo: 'También hay colisiones', texto: 'Repartir bien no es librarse de los choques.', preparar: una(25, 30), mostrar: una(38), muestra: ['cae.colision'] }
	],
	retos: [
		{
			titulo: 'En la última casilla', texto: 'Encuentra una clave menor que 20 que caiga en la casilla 9.', limite: 6,
			pista: 'Los decimales tienen que pasar de 0,9. Fíjate en cuánto cambian de una clave a la siguiente.', solucion: una(8),
			logrado: ({ modelo }) => modelo.m === 10 && modelo.casillas[9].some(d => d.v < 20)
		}
	],
	casosLimite: [[...una(0, 999, 500), ['cambiar', { casillas: 16 }]]]
};

const plegado = {
	titulo: 'Plegado',
	resumen: 'La clave se corta en trozos y se suman, para que cuenten todas sus cifras.',
	modelo: PorPlegado, dibujar: dibujarPlegado, estados: ESTADOS, reglas,
	parametros: {
		casillas: casillas(5),
		trozo: { titulo: 'Trozos de', opciones: [[2, '2 cifras'], [3, '3 cifras']], inicial: 3 },
		modo: { titulo: 'Se suman', opciones: [['desplazamiento', 'tal cual'], ['frontera', 'alternos del revés']], inicial: 'desplazamiento' }
	},
	operaciones: operaciones(
		numero('valor', 'Clave', { ...largas, proponer: (m, azar) => (azar.real() < 0.15 ? azar.entre(1, 99) : clavesLargas(azar)) }),
		variasClaves({ ...largas, maximo: 8, proponer: (m, azar) => Array.from({ length: 6 }, () => clavesLargas(azar)) })
	),
	escenarios: [
		{ titulo: 'Nueve cifras en tres trozos', texto: 'Se corta, se suma y se toma el resto.', mostrar: una(123456789), muestra: ['plegado.trozos', 'plegado.suma', 'plegado.resto'] },
		{ titulo: 'Con trozos del revés', texto: 'Como al doblar una tira de papel.', parametros: { modo: 'frontera' }, mostrar: una(123456789), muestra: ['plegado.giro'] },
		{ titulo: 'Claves que acaban igual', texto: 'Las tres últimas cifras son las mismas, pero las demás también cuentan.', mostrar: varias(121355, 342355, 563355, 784355), muestra: ['reparto.limpio'] },
		{ titulo: 'Los mismos trozos en otro orden', texto: 'La suma no distingue cuál iba primero.', preparar: una(123456), mostrar: una(456123), muestra: ['cae.colision'] }
	],
	retos: [
		{
			titulo: 'Otra que choque', texto: 'Escribe otra clave de seis cifras que caiga en la misma casilla que 250314.', preparar: una(250314), limite: 3,
			pista: 'Basta con que los trozos sumen lo mismo.', solucion: una(314250),
			logrado: ({ modelo }) => juntoA(modelo, 250314).some(d => d.v !== 250314 && d.v > 99999 && d.v < 1000000)
		}
	],
	casosLimite: [[...una(0, 7, 999, 1000, 999999999), ...varias(999999999, 999999998, 999999997, 999999996, 5, 1234, 12, 100200300), ['cambiar', { casillas: 16 }]]]
};

const porLetras = {
	titulo: 'Palabras',
	resumen: 'Cada letra vale un número y se van juntando de una en una.',
	modelo: PorLetras, dibujar: dibujarTexto, estados: [...ESTADOS, 'visitado'], reglas,
	parametros: {
		casillas: casillas(11),
		metodo: { titulo: 'Letras', opciones: [['posicion', 'multiplicar y sumar'], ['suma', 'solo sumar']], inicial: 'posicion' }
	},
	operaciones: operaciones(palabra, variasPalabras),
	costes: [{ operacion: 'Calcular la casilla de una palabra', medio: 'n', peor: 'n', porque: 'Aquí n es el número de letras: hay que pasar por todas. No depende de cuántas palabras haya en la tabla.' }],
	escenarios: [
		{ titulo: 'Letra a letra', texto: 'De roma a un número de casilla.', mostrar: una('roma'), muestra: ['texto.primera', 'texto.letra', 'texto.ultima'] },
		{ titulo: 'Las mismas letras en otro orden', texto: 'Al multiplicar en cada vuelta, el orden cuenta y no chocan.', mostrar: palabras('roma amor mora ramo'), muestra: ['reparto.limpio'] },
		{ titulo: 'Si solo se suman', texto: 'Llega amor, y roma ya está en la tabla.', parametros: { metodo: 'suma' }, preparar: una('roma'), mostrar: una('amor'), muestra: ['suma.letras', 'suma.mismoResto', 'cae.anagrama'] },
		{ titulo: 'Cuatro palabras, una casilla', texto: 'El mismo lote de antes, sumando sin más.', parametros: { metodo: 'suma' }, mostrar: palabras('roma amor mora ramo'), muestra: ['reparto.anagramas'] },
		{ titulo: 'Un tamaño que lo estropea', texto: 'Con 10 casillas, multiplicar por 31 no sirve de nada.', parametros: { casillas: 10 }, mostrar: palabras('roma amor mora ramo'), muestra: ['reparto.base'] }
	],
	retos: [
		{
			titulo: 'Choca a propósito', texto: 'Aquí las letras solo se suman. Escribe otra palabra que caiga en la misma casilla que cosa.', parametros: { metodo: 'suma' }, preparar: una('cosa'), limite: 3,
			pista: 'Cambia las letras de sitio.', solucion: una('saco'), logrado: ({ modelo }) => juntoA(modelo, 'cosa').length > 1
		}
	],
	casosLimite: [[...una('a', 'a', 'ñandu', 'zzzzzzzz'), ...palabras('a b c d e f g h i j k l'), ...una('a', 'm'), ['cambiar', { casillas: 5 }]], { parametros: { metodo: 'suma' }, acciones: [...una('y'), ...palabras('casa saca roma amor')] }]
};

const directa = {
	titulo: 'Directa',
	resumen: 'Sin ninguna cuenta: hay una casilla para cada clave posible.',
	modelo: Directa, dibujar: dibujarDirecta, estados: ['activo', 'nuevo', 'encontrado', 'error'],
	parametros: {
		casillas: { titulo: 'Casillas', min: 8, max: 16, inicial: 12 },
		primera: { titulo: 'Primera clave', opciones: [[0, '0'], [2010, '2010']], inicial: 0 }
	},
	operaciones: {
		calcular: {
			titulo: 'Guardar', principal: true, ayuda: 'La clave dice su casilla',
			campos: [{ ...posicion(9999, 'Clave', 'valor'), proponer: (m, azar) => Math.max(0, m.primera + azar.entre(m.primera ? -2 : 0, m.m + 2)) }]
		},
		cargar: { titulo: 'Guardar varias', campos: [variasClaves({ max: 9999, maximo: 16, proponer: (m, azar) => Array.from({ length: 5 }, () => m.primera + azar.entre(0, m.m)) })], ayuda: 'Vacía la tabla y guarda estas claves de una vez.' },
		vaciar: { titulo: 'Vaciar' }
	},
	reglas: [reglas[0], { texto: 'Ninguna casilla tiene más de una clave.', revisar: m => m.casillas.every(c => c.length < 2) }],
	costes: [
		{ operacion: 'Ir a la casilla de una clave', mejor: '1', medio: '1', peor: '1', porque: 'La clave ya es la posición.' },
		{ operacion: 'Preparar la tabla vacía', medio: 'n', peor: 'n', porque: 'Aquí n son las claves posibles, no las guardadas.' }
	],
	memoria: 'una casilla por cada clave posible, aunque no se use.',
	escenarios: [
		{ titulo: 'La clave es la casilla', texto: 'Se guarda sin calcular nada.', preparar: una(9, 3), mostrar: una(6), muestra: ['directa.clave', 'cae.libre'] },
		{ titulo: 'Una clave que no cabe', texto: 'Para guardar una sola clave más harían falta muchas casillas.', preparar: una(9, 3, 6), mostrar: una(845), muestra: ['directa.fuera'] },
		{ titulo: 'Años, empezando en 2010', texto: 'Se resta el primero para no tener dos mil casillas vacías.', parametros: { primera: 2010 }, preparar: una(2012, 2019), mostrar: una(2015), muestra: ['directa.resta'] },
		{ titulo: 'El precio de no chocar nunca', texto: 'Cuatro claves y doce casillas.', mostrar: varias(2, 10, 7, 4), muestra: ['directa.fin'] }
	],
	retos: [
		{
			titulo: 'La última que cabe', texto: 'Guarda la clave más grande que admite esta tabla.', parametros: { casillas: 12, primera: 2010 }, limite: 1,
			pista: 'La casilla 0 es para 2010, y en total hay 12.', solucion: una(2021), logrado: ({ modelo }) => modelo.casillas.at(-1).length === 1
		}
	],
	casosLimite: [[...una(0, 0, 11, 12, 9999), ...varias(0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11), ...una(5)]]
};

export default definir({ id: 'funciones-hash', textos, guia, leyenda, variantes: { division, multiplicacion, plegado, texto: porLetras, directa } });
