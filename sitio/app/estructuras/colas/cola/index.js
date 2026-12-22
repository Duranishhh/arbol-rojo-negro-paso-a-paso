import { definir, numero } from '../../../nucleo/definir.js';
import { ColaLineal, ColaCircular, ColaDinamica } from './modelo.js';
import { dibujarLineal, dibujarCircular, dibujarSoloAnillo, dibujarSoloArreglo, dibujarDinamica } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const encolar = (...valores) => valores.map(valor => ['encolar', { valor }]);
const desencolar = (veces = 1) => Array.from({ length: veces }, () => ['desencolar', {}]);

const operaciones = {
	encolar: { titulo: 'Encolar', principal: true, campos: [numero()], ayuda: 'Entra por el final' },
	desencolar: { titulo: 'Desencolar', frecuencia: 6, ayuda: 'Sale el que está en el frente' },
	consultar: { titulo: 'Mirar el frente', frecuencia: 2, ayuda: 'Dice quién es el siguiente, sin sacarlo' },
	vaciar: { titulo: 'Vaciar' }
};

const capacidad = { titulo: 'Casillas', min: 4, max: 8, inicial: 6 };

// ---- Reglas -------------------------------------------------------------------

/** Nadie se cuela: del frente al final, los turnos de llegada van creciendo. */
const ordenDeLlegada = {
	texto: 'Del frente al final están en el orden en que llegaron.',
	revisar: m => {
		const colados = m.enOrden.filter((d, i, todos) => i > 0 && d.turno < todos[i - 1].turno);
		return colados.length === 0 || colados;
	}
};

const seguidas = {
	texto: 'Los datos ocupan casillas seguidas, del frente al final.',
	revisar: m => {
		const mal = m.casillas.flatMap((d, i) => (Boolean(d) !== (i >= m.frente && i <= m.final) ? [`a[${i}]`] : []));
		return mal.length === 0 || mal;
	}
};

const seguidasDandoLaVuelta = {
	texto: 'Los datos ocupan casillas seguidas desde el frente, dando la vuelta si hace falta.',
	revisar: m => {
		const n = m.casillas.length;
		const ocupadas = m.casillas.filter(Boolean).length;
		const mal = m.casillas.flatMap((d, i) => (Boolean(d) !== ((i - m.frente + n) % n < ocupadas) ? [`a[${i}]`] : []));
		return mal.length === 0 || mal;
	}
};

const contadorExacto = {
	texto: 'El contador dice cuántas casillas están ocupadas.',
	revisar: m => m.contador === m.casillas.filter(Boolean).length || ['contador']
};

const nulosALaVez = {
	texto: 'Frente y final son nulos a la vez, o no lo es ninguno.',
	revisar: m => (m.frente === null) === (m.final === null) || [m.frente || m.final]
};

const acabaEnElFinal = {
	texto: 'Siguiendo los enlaces desde el frente se acaba en el final.',
	// Si falta uno de los dos punteros, ya lo dice la regla anterior.
	revisar: m => !m.frente || !m.final || m.enOrden.at(-1) === m.final || [m.enOrden.at(-1)]
};

// ---- Variantes ----------------------------------------------------------------

const costesComunes = [
	{ operacion: 'Encolar', medio: '1', peor: '1' },
	{ operacion: 'Desencolar', medio: '1', peor: '1' },
	{ operacion: 'Mirar el frente', medio: '1', peor: '1' }
];
const buscar = { operacion: 'Buscar un valor', mejor: '1', medio: 'n', peor: 'n', porque: 'Una cola no está hecha para esto: habría que mirar los datos de uno en uno.' };

const lineal = {
	titulo: 'Lineal',
	resumen: 'Sobre un arreglo, sin reutilizar casillas: frente y final solo van hacia la derecha.',
	modelo: ColaLineal,
	dibujar: dibujarLineal,
	parametros: { capacidad },
	estados: ['activo', 'nuevo', 'borrar', 'encontrado'],
	operaciones: { ...operaciones, compactar: { titulo: 'Compactar', frecuencia: 2, ayuda: 'Corre los datos al principio para recuperar las casillas gastadas' } },
	reglas: [seguidas, ordenDeLlegada],
	costes: [...costesComunes, { operacion: 'Compactar', medio: 'n', peor: 'n', porque: 'Hay que mover todos los datos que queden dentro.' }, buscar],
	memoria: 'el arreglo entero desde el principio, esté lleno o no.',
	escenarios: [
		{
			titulo: 'El primero en llegar, el primero en salir', texto: 'Uno entra por el final y otro sale por el frente.',
			preparar: encolar(15, 8, 23), mostrar: [...encolar(42), ...desencolar()], muestra: ['lineal.encolar.avanza', 'encolar.entra', 'desencolar.sale', 'lineal.desencolar.avanza']
		},
		{
			titulo: 'Parece llena y no lo está', texto: 'Hay dos casillas libres, pero el final ya no puede avanzar.', parametros: { capacidad: 5 },
			preparar: [...encolar(10, 20, 30, 40, 50), ...desencolar(2)], mostrar: encolar(60), muestra: ['lineal.encolar.falsa']
		},
		{
			titulo: 'Recuperar las casillas gastadas', texto: 'Compactar hace sitio, pero obliga a mover todos los datos.', parametros: { capacidad: 5 },
			preparar: [...encolar(10, 20, 30, 40, 50), ...desencolar(2)], mostrar: [['compactar', {}], ...encolar(60)], muestra: ['lineal.compactar.inicio', 'lineal.compactar.primero', 'lineal.compactar.resto', 'lineal.compactar.fin']
		},
		{
			titulo: 'Vacía y sin sitio', texto: 'Sale el último que quedaba y, aun así, nadie puede entrar.', parametros: { capacidad: 4 },
			preparar: [...encolar(17, 23, 39, 45), ...desencolar(3)], mostrar: [...desencolar(), ...encolar(12)], muestra: ['lineal.desencolar.ultimo', 'lineal.encolar.falsa']
		}
	],
	retos: [
		{
			titulo: 'Provoca el falso desbordamiento', texto: 'Consigue que la cola rechace un valor teniendo casillas libres.', parametros: { capacidad: 4 }, preparar: encolar(6, 11, 4), limite: 3,
			pista: 'El final tiene que llegar a la última casilla, y el frente, salir de la primera.', solucion: [...encolar(18), ...desencolar(), ...encolar(25)],
			logrado: ({ claves }) => claves.includes('lineal.encolar.falsa')
		},
		{
			titulo: 'Haz sitio sin sacar a nadie', texto: 'Mete un valor más sin desencolar ni vaciar.', parametros: { capacidad: 4 }, preparar: [...encolar(6, 11, 4, 18), ...desencolar(2)], limite: 2,
			pista: 'Las dos casillas rayadas se pueden recuperar.', solucion: [['compactar', {}], ...encolar(25)],
			logrado: ({ claves, operaciones: hechas }) => claves.includes('encolar.entra') && !hechas.includes('desencolar') && !hechas.includes('vaciar')
		}
	],
	casosLimite: [
		[...desencolar(), ['consultar', {}], ['compactar', {}], ...encolar(1), ['consultar', {}], ...desencolar(2), ['compactar', {}]],
		[...encolar(1, 2, 3, 4, 5, 6, 7), ...desencolar(7), ...encolar(8), ['compactar', {}], ...encolar(9)],
		[...encolar(5, 5, 5), ...desencolar(3), ['vaciar', {}], ['vaciar', {}]]
	]
};

const circular = {
	titulo: 'Circular',
	resumen: 'Sobre un arreglo en el que, después de la última casilla, viene la primera.',
	modelo: ColaCircular,
	dibujar: dibujarCircular,
	vistaMovil: 'anillo',
	vistas: {
		ambos: { titulo: 'Anillo y arreglo', dibujar: dibujarCircular },
		anillo: { titulo: 'Solo el anillo', dibujar: dibujarSoloAnillo },
		arreglo: { titulo: 'Solo el arreglo', dibujar: dibujarSoloArreglo }
	},
	parametros: { capacidad },
	estados: ['activo', 'nuevo', 'borrar', 'encontrado'],
	operaciones,
	reglas: [contadorExacto, seguidasDandoLaVuelta, ordenDeLlegada],
	costes: [...costesComunes, buscar],
	memoria: 'el arreglo entero desde el principio, y un número más para el contador.',
	escenarios: [
		{
			titulo: 'El final da la vuelta', texto: 'La cola lineal rechazaría este valor. Aquí cabe.',
			preparar: [...encolar(10, 20, 30, 40, 50, 60), ...desencolar(2)], mostrar: encolar(70), muestra: ['circular.encolar.vuelta', 'circular.encolar.cuenta']
		},
		{
			titulo: 'Llena: lo dice el contador', texto: 'Se ocupa la última casilla libre y el siguiente ya no cabe.', parametros: { capacidad: 5 },
			preparar: [...encolar(12, 31, 50, 44, 27), ...desencolar(2), ...encolar(19)], mostrar: encolar(16, 38), muestra: ['circular.encolar.completa', 'circular.encolar.llena']
		},
		{
			titulo: 'Vacía: los punteros, igual que llena', texto: 'Sale el último. Fíjate en dónde quedan frente y final.', parametros: { capacidad: 5 },
			preparar: [...encolar(14, 26), ...desencolar()], mostrar: desencolar(2), muestra: ['circular.desencolar.sinNadie', 'circular.desencolar.vacia', 'circular.vacia']
		},
		{
			titulo: 'El frente también da la vuelta', texto: 'Los datos están partidos: unos al final del arreglo y otros al principio.',
			preparar: [...encolar(10, 20, 30, 40, 50, 60), ...desencolar(5), ...encolar(70, 80)], mostrar: [['consultar', {}], ...desencolar()], muestra: ['circular.desencolar.vuelta']
		},
		{
			titulo: 'Entrar y salir sin parar', texto: 'Con cuatro casillas se puede atender a cualquiera que llegue, siempre que salgan otros.', parametros: { capacidad: 4 },
			preparar: encolar(21, 34, 48), mostrar: [...desencolar(), ...encolar(52), ...desencolar(), ...encolar(67), ...desencolar(), ...encolar(73)], muestra: ['circular.desencolar.avanza', 'circular.encolar.vuelta']
		}
	],
	retos: [
		{
			titulo: 'Cola partida', texto: 'Deja al menos dos datos dentro, con el final en una casilla anterior a la del frente.', parametros: { capacidad: 4 }, preparar: encolar(11, 22, 33), limite: 3,
			pista: 'El final tiene que dar la vuelta, y para eso la posición 0 debe estar libre.', solucion: [...encolar(44), ...desencolar(), ...encolar(55)],
			logrado: ({ modelo }) => modelo.contador >= 2 && modelo.final < modelo.frente
		},
		{
			titulo: 'Llena desde el medio', texto: 'Llena la cola con el frente en la posición 2.', parametros: { capacidad: 4 }, preparar: encolar(5, 10, 15), limite: 5,
			pista: 'Cada vez que sale uno, el frente avanza una casilla.', solucion: [...desencolar(2), ...encolar(20, 25, 30)],
			logrado: ({ modelo }) => modelo.contador === modelo.casillas.length && modelo.frente === 2
		}
	],
	casosLimite: [
		[...desencolar(), ['consultar', {}], ...encolar(1), ['consultar', {}], ...desencolar(2)],
		[...encolar(1, 2, 3, 4, 5, 6, 7), ...desencolar(6), ...encolar(8), ...desencolar(), ['vaciar', {}], ...desencolar()],
		[...encolar(5, 5, 5, 5, 5), ...desencolar(5), ...encolar(6), ...desencolar(), ...encolar(7)]
	]
};

const dinamica = {
	titulo: 'Dinámica',
	resumen: 'Sobre una lista enlazada: crece nodo a nodo, sin un tamaño fijado de antemano.',
	modelo: ColaDinamica,
	dibujar: dibujarDinamica,
	estados: ['activo', 'nuevo', 'borrar', 'encontrado'],
	operaciones,
	reglas: [nulosALaVez, acabaEnElFinal, ordenDeLlegada],
	costes: [
		...costesComunes,
		{ operacion: 'Vaciar', medio: 'n', peor: 'n', porque: 'Hay que liberar los nodos uno a uno, salvo en los lenguajes que recuperan la memoria solos.' },
		buscar
	],
	memoria: 'la justa para los datos que hay en cada momento, más un enlace por cada uno.',
	escenarios: [
		{
			titulo: 'Entra uno y sale otro', texto: 'El final lleva directo al último y el frente, al primero.',
			preparar: encolar(12, 7, 30), mostrar: [...encolar(25), ...desencolar()], muestra: ['dinamica.encolar.enlaza', 'dinamica.encolar.final', 'dinamica.desencolar.avanza']
		},
		{ titulo: 'El primero de todos', texto: 'Con la cola vacía cambian los dos punteros.', mostrar: encolar(18), muestra: ['dinamica.encolar.frente', 'dinamica.encolar.finalUnico'] },
		{ titulo: 'Sale el único que quedaba', texto: 'Frente y final tienen que acabar en nulo.', preparar: encolar(18), mostrar: desencolar(), muestra: ['dinamica.desencolar.frenteNulo', 'dinamica.desencolar.finalNulo'] },
		{
			titulo: 'Nada se gasta', texto: 'La misma historia que atascaba el arreglo: cinco entran, salen dos y llega otro.',
			preparar: [...encolar(10, 20, 30, 40, 50), ...desencolar()], mostrar: [...desencolar(), ...encolar(60)], muestra: ['dinamica.desencolar.libera', 'dinamica.encolar.final']
		}
	],
	retos: [
		{
			titulo: 'Dos punteros, un nodo', texto: 'Consigue que frente y final señalen al mismo nodo.', preparar: encolar(3, 14, 8), limite: 2,
			pista: 'Solo ocurre cuando hay un único dato.', solucion: desencolar(2), logrado: ({ modelo }) => modelo.frente !== null && modelo.frente === modelo.final
		},
		{
			titulo: 'Vuelve a la cola', texto: 'Pasa el primero al último lugar: tiene que quedar 14, 8, 3.', preparar: encolar(3, 14, 8), limite: 2,
			pista: 'Sácalo y haz que vuelva a entrar.', solucion: [...desencolar(), ...encolar(3)], logrado: ({ modelo }) => modelo.valores.join() === '14,8,3'
		}
	],
	casosLimite: [
		[...desencolar(), ['consultar', {}], ...encolar(1), ['consultar', {}], ...desencolar(2)],
		[...encolar(1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11), ['vaciar', {}], ['vaciar', {}]],
		[...encolar(5, 5), ...desencolar(2), ...encolar(5)]
	]
};

export default definir({
	id: 'cola',
	textos,
	guia,
	estados: ['activo', 'nuevo', 'borrar', 'encontrado'],
	leyenda: { nuevo: 'Acaba de llegar', borrar: 'Sale, o se queda fuera', encontrado: 'El siguiente en salir' },
	variantes: { lineal, circular, dinamica }
});
