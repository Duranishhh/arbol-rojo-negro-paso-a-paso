import { definir, numero } from '../../../nucleo/definir.js';
import { ColaConDosPilas, ColaDeIdaYVuelta, PilaConDosColas } from './modelo.js';
import { dibujarCola, dibujarPila, dibujarSoloPilas, dibujarSoloColas } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const encolar = (...valores) => valores.map(valor => ['encolar', { valor }]);
const desencolar = (veces = 1) => Array.from({ length: veces }, () => ['desencolar', {}]);
const apilar = (...valores) => valores.map(valor => ['apilar', { valor }]);
const desapilar = (veces = 1) => Array.from({ length: veces }, () => ['desapilar', {}]);
const mirar = ['mirar', {}];

// ---- Reglas -------------------------------------------------------------------

/** Los que tienen delante a alguien que llegó más tarde. */
const porOrdenDeLlegada = texto => ({
	texto,
	revisar: m => {
		const mal = m.enOrden.filter((d, i, todos) => i > 0 && d.turno < todos[i - 1].turno);
		return mal.length === 0 || mal;
	}
});

const enOrdenEntreLasDos = porOrdenDeLlegada('La salida, de la cima a la base, y después la entrada, de la base a la cima, van por orden de llegada.');

const cuatroMovimientos = {
	texto: 'Ningún dato hace más de cuatro movimientos.',
	revisar: m => {
		const mal = m.enOrden.filter(d => d.movimientos > 4);
		return mal.length === 0 || mal;
	}
};

const mediaDeTres = {
	texto: 'De media, cada operación gasta como mucho tres movimientos.',
	revisar: m => m.total <= 3 * m.hechas || []
};

const unaVacia = {
	texto: 'Una de las dos colas está vacía.',
	revisar: m => m.colas.A.length === 0 || m.colas.B.length === 0 || m.colas[m.auxiliar]
};

// ---- Variantes ----------------------------------------------------------------

const operacionesDeCola = {
	encolar: { titulo: 'Encolar', principal: true, frecuencia: 9, campos: [numero()], ayuda: 'Entra por el final' },
	desencolar: { titulo: 'Desencolar', frecuencia: 7, ayuda: 'Sale quien llegó antes' },
	mirar: { titulo: 'Mirar el frente', frecuencia: 2, ayuda: 'Dice quién es el siguiente, sin sacarlo' },
	vaciar: { titulo: 'Vaciar' }
};

const vistasDeCola = {
	todo: { titulo: 'Por dentro y por fuera', dibujar: dibujarCola },
	dentro: { titulo: 'Solo las dos pilas', dibujar: dibujarSoloPilas }
};

const cola = {
	titulo: 'Cola',
	resumen: 'Los datos solo cambian de pila cuando hay que sacar a alguien y la salida está vacía.',
	modelo: ColaConDosPilas,
	dibujar: dibujarCola,
	vistas: vistasDeCola,
	vistaMovil: 'dentro',
	operaciones: operacionesDeCola,
	reglas: [enOrdenEntreLasDos, cuatroMovimientos, mediaDeTres],
	costes: [
		{ operacion: 'Encolar', medio: '1', peor: '1' },
		{ operacion: 'Desencolar', medio: '1 amortizado', peor: 'n', porque: 'Una vez puede mover todos los datos, pero cada dato solo se trasvasa una vez en su vida.' },
		{ operacion: 'Mirar el frente', medio: '1 amortizado', peor: 'n', porque: 'Si la salida está vacía, también hay que hacer el trasvase.' },
		{ operacion: 'Saber si está vacía', medio: '1', peor: '1' }
	],
	memoria: 'solo los datos que haya, repartidos entre las dos pilas.',
	escenarios: [
		{
			titulo: 'Un trasvase y varias salidas baratas', texto: 'La primera salida obliga a pasarlos todos. Las dos siguientes cuestan un solo movimiento.',
			preparar: encolar(1, 2, 3), mostrar: [...desencolar(), ...encolar(4, 5), ...desencolar(2)], muestra: ['trasvase.inicio', 'trasvase.ultimo', 'cola.sale', 'cola.encolar', 'cola.sale.directa']
		},
		{
			titulo: 'Sin prisa por pasar datos', texto: 'Hay datos en las dos pilas. Los de la entrada esperan a que la salida se vacíe.',
			preparar: [...encolar(10, 20, 30), ...desencolar(), ...encolar(40, 50)], mostrar: desencolar(3), muestra: ['cola.sale.directa', 'trasvase.inicio']
		},
		{
			titulo: 'Entran seis y salen seis', texto: 'La primera salida gasta trece movimientos y todo lo demás, uno. La media acaba en dos.',
			preparar: encolar(11, 22, 33, 44, 55, 66), mostrar: desencolar(6), muestra: ['trasvase.sigue', 'cola.sale.directa']
		},
		{
			titulo: 'Mirar también puede costar', texto: 'Para ver el frente hay que hacer el trasvase, y así la salida siguiente ya es barata.',
			preparar: encolar(7, 14, 21), mostrar: [mirar, ...desencolar()], muestra: ['cola.mirar', 'cola.sale.directa']
		},
		{
			titulo: 'Vacía de verdad', texto: 'La entrada ya está vacía, pero en la cola todavía queda alguien.',
			preparar: [...encolar(8, 16), ...desencolar()], mostrar: desencolar(2), muestra: ['cola.sale.directa', 'cola.vacia']
		}
	],
	retos: [
		{
			titulo: 'La salida más cara', texto: 'Consigue que un solo desencolar gaste nueve movimientos.', preparar: encolar(5, 10), limite: 3,
			pista: 'Dos por cada dato que se trasvasa y uno más por el que sale.', solucion: [...encolar(15, 20), ...desencolar()],
			logrado: ({ modelo, operaciones: hechas }) => hechas.at(-1) === 'desencolar' && modelo.gasto === 9
		},
		{
			titulo: 'Tres salidas baratas', texto: 'Desencola tres veces seguidas gastando un solo movimiento en cada una.', preparar: encolar(6, 12, 18), limite: 4,
			pista: 'El trasvase no hace falta pagarlo al desencolar.', solucion: [mirar, ...desencolar(3)],
			logrado: ({ modelo, operaciones: hechas }) => hechas.length >= 3 && hechas.slice(-3).every(o => o === 'desencolar') && modelo.gastos.slice(-3).every(g => g.v === 1)
		}
	],
	casosLimite: [
		[...desencolar(), mirar, ...encolar(1), mirar, ...desencolar(2)],
		[...encolar(1, 2, 3, 4, 5, 6, 7, 8), ...desencolar(3), ...encolar(9, 10, 11), ['vaciar', {}], ...desencolar()],
		[...encolar(5, 5), ...desencolar(), ...encolar(5), ...desencolar(2)]
	]
};

const vuelta = {
	titulo: 'Cola, ida y vuelta',
	resumen: 'El error caro: después de cada salida se devuelve todo a la entrada.',
	modelo: ColaDeIdaYVuelta,
	dibujar: dibujarCola,
	vistas: vistasDeCola,
	vistaMovil: 'dentro',
	operaciones: operacionesDeCola,
	reglas: [enOrdenEntreLasDos],
	costes: [
		{ operacion: 'Encolar', medio: '1', peor: '1' },
		{ operacion: 'Desencolar', medio: 'n', peor: 'n', porque: 'Cada salida pasa todos los datos y después devuelve los que quedan.' },
		{ operacion: 'Mirar el frente', medio: 'n', peor: 'n', porque: 'Van y vuelven todos, aunque no salga nadie.' },
		{ operacion: 'Sacar n datos seguidos', medio: 'n²', peor: 'n²', porque: 'Con la otra versión serían unos tres movimientos por dato.' }
	],
	memoria: 'solo los datos que haya, repartidos entre las dos pilas.',
	escenarios: [
		{
			titulo: 'El trabajo que se tira', texto: 'Los datos ya estaban en orden en la salida, y se devuelven a la entrada.',
			preparar: encolar(1, 2, 3), mostrar: desencolar(2), muestra: ['trasvase.inicio', 'vuelta.sale', 'vuelta.devuelve']
		},
		{
			titulo: 'Entran seis y salen seis', texto: 'La misma historia que en la otra versión, pero aquí cada salida vuelve a moverlos a todos. La media acaba en siete.',
			preparar: [...encolar(11, 22, 33, 44, 55, 66), ...desencolar(3)], mostrar: desencolar(3), muestra: ['vuelta.devuelve', 'vuelta.sale']
		},
		{
			titulo: 'Solo por mirar', texto: 'Ida y vuelta de todos los datos sin que salga nadie.',
			preparar: encolar(9, 4, 13), mostrar: [mirar], muestra: ['vuelta.mirar', 'vuelta.devuelve']
		}
	],
	retos: [
		{
			titulo: 'Quince de una vez', texto: 'Consigue que una sola operación gaste quince movimientos.', preparar: encolar(3, 6), limite: 3,
			pista: 'Con tres datos gasta once. Prueba con uno más.', solucion: [...encolar(9, 12), ...desencolar()],
			logrado: ({ modelo }) => modelo.gasto === 15
		}
	],
	casosLimite: [
		[...desencolar(), mirar, ...encolar(1), mirar, ...desencolar(2)],
		[...encolar(1, 2, 3, 4, 5, 6, 7, 8), ...desencolar(7), ['vaciar', {}], ...encolar(9)]
	]
};

const pila = {
	titulo: 'Pila con dos colas',
	resumen: 'Al revés: una pila hecha con colas. Para llegar al último hay que apartar a todos los demás.',
	modelo: PilaConDosColas,
	dibujar: dibujarPila,
	vistas: {
		todo: { titulo: 'Por dentro y por fuera', dibujar: dibujarPila },
		dentro: { titulo: 'Solo las dos colas', dibujar: dibujarSoloColas }
	},
	vistaMovil: 'dentro',
	operaciones: {
		apilar: { titulo: 'Apilar', principal: true, frecuencia: 9, campos: [numero()], ayuda: 'Entra por la cima' },
		desapilar: { titulo: 'Desapilar', frecuencia: 6, ayuda: 'Sale el último que llegó' },
		mirar: { titulo: 'Mirar la cima', frecuencia: 2, ayuda: 'Dice quién es el último, sin sacarlo' },
		vaciar: { titulo: 'Vaciar' }
	},
	reglas: [porOrdenDeLlegada('Los datos van por orden de llegada: primero los de la otra cola y después los de la cola en uso.'), unaVacia],
	costes: [
		{ operacion: 'Apilar', medio: '1', peor: '1' },
		{ operacion: 'Desapilar', medio: 'n', peor: 'n', porque: 'Todos los demás cambian de cola, y la próxima vez también.' },
		{ operacion: 'Mirar la cima', medio: 'n', peor: 'n', porque: 'Baja a constante si se apunta aparte quién llegó el último.' },
		{ operacion: 'Saber si está vacía', medio: '1', peor: '1' }
	],
	memoria: 'solo los datos que haya. La segunda cola está vacía entre una operación y otra.',
	escenarios: [
		{
			titulo: 'Sacar al último de una cola', texto: 'Los demás se apartan a la otra cola, y las dos se cambian el papel.',
			preparar: apilar(1, 2, 3), mostrar: [...desapilar(), ...apilar(4)], muestra: ['pila.inicio', 'pila.pasa', 'pila.sale', 'pila.cambio', 'pila.apilar']
		},
		{
			titulo: 'Caro una vez y otra', texto: 'Aquí no hay descanso: cada salida vuelve a mover a todos los demás.',
			preparar: apilar(10, 20, 30, 40), mostrar: desapilar(3), muestra: ['pila.pasa.sigue', 'pila.sale']
		},
		{
			titulo: 'Solo por mirar la cima', texto: 'También el último cambia de cola, porque nadie sale.',
			preparar: apilar(6, 2, 9), mostrar: [mirar], muestra: ['pila.mirar', 'pila.mirar.pasa', 'pila.cambio']
		},
		{
			titulo: 'Cuando solo hay uno', texto: 'Está en el frente y al final a la vez: no hay a quién apartar.',
			preparar: apilar(25), mostrar: desapilar(2), muestra: ['pila.sale.unico', 'pila.vacia']
		}
	],
	retos: [
		{
			titulo: 'Sin apartar a nadie', texto: 'Apila cuatro datos y sácalos los cuatro, gastando ocho movimientos en total.', limite: 8,
			pista: 'No hace falta meterlos todos antes de empezar a sacar.', solucion: [1, 2, 3, 4].flatMap(v => [...apilar(v), ...desapilar()]),
			logrado: ({ modelo, operaciones: hechas }) => hechas.filter(o => o === 'desapilar').length === 4 && modelo.llegadas === 4 && modelo.total === 8 && modelo.enOrden.length === 0
		},
		{
			titulo: 'Vuelta a la cola A', texto: 'Saca uno o más datos y termina con la cola A en uso y dos datos dentro.', preparar: apilar(3, 5, 7, 9), limite: 2,
			pista: 'Cada vez que se aparta a los demás, las colas se cambian el papel.', solucion: desapilar(2),
			logrado: ({ modelo }) => modelo.enUso === 'A' && modelo.enOrden.length === 2
		}
	],
	casosLimite: [
		[...desapilar(), mirar, ...apilar(1), mirar, ...desapilar(2)],
		[...apilar(1, 2, 3, 4, 5, 6, 7, 8), mirar, ...desapilar(), ['vaciar', {}], ...apilar(9)],
		[...apilar(5, 5), ...desapilar(), ...apilar(5), ...desapilar(2)]
	]
};

export default definir({
	id: 'cola-dos-pilas',
	textos,
	guia,
	estados: ['activo', 'nuevo', 'borrar', 'encontrado'],
	variantes: { cola, vuelta, pila }
});
