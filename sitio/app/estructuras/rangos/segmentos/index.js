import { definir, numero, posicion, lista } from '../../../nucleo/definir.js';
import { SegmentosSuma, SegmentosMinimo, SegmentosPerezosa, largoDe } from './modelo.js';
import { dibujarAlLado, dibujarDebajo, dibujarGuardado } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const valor = numero('valor', 'Valor', { min: -99, max: 99 });
const ultima = m => m.tamano - 1;

/** Los dos bordes de un tramo. Las propuestas caen cada una en su mitad. */
const mitad = m => Math.ceil(m.tamano / 2);
const tramo = [
	{ ...posicion(ultima, 'Desde la posición', 'desde'), proponer: (m, azar) => azar.entero(mitad(m)) },
	{ ...posicion(ultima, 'Hasta la posición', 'hasta'), proponer: (m, azar) => ultima(m) - azar.entero(mitad(m)) }
];

const consultar = (desde, hasta) => ['consultar', { desde, hasta }];
const cambiar = (en, nuevo) => ['cambiar', { posicion: en, valor: nuevo }];
const construir = (...valores) => ['construir', { valores }];
const sumarTramo = (cambio, desde, hasta) => ['sumarTramo', { valor: cambio, desde, hasta }];

const operaciones = {
	cambiar: { titulo: 'Cambiar un valor', campos: [posicion(ultima), valor], ayuda: 'Se rehacen solo los nodos que cubren esa posición.' },
	construir: { titulo: 'Construir', frecuencia: 2, campos: [lista('valores', 'Valores', { maximo: 10, min: -99, max: 99 })], ayuda: 'Pon tus valores y se calcula el árbol de abajo arriba.' }
};

const comun = {
	dibujar: dibujarAlLado,
	vistas: { alLado: { titulo: 'La cuenta, al lado', dibujar: dibujarAlLado }, debajo: { titulo: 'La cuenta, debajo', dibujar: dibujarDebajo }, guardado: { titulo: 'Cómo se guarda', dibujar: dibujarGuardado } },
	vistaMovil: 'debajo',
	parametros: { posiciones: { titulo: 'Posiciones', min: 4, max: 10, inicial: 8 } }
};

/** Los nodos con hijos que no guardan lo que deberían, o verdadero si no hay ninguno. */
function revisarNodos(m, cumple) {
	const mal = m.nodos().filter(n => n.izq && n.dato && n.izq.dato && n.der.dato && !cumple(n));
	return mal.length === 0 || mal;
}

const seParteBien = {
	texto: 'Los tramos de los dos hijos, juntos, son justo el de su padre.',
	revisar: m => revisarNodos(m, n => n.izq.desde === n.desde && n.izq.hasta + 1 === n.der.desde && n.der.hasta === n.hasta)
};

const casosDeTamano = [
	[construir(5), consultar(0, 0), cambiar(0, -99), cambiar(0, -99)],
	[construir(7, 7), consultar(0, 1), consultar(1, 1), cambiar(1, 3)],
	[construir(...Array(10).fill(-99)), consultar(9, 0), consultar(1, 8), cambiar(9, 99)]
];

const suma = {
	titulo: 'Suma',
	resumen: 'Cada nodo guarda lo que suma su tramo.',
	modelo: SegmentosSuma,
	estados: ['activo', 'comparando', 'nuevo', 'encontrado', 'frontera', 'visitado', 'descartado', 'solucion'],
	leyenda: { solucion: 'Entero dentro', visitado: 'A medias', descartado: 'Fuera', frontera: 'Por rehacer' },
	operaciones: { consultar: { titulo: 'Sumar un tramo', principal: true, campos: tramo, ayuda: 'La suma entre dos posiciones.' }, ...operaciones },
	reglas: [{ texto: 'Cada nodo es la suma de sus dos hijos.', revisar: m => revisarNodos(m, n => n.dato.v === n.izq.dato.v + n.der.dato.v) }, seParteBien],
	escenarios: [
		{ titulo: 'Los tres casos', texto: 'Dentro, fuera o a medias: con eso se decide qué hacer en cada nodo.', mostrar: [consultar(2, 5)], muestra: ['mirar.parte', 'mirar.fuera', 'mirar.dentro', 'respuesta.suma'] },
		{ titulo: 'Construirlo de abajo arriba', texto: 'Se juntan de dos en dos hasta llegar a la raíz.', mostrar: [construir(12, 9, 15, 10, 20, 11, 30, 13)], muestra: ['construir.parte', 'juntar.suma', 'construir.sube', 'construir.suma'] },
		{ titulo: 'Cambiar un valor', texto: 'Solo se rehace un nodo por nivel.', mostrar: [cambiar(5, 25)], muestra: ['cambiar.hoja', 'rehacer.suma', 'cambiar.fin'] },
		{ titulo: 'El tramo que más cuesta', texto: 'Empieza y acaba justo en medio de dos parejas, y hay que llegar a las hojas por los dos lados.', mostrar: [consultar(1, 6)], muestra: ['mirar.parte', 'mirar.dentro', 'respuesta.suma'] },
		{ titulo: 'Seis valores', texto: 'Las mitades no siempre salen iguales, y no pasa nada.', parametros: { posiciones: 6 }, mostrar: [construir(12, 9, 15, 10, 20, 11), consultar(2, 4)], muestra: ['construir.parte', 'respuesta.suma'] }
	],
	retos: [
		{
			titulo: 'Un solo nodo', texto: 'Suma un tramo de cuatro posiciones tomando un único nodo.', limite: 1,
			pista: 'Busca un nodo que cubra justo cuatro posiciones.', solucion: [consultar(4, 7)],
			logrado: ({ pasos, claves }) => claves.at(-1) === 'respuesta.suma' && pasos.at(-1).datos.tomados.texto === '1' && pasos.at(-1).datos.posiciones.texto === '4'
		},
		{
			titulo: 'El más enrevesado', texto: 'Pide un tramo que obligue a tomar cuatro nodos.', limite: 1,
			pista: 'Los dos bordes tienen que partir una pareja de hojas.', solucion: [consultar(1, 6)],
			logrado: ({ pasos, claves }) => claves.at(-1) === 'respuesta.suma' && pasos.at(-1).datos.tomados.texto === '4'
		}
	],
	casosLimite: casosDeTamano
};

const minimo = {
	titulo: 'Mínimo',
	resumen: 'Cada nodo guarda el menor de su tramo.',
	modelo: SegmentosMinimo,
	estados: suma.estados,
	// Al buscar el primero no hay tramo pedido: se baja por unos nodos y se descartan otros.
	leyenda: { solucion: 'Entero dentro', visitado: 'Bajamos por él', descartado: 'Descartado', frontera: 'Por rehacer' },
	operaciones: {
		buscar: { titulo: 'Buscar el primero', campos: [numero('valor', 'Tope', { min: -99, max: 99 })], ayuda: 'La primera posición con un valor que no pase del tope.' },
		consultar: { titulo: 'Mínimo de un tramo', principal: true, campos: tramo, ayuda: 'El menor valor entre dos posiciones.' },
		...operaciones
	},
	reglas: [{ texto: 'Cada nodo es el menor de sus dos hijos.', revisar: m => revisarNodos(m, n => n.dato.v === Math.min(n.izq.dato.v, n.der.dato.v)) }, seParteBien],
	costes: [...guia.costes, { operacion: 'Buscar el primero que no pasa de un tope', mejor: '1', medio: 'log n', peor: 'log n', porque: 'Se baja por una sola rama, mirando siempre la mitad izquierda.' }],
	escenarios: [
		{ titulo: 'El menor de un tramo', texto: 'Los mismos tres casos, juntando de otra manera.', mostrar: [consultar(2, 6)], muestra: ['mirar.dentro', 'mirar.fuera', 'respuesta.minimo'] },
		{ titulo: 'El menor deja de serlo', texto: 'Al cambiarlo, el siguiente menor aparece solo al rehacer.', mostrar: [cambiar(1, 40)], muestra: ['cambiar.hoja', 'rehacer.minimo', 'cambiar.fin'] },
		{ titulo: 'El primero que no pasa de 11', texto: 'Una sola bajada, sin probar uno a uno.', preparar: [cambiar(1, 40)], mostrar: [['buscar', { valor: 11 }]], muestra: ['buscar.hay', 'buscar.izq', 'buscar.der', 'buscar.hoja'] },
		{ titulo: 'Construirlo', texto: 'Una ronda detrás de otra, como en un torneo.', mostrar: [construir(12, 9, 15, 10, 20, 11, 30, 13)], muestra: ['juntar.minimo', 'construir.sube', 'construir.minimo'] }
	],
	retos: [
		{
			titulo: 'Que el menor sea 10', texto: 'Cambia un solo valor para que el menor de todo el arreglo pase a ser 10.', limite: 1,
			pista: 'El 10 ya está. ¿Quién se lo impide?', solucion: [cambiar(1, 40)],
			logrado: ({ modelo, claves }) => claves.includes('cambiar.fin') && modelo.raiz.dato.v === 10
		}
	],
	casosLimite: [...casosDeTamano, [['buscar', { valor: 9 }], ['buscar', { valor: 8 }], ['buscar', { valor: 99 }], construir(4), ['buscar', { valor: 4 }]]]
};

const perezosa = {
	titulo: 'Perezosa',
	resumen: 'Suma algo a un tramo entero y deja apuntado lo que falta por repartir.',
	modelo: SegmentosPerezosa,
	estados: suma.estados.filter(e => e !== 'frontera'),
	leyenda: { solucion: 'Entero dentro', visitado: 'A medias', descartado: 'Fuera' },
	memoria: 'casi el doble de nodos que de valores, y en cada nodo con hijos, sitio para una etiqueta. Si se guarda en arreglos, hacen falta dos: uno para los resúmenes y otro para las etiquetas, con hasta cuatro casillas por valor cada uno.',
	contadores: { entregas: 'Etiquetas entregadas' },
	operaciones: {
		sumarTramo: { titulo: 'Sumar a un tramo', principal: true, campos: [numero('valor', 'Cuánto', { min: -99, max: 99 }), ...tramo], ayuda: 'Le suma lo mismo a todas las posiciones del tramo.' },
		consultar: { titulo: 'Preguntar la suma', campos: tramo, ayuda: 'La suma entre dos posiciones.' },
		construir: operaciones.construir
	},
	reglas: [
		{ texto: 'Cada nodo es la suma de sus dos hijos, más lo que les debe.', revisar: m => revisarNodos(m, n => n.dato.v === n.izq.dato.v + n.der.dato.v + (n.pendiente?.v ?? 0) * largoDe(n)) },
		{ texto: 'El valor de cada posición es el de su hoja más las etiquetas que tiene por encima.', revisar: hojasAlDia }
	],
	costes: [
		{ operacion: 'Sumar a un tramo', mejor: '1', medio: 'log n', peor: 'log n', porque: 'Se para en los mismos nodos que al preguntar. Sin etiquetas habría que llegar a todas las hojas del tramo.' },
		...guia.costes.filter(c => c.operacion !== 'Cambiar un valor')
	],
	escenarios: [
		{ titulo: 'Apuntar ahora y repartir después', texto: 'La etiqueta espera hasta que alguien necesita bajar.', mostrar: [sumarTramo(5, 0, 3), consultar(2, 3)], muestra: ['tramo.dentro', 'tramo.fin', 'entregar', 'respuesta.suma'] },
		{ titulo: 'Un tramo a caballo', texto: 'Al volver, los nodos de encima se rehacen.', mostrar: [sumarTramo(4, 2, 5)], muestra: ['tramo.parte', 'tramo.fuera', 'tramo.dentro', 'rehacer.suma'] },
		{ titulo: 'Dos sumas que se pisan', texto: 'La segunda se encuentra la etiqueta que dejó la primera.', preparar: [sumarTramo(5, 0, 3)], mostrar: [sumarTramo(3, 2, 3)], muestra: ['entregar', 'tramo.acumula', 'rehacer.suma'] },
		{ titulo: 'A todo el arreglo', texto: 'Ocho posiciones y se toca un solo nodo.', mostrar: [sumarTramo(10, 0, 7), consultar(6, 6)], muestra: ['tramo.dentro', 'entregar'] }
	],
	retos: [
		{
			titulo: 'Tres entregas', texto: 'La raíz debe algo a sus hijos. Haz una sola pregunta que obligue a entregar tres etiquetas.', preparar: [sumarTramo(5, 0, 7)], limite: 1,
			pista: 'Hay que llegar hasta una hoja.', solucion: [consultar(3, 3)],
			logrado: ({ claves }) => claves.includes('respuesta.suma') && claves.filter(c => c === 'entregar').length === 3
		}
	],
	casosLimite: [
		[construir(5), sumarTramo(3, 0, 0), consultar(0, 0), sumarTramo(0, 0, 0)],
		[construir(7, 7), sumarTramo(-7, 1, 0), consultar(1, 1), sumarTramo(7, 0, 0)],
		[sumarTramo(5, 0, 3), sumarTramo(-5, 0, 3), consultar(0, 1), sumarTramo(6, 0, 7), sumarTramo(2, 0, 7), sumarTramo(-1, 3, 3)],
		[construir(...Array(10).fill(-99)), sumarTramo(-99, 0, 9), sumarTramo(-99, 1, 8), consultar(0, 9), consultar(4, 5)]
	]
};

/** Suma a cada hoja las etiquetas de los nodos que tiene por encima. */
function hojasAlDia(m) {
	const mal = m.hojas().filter(h => h.dato.v + m.caminoA(h.desde).reduce((s, n) => s + (n.pendiente?.v ?? 0), 0) !== m.reales[h.desde]);
	return mal.length === 0 || mal;
}

export default definir({ id: 'segmentos', textos, guia, comun, variantes: { suma, minimo, perezosa } });
