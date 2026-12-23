import { definir, numero, presente, lista } from '../../../nucleo/definir.js';
import { HashRobinHood } from './modelo.js';
import { dibujar } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const insertar = (...claves) => claves.map(clave => ['insertar', { clave }]);
const cargar = (...claves) => [['cargar', { claves }]];
const buscar = clave => [['buscar', { clave }]];
const eliminar = clave => [['eliminar', { clave }]];
const comparar = ['comparar', {}];

const guardada = presente(m => m.claves.map(d => d.v), { nombre: 'clave', titulo: 'Clave', min: 0 });

/** true si no hay culpables; si los hay, la lista. */
const ninguna = culpables => culpables.length === 0 || culpables;

function sinCortes(m, dato) {
	const i = m.casillas.indexOf(dato);
	for (let j = m.casaDe(dato); j !== i; j = m.siguiente(j)) {
		if (!m.casillas[j]) {
			return false;
		}
	}
	return true;
}

/** ¿Está esta clave más lejos de lo que permite la que tiene delante? */
function adelantada(m, dato) {
	const anterior = m.casillas[(m.casillas.indexOf(dato) + m.m - 1) % m.m];
	return anterior && dato.pasos > anterior.pasos + 1;
}

const robinHood = {
	titulo: 'Robin Hood',
	resumen: 'La clave que viene de más lejos se queda la casilla.',
	modelo: HashRobinHood,
	dibujar,
	parametros: { casillas: { titulo: 'Casillas', min: 7, max: 12, inicial: 8 } },
	contadores: { sondeos: 'Casillas miradas' },
	leyenda: { comparando: 'Se comparan sus pasos', descartado: 'Se queda fuera' },
	operaciones: {
		insertar: { titulo: 'Insertar', principal: true, campos: [numero('clave', 'Clave', { min: 0 })], ayuda: 'Busca sitio, y se lo quita a quien esté más cerca de su casa' },
		buscar: { titulo: 'Buscar', campos: [guardada], ayuda: 'Se detiene en cuanto la clave ya no puede estar más adelante' },
		eliminar: { titulo: 'Eliminar', campos: [guardada], frecuencia: 5, ayuda: 'Saca la clave y acerca las que siguen a su casa' },
		cargar: { titulo: 'Insertar varias', campos: [lista('claves', 'Claves', { min: 0, maximo: 8 })], frecuencia: 2, ayuda: 'Una detrás de otra, sin parar en cada casilla' },
		comparar: { titulo: 'Comparar con lineal', frecuencia: 2, ayuda: 'Las mismas claves en una tabla donde nadie quita el sitio' },
		vaciar: { titulo: 'Vaciar' }
	},
	reglas: [
		{ texto: 'Cada clave lleva bien la cuenta de los pasos que hay desde su casa.', revisar: m => ninguna(m.claves.filter(d => d.pasos !== m.pasosHasta(d, m.casillas.indexOf(d)))) },
		{ texto: 'Entre la casa de una clave y su casilla no hay ninguna vacía.', revisar: m => ninguna(m.claves.filter(d => !sinCortes(m, d))) },
		{ texto: 'De una clave a la siguiente, los pasos aumentan como mucho en uno.', revisar: m => ninguna(m.claves.filter(d => adelantada(m, d))) }
	],
	escenarios: [
		{ titulo: 'Quitarle el sitio a otra', texto: 'La clave que llega ha dado más pasos que la que ocupa la casilla.', preparar: insertar(8, 16, 9), mostrar: insertar(24), muestra: ['insertar.empate', 'insertar.gana', 'insertar.cambio', 'insertar.recolocada'] },
		{ titulo: 'Buscar una que no está', texto: 'Se sabe antes de llegar a una casilla vacía.', preparar: insertar(8, 16, 9, 24, 12), mostrar: buscar(32), muestra: ['buscar.sigue', 'buscar.parar'] },
		{ titulo: 'Eliminar sin dejar marcas', texto: 'Las que siguen se acercan un paso, hasta dar con una que ya está en su casa.', preparar: insertar(8, 16, 9, 24, 12), mostrar: eliminar(16), muestra: ['eliminar.hueco', 'atras.mueve', 'atras.casa'] },
		{ titulo: 'Una empuja a otra', texto: 'La que pierde su sitio se lo quita a una tercera.', preparar: insertar(8, 16, 9, 10), mostrar: insertar(24), muestra: ['insertar.gana', 'insertar.recolocada'] },
		{ titulo: 'Al final, vuelta al principio', texto: 'Los pasos se siguen contando al pasar de la última casilla a la primera.', preparar: insertar(15, 23, 8), mostrar: insertar(31), muestra: ['vuelta', 'insertar.gana'] },
		{ titulo: 'Contra el sondeo lineal', texto: 'Las mismas claves suman los mismos pasos, pero mejor repartidos.', preparar: insertar(8, 9, 10), mostrar: [...cargar(16, 24), comparar], muestra: ['cargar.quita', 'comparar.suma', 'comparar.mejor'] }
	],
	retos: [
		{
			titulo: 'Mueve a dos', texto: 'Inserta una sola clave que haga perder su sitio a otras dos.', preparar: insertar(8, 16, 9, 10), limite: 1,
			pista: 'Tiene que venir de más atrás que las dos.', solucion: insertar(32),
			logrado: ({ claves }) => claves.filter(c => c === 'insertar.cambio').length >= 2
		},
		{
			titulo: 'Todas cerca de casa', texto: 'Elimina una sola clave para que ninguna quede a más de 1 paso de su casa.', preparar: insertar(8, 16, 9, 24), limite: 1,
			pista: 'Solo se acercan las que están detrás de la que sale.', solucion: eliminar(16),
			logrado: ({ modelo }) => modelo.claves.length === 3 && modelo.claves.every(d => d.pasos <= 1)
		}
	],
	casosLimite: [
		[...buscar(3), ...eliminar(3), comparar, ['vaciar', {}], ...insertar(3), comparar, ...buscar(3), ...insertar(3), ...eliminar(3)],
		[...insertar(0, 8, 16, 24, 32, 40, 48, 56), ...buscar(64), ...insertar(64), ...insertar(56), comparar, ...eliminar(0), ...insertar(7)],
		[...insertar(0, 1, 2, 3, 4, 5, 6, 7), ...insertar(15), ...buscar(15), ...eliminar(7), ...insertar(8), comparar, ...eliminar(8)],
		[...cargar(8, 8, 16, 9, 24, 17, 5, 13), ...cargar(6, 14, 22, 30), ...insertar(16)],
		[...insertar(9, 17, 8, 16), ...buscar(25), ...eliminar(16)]
	]
};

export default definir({
	id: 'hash-robin-hood', textos, guia,
	estados: ['activo', 'comparando', 'nuevo', 'encontrado', 'borrar', 'descartado'],
	variantes: { robinHood }
});
