import { definir, numero } from '../../../nucleo/definir.js';
import { PilaEstatica, PilaDinamica } from './modelo.js';
import { dibujarEstatica, dibujarDinamica } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const apilar = (...valores) => valores.map(valor => ['apilar', { valor }]);
const desapilar = (veces = 1) => Array.from({ length: veces }, () => ['desapilar', {}]);
const consultar = ['consultar', {}];
const vaciar = ['vaciar', {}];

const operaciones = {
	apilar: { titulo: 'Apilar', principal: true, campos: [numero()], ayuda: 'Pone un valor encima de todos' },
	desapilar: { titulo: 'Desapilar', frecuencia: 6, ayuda: 'Saca el valor de la cima' },
	consultar: { titulo: 'Mirar la cima', frecuencia: 2, ayuda: 'Dice qué valor hay arriba, sin sacarlo' },
	vaciar: { titulo: 'Vaciar', ayuda: 'Quita todos los valores' }
};

// ---- Reglas -------------------------------------------------------------------

const sinHuecos = {
	texto: 'De la base a la cima, cada casilla guarda un valor de la pila.',
	revisar: m => {
		const mal = m.casillas.slice(0, m.cima + 1).flatMap((d, i) => (!d || d.resto ? [`a[${i}]`] : []));
		return mal.length === 0 || mal;
	}
};

const ultimoArriba = {
	texto: 'Cada valor entró después que el que tiene debajo.',
	revisar: m => {
		const mal = m.enOrden.filter((d, i, todos) => i > 0 && d.turno < todos[i - 1].turno);
		return mal.length === 0 || mal;
	}
};

const nadieSePierde = {
	texto: 'Bajando por los enlaces desde la cima se pasa por todos los nodos y se acaba en nulo.',
	revisar: m => m.nodos.length === m.tamano
};

// ---- Variantes ----------------------------------------------------------------

const costesComunes = [
	{ operacion: 'Apilar', medio: '1', peor: '1', porque: 'Haya los que haya, solo se toca la cima. Los demás no se mueven.' },
	{ operacion: 'Desapilar', medio: '1', peor: '1' },
	{ operacion: 'Mirar la cima', medio: '1', peor: '1' }
];
const buscar = { operacion: 'Buscar un valor', mejor: '1', medio: 'n', peor: 'n', porque: 'Una pila no está hecha para esto: habría que ir quitando los de encima.' };

const estatica = {
	titulo: 'Estática',
	resumen: 'Sobre un arreglo de tamaño fijo: la cima es la posición del último valor.',
	modelo: PilaEstatica,
	dibujar: dibujarEstatica,
	parametros: { capacidad: { titulo: 'Casillas', min: 3, max: 8, inicial: 5 } },
	operaciones,
	reglas: [sinHuecos, ultimoArriba],
	costes: [...costesComunes, { operacion: 'Vaciar', medio: '1', peor: '1', porque: 'Basta con devolver la cima a −1. No hace falta borrar nada.' }, buscar],
	memoria: 'el arreglo entero desde el principio, esté lleno o no.',
	escenarios: [
		{
			titulo: 'El último en entrar, el primero en salir', texto: 'Entra uno por arriba y salen dos, también por arriba.',
			preparar: apilar(10, 20), mostrar: [...apilar(30), ...desapilar(2)], muestra: ['estatica.apilar.sube', 'estatica.apilar.entra', 'desapilar.sale', 'estatica.desapilar.baja']
		},
		{
			titulo: 'Entran 1, 2, 3 y salen 3, 2, 1', texto: 'Al sacarlo todo, el orden queda al revés.',
			preparar: apilar(1, 2, 3), mostrar: desapilar(3), muestra: ['desapilar.sale', 'estatica.desapilar.queda']
		},
		{
			titulo: 'No cabe ni uno más', texto: 'Se ocupa la última casilla libre y el siguiente se queda fuera.', parametros: { capacidad: 4 },
			preparar: apilar(15, 8, 23), mostrar: apilar(42, 16), muestra: ['estatica.apilar.entra', 'estatica.apilar.llena']
		},
		{
			titulo: 'Sacar de una pila vacía', texto: 'Sale el único que quedaba y se pide otro.',
			preparar: apilar(7), mostrar: desapilar(2), muestra: ['estatica.desapilar.queda', 'estatica.desapilar.vaciaConRestos']
		},
		{
			titulo: 'Lo que queda escrito', texto: 'Sacar y vaciar no borran nada: solo se mueve la cima.',
			preparar: apilar(12, 25, 40), mostrar: [...desapilar(), ...apilar(99), vaciar], muestra: ['estatica.desapilar.baja', 'estatica.apilar.pisa', 'estatica.vaciar']
		}
	],
	retos: [
		{
			titulo: 'Ni derecho ni al revés', texto: 'Apila 1, 2 y 3, en ese orden, y consigue que salgan 2, 3, 1.', limite: 6,
			pista: 'No hace falta que entren todos antes de empezar a sacar.', solucion: [...apilar(1, 2), ...desapilar(), ...apilar(3), ...desapilar(2)],
			logrado: ({ modelo }) => salidasDe(modelo) === '2,3,1' && entraronEnOrden(modelo)
		},
		{
			titulo: 'Dos dentro y dos restos', texto: 'Deja dos valores en la pila y otros dos escritos por encima de la cima.', preparar: apilar(5, 9), limite: 4,
			pista: 'Un resto es un valor que estuvo dentro y ya salió.', solucion: [...apilar(14, 3), ...desapilar(2)],
			logrado: ({ modelo }) => modelo.cima === 1 && modelo.casillas.filter(d => d?.resto).length === 2
		}
	],
	casosLimite: [
		[...desapilar(), consultar, vaciar, ...apilar(1), consultar, ...desapilar(2), consultar],
		[...apilar(1, 2, 3, 4, 5, 6), consultar, ...desapilar(6), ...apilar(7)],
		[...apilar(5, 5, 5), ...desapilar(3), ...apilar(-999, 999, -999), vaciar, vaciar]
	]
};

const dinamica = {
	titulo: 'Dinámica',
	resumen: 'Sobre una lista enlazada: la cima es la cabeza y cada nodo señala al de debajo.',
	modelo: PilaDinamica,
	dibujar: dibujarDinamica,
	contadores: { liberados: 'Nodos liberados' },
	operaciones,
	reglas: [nadieSePierde, ultimoArriba],
	costes: [...costesComunes, { operacion: 'Vaciar', medio: 'n', peor: 'n', porque: 'Hay que liberar los nodos uno a uno, salvo en los lenguajes que recuperan la memoria solos.' }, buscar],
	memoria: 'la justa para los valores que hay en cada momento, más un enlace por cada uno.',
	escenarios: [
		{
			titulo: 'Entra uno y vuelve a salir', texto: 'Apilar cambia un enlace y la cima; desapilar, solo la cima.',
			preparar: apilar(10, 20), mostrar: [...apilar(30), ...desapilar()], muestra: ['dinamica.apilar.enlaza', 'dinamica.apilar.sube', 'desapilar.sale', 'dinamica.desapilar.baja']
		},
		{
			titulo: 'El primero de todos', texto: 'Con la pila vacía no hay a quién enlazarlo.',
			mostrar: [...apilar(18), consultar], muestra: ['dinamica.apilar.primero', 'consultar']
		},
		{
			titulo: 'Sacar hasta que no quede nadie', texto: 'La cima acaba en nulo, y de ahí ya no se puede sacar más.',
			preparar: apilar(1, 2), mostrar: desapilar(3), muestra: ['dinamica.desapilar.queda', 'dinamica.desapilar.vacia']
		},
		{
			titulo: 'Aquí no hay última casilla', texto: 'Con cinco valores, una pila sobre un arreglo de cinco casillas ya estaría llena.',
			preparar: apilar(15, 8, 23, 42, 16), mostrar: apilar(4), muestra: ['dinamica.apilar.nuevo', 'dinamica.apilar.sube']
		},
		{
			titulo: 'Vaciar, nodo a nodo', texto: 'Mover la cima no basta: cada nodo ocupa su propia memoria.',
			preparar: apilar(11, 22, 33, 44), mostrar: [vaciar], muestra: ['dinamica.vaciar.primero', 'dinamica.vaciar.fin']
		}
	],
	retos: [
		{
			titulo: 'Saca el de la base', texto: 'Quita el 10, que está abajo del todo, y deja los demás como estaban.', preparar: apilar(10, 20, 30), limite: 5,
			pista: 'Para llegar a él hay que sacar a los de encima. Después tendrán que volver.', solucion: [...desapilar(3), ...apilar(20, 30)],
			logrado: ({ modelo }) => modelo.valores.join() === '20,30'
		},
		{
			titulo: 'Dale la vuelta', texto: 'Haz que el 30 quede en la base y el 10 en la cima.', preparar: apilar(10, 20, 30), limite: 6,
			pista: 'Fíjate en el orden en que van saliendo.', solucion: [...desapilar(3), ...apilar(30, 20, 10)],
			logrado: ({ modelo }) => modelo.valores.join() === '30,20,10'
		}
	],
	casosLimite: [
		[...desapilar(), consultar, vaciar, ...apilar(1), consultar, vaciar, consultar],
		[...apilar(1, 2, 3, 4, 5, 6, 7, 8, 9), consultar, ...desapilar(9), ...apilar(7)],
		[...apilar(5, 5), ...desapilar(2), ...apilar(-999, 999, -999), vaciar, vaciar]
	]
};

// ---- Para los retos -----------------------------------------------------------

const salidasDe = m => m.salidas.map(d => d.v).join();
const entraronEnOrden = m => m.salidas.every(a => m.salidas.every(b => (a.v < b.v) === (a.turno < b.turno)));

export default definir({
	id: 'pila',
	textos,
	guia,
	estados: ['activo', 'nuevo', 'borrar', 'encontrado'],
	leyenda: { nuevo: 'Acaba de llegar', borrar: 'Sale, o se queda fuera', encontrado: 'El de la cima, que miramos' },
	variantes: { estatica, dinamica }
});
