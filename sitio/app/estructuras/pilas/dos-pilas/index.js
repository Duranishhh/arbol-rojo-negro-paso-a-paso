import { definir, numero } from '../../../nucleo/definir.js';
import { PilasEnfrentadas, PilasConMitad } from './modelo.js';
import { vistasEnfrentadas, vistasMitades } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const enA = (...valores) => valores.map(valor => ['apilarA', { valor }]);
const enB = (...valores) => valores.map(valor => ['apilarB', { valor }]);
const deA = (veces = 1) => Array.from({ length: veces }, () => ['desapilarA', {}]);
const deB = (veces = 1) => Array.from({ length: veces }, () => ['desapilarB', {}]);
const mirar = ['mirar', {}];
const vaciar = ['vaciar', {}];

const operaciones = {
	apilarA: { titulo: 'Apilar en A', principal: true, campos: [numero()], ayuda: 'Pone un valor encima de la pila A' },
	apilarB: { titulo: 'Apilar en B', frecuencia: 7, campos: [numero()], ayuda: 'Pone un valor encima de la pila B' },
	desapilarA: { titulo: 'Desapilar de A', frecuencia: 5, ayuda: 'Saca el valor de la cima de A' },
	desapilarB: { titulo: 'Desapilar de B', frecuencia: 5, ayuda: 'Saca el valor de la cima de B' },
	mirar: { titulo: 'Mirar las cimas', frecuencia: 2, ayuda: 'Dice qué valor hay en cada cima, sin sacarlos' },
	vaciar: { titulo: 'Vaciar', ayuda: 'Quita todos los valores de las dos pilas' }
};

const parametros = { capacidad: { titulo: 'Casillas', opciones: [[6, '6'], [8, '8'], [10, '10']], inicial: 8 } };

// ---- Reglas -------------------------------------------------------------------

const noSeCruzan = {
	texto: 'La cima de A está siempre a la izquierda de la de B.',
	revisar: m => m.cima.A < m.cima.B || [`a[${m.cima.A}]`]
};

const sinHuecos = {
	texto: 'Entre la base y la cima de cada pila no hay casillas vacías.',
	revisar: m => {
		const mal = [...m.posiciones('A'), ...m.posiciones('B')].filter(i => !m.casillas[i]);
		return mal.length === 0 || mal.map(i => `a[${i}]`);
	}
};

const cadaUnaEnSuMitad = {
	texto: 'Ninguna pila pasa de su mitad.',
	revisar: m => {
		const mal = ['A', 'B'].filter(pila => m.cuantos(pila) > m.mitad);
		return mal.length === 0 || mal.map(pila => `a[${m.cima[pila]}]`);
	}
};

// ---- Variantes ----------------------------------------------------------------

const casosLimite = [
	[...deA(), ...deB(), mirar, vaciar, ...enA(1), mirar, ...deB(), ...deA(), ...enB(2), mirar, ...deA(), ...deB()],
	[...enA(1, 2, 3, 4, 5, 6, 7, 8, 9), ...enB(1), ...deB(), ...deA(8), ...enB(1, 2, 3, 4, 5, 6, 7, 8, 9), ...enA(1), vaciar],
	[...enA(-999, 999, -999, 999), ...enB(-999, 999, -999, 999, -999), mirar, ...deA(), ...enB(5), vaciar, vaciar]
];

const enfrentadas = {
	titulo: 'Enfrentadas',
	resumen: 'Cada pila empieza en un extremo y las dos comparten el hueco de en medio.',
	modelo: PilasEnfrentadas,
	dibujar: vistasEnfrentadas.amplia.dibujar,
	vistas: vistasEnfrentadas,
	vistaMovil: 'estrecha',
	parametros,
	operaciones,
	reglas: [noSeCruzan, sinHuecos],
	memoria: 'un solo arreglo para las dos. Solo se llena cuando no queda ninguna casilla libre.',
	escenarios: [
		{
			titulo: 'Una hacia la otra', texto: 'A crece hacia la derecha y B hacia la izquierda. A pasa de la mitad y sigue teniendo sitio.',
			preparar: [...enA(12, 25, 31, 47), ...enB(90)], mostrar: [...enB(84), ...enA(58), ...deA()],
			muestra: ['avanza.B', 'guarda', 'avanza.A', 'guarda.pasaDeLaMitad', 'sale', 'suelta.comun']
		},
		{
			titulo: 'Seis en una y dos en la otra', texto: 'Ocho casillas repartidas como haga falta. Compáralo con el primer ejemplo de la variante por mitades.',
			preparar: [...enA(3, 8, 15, 21, 36), ...enB(70, 62)], mostrar: enA(40, 55), muestra: ['guarda.seTocan', 'lleno.juntas']
		},
		{
			titulo: 'Las dos bases', texto: 'El primero de A va a la primera casilla. El primero de B, a la última.',
			mostrar: [...enA(10), ...enB(99), mirar], muestra: ['avanza.A.primera', 'avanza.B.primera', 'mirar.dos']
		},
		{
			titulo: 'Lo que una suelta, la otra lo usa', texto: 'El arreglo está lleno. A saca un valor y B aprovecha esa casilla.', parametros: { capacidad: 6 },
			preparar: [...enA(5, 14, 23, 32), ...enB(77, 68)], mostrar: [...deA(), ...enB(59)], muestra: ['suelta.comun', 'guarda.seTocan']
		},
		{
			titulo: 'Una vacía y la otra no', texto: 'B se queda sin nada y se le pide otro valor.',
			preparar: [...enA(6, 13, 27), ...enB(81)], mostrar: deB(2), muestra: ['queda.vacia', 'vacia.peroLaOtraNo']
		}
	],
	retos: [
		{
			titulo: 'Todo para B', texto: 'Haz que la pila B ocupe el arreglo entero.', parametros: { capacidad: 6 }, preparar: [...enA(11), ...enB(50, 40, 30)], limite: 4,
			pista: 'A tiene que dejarle su casilla.', solucion: [...deA(), ...enB(20, 10, 5)],
			logrado: ({ modelo }) => modelo.cuantos('B') === modelo.casillas.length
		},
		{
			titulo: 'De una a otra', texto: 'Pasa los tres valores de A a B, sin perder ninguno. En B tienen que quedar en el orden en que han salido.', preparar: enA(10, 20, 30), limite: 6,
			pista: 'Saca uno de A, escríbelo y apílalo en B. Fíjate en cuál acaba en la base.', solucion: [30, 20, 10].flatMap(v => [...deA(), ...enB(v)]),
			logrado: ({ modelo }) => modelo.cuantos('A') === 0 && modelo.valores('B').join() === '30,20,10'
		}
	],
	casosLimite
};

const mitad = {
	titulo: 'Por mitades',
	resumen: 'La mitad para cada una, fijada de antemano. Una puede quedarse sin sitio con la otra casi vacía.',
	modelo: PilasConMitad,
	dibujar: vistasMitades.amplia.dibujar,
	vistas: vistasMitades,
	vistaMovil: 'estrecha',
	parametros,
	operaciones,
	reglas: [cadaUnaEnSuMitad, sinHuecos],
	memoria: 'un solo arreglo partido en dos. Puede faltar sitio en una mitad y sobrar en la otra.',
	escenarios: [
		{
			titulo: 'No cabe, y hay sitio', texto: 'A quiere guardar seis valores y B tiene dos. Enfrentadas caben los ocho. Aquí, el quinto de A ya se queda fuera.',
			preparar: [...enA(3, 8, 15), ...enB(70, 62)], mostrar: enA(21, 36), muestra: ['guarda.llenaSuMitad', 'lleno.mitad']
		},
		{
			titulo: 'Soltar no ayuda a la otra', texto: 'B deja una casilla libre, pero a A no le sirve de nada.',
			preparar: [...enA(5, 14, 23, 32), ...enB(77, 68)], mostrar: [...deB(), ...enA(41)], muestra: ['suelta.propia', 'lleno.mitad']
		},
		{
			titulo: 'Las dos mitades llenas', texto: 'Ahora sí: no queda sitio en ningún lado.', parametros: { capacidad: 6 },
			preparar: [...enA(4, 9, 16), ...enB(80, 73)], mostrar: enB(65, 52), muestra: ['guarda.llenaSuMitad', 'lleno.mitades']
		}
	],
	retos: [
		{
			titulo: 'Fuera, con medio arreglo libre', texto: 'Consigue que un valor se quede fuera habiendo cuatro casillas libres.', preparar: enA(7, 19), limite: 3,
			pista: 'Las cuatro tienen que ser de la otra pila.', solucion: enA(28, 33, 46),
			logrado: ({ modelo, claves }) => claves.at(-1) === 'lleno.mitad' && modelo.libres === 4
		}
	],
	casosLimite
};

export default definir({
	id: 'dos-pilas',
	textos,
	guia,
	estados: ['activo', 'nuevo', 'borrar', 'encontrado'],
	leyenda: { activo: 'La cima se acaba de mover aquí', nuevo: 'Acaba de llegar', borrar: 'Sale, o se queda fuera', encontrado: 'La cima que miramos' },
	variantes: { enfrentadas, mitad }
});
