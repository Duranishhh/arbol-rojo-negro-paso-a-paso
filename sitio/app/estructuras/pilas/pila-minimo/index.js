import { definir, numero } from '../../../nucleo/definir.js';
import { PilaDePares, PilaConAuxiliar, PilaConFallo } from './modelo.js';
import { dibujarPares, dibujarAuxiliar } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const apilar = (...valores) => valores.map(valor => ['apilar', { valor }]);
const desapilar = (veces = 1) => Array.from({ length: veces }, () => ['desapilar', {}]);
const mirar = ['mirar', {}];
const minimo = ['minimo', {}];
const aMano = ['aMano', {}];

/** De vez en cuando repite el menor que hay dentro: es el caso más interesante. */
const valor = numero('valor', 'Valor', {
	proponer: (m, azar) => (m.pila.length > 0 && azar.real() < 0.3 ? m.menorReal.v : azar.entre(1, 40))
});

const operaciones = {
	apilar: { titulo: 'Apilar', principal: true, campos: [valor], ayuda: 'Pone un valor encima de todos' },
	desapilar: { titulo: 'Desapilar', frecuencia: 7, ayuda: 'Saca el valor de la cima' },
	minimo: { titulo: 'Ver el mínimo', frecuencia: 3, ayuda: 'Dice cuál es el menor, sin sacarlo' },
	mirar: { titulo: 'Mirar la cima', frecuencia: 1, ayuda: 'Dice qué valor hay arriba, sin sacarlo' },
	aMano: { titulo: 'Buscar sin apuntes', frecuencia: 1, ayuda: 'Lo que costaría encontrar el menor si no hubiera ningún apunte' }
};

const contadores = { leidos: 'Valores leídos para saber el mínimo' };

// ---- Reglas -------------------------------------------------------------------

const cadaApunteAcierta = {
	texto: 'El apunte de cada valor es el menor desde la base hasta él.',
	revisar: m => {
		const mal = m.pila.filter((d, i) => d.apunte.v !== Math.min(...m.valores.slice(0, i + 1)));
		return mal.length === 0 || mal.map(d => d.apunte);
	}
};

const elUltimoEsElMenor = {
	texto: 'El último apunte de la auxiliar es el menor de la pila.',
	revisar: m => m.apuntes.at(-1)?.v === m.menorReal?.v || [m.menorReal].filter(Boolean)
};

const nuncaSuben = {
	texto: 'Cada apunte es igual o menor que el que tiene debajo.',
	revisar: m => {
		const mal = m.apuntes.filter((d, i, todos) => i > 0 && d.v > todos[i - 1].v);
		return mal.length === 0 || mal;
	}
};

/** En la variante con fallo, esta es la regla que se acaba rompiendo. */
const elUltimoDeberiaSerElMenor = { ...elUltimoEsElMenor, orientativa: true };

// ---- Variantes ----------------------------------------------------------------

const casosLimite = [
	[...desapilar(), mirar, minimo, aMano, ...apilar(1), mirar, minimo, aMano, ...desapilar(2)],
	[...apilar(9, 8, 7, 6, 5, 4, 3), minimo, ...desapilar(6), ...apilar(7)],
	[...apilar(5, 5, 5), minimo, ...desapilar(3), ...apilar(-999, 999, -999), ...desapilar(3)]
];

const pares = {
	titulo: 'Pares',
	resumen: 'Cada valor lleva al lado un apunte: el menor desde la base hasta él.',
	modelo: PilaDePares,
	dibujar: dibujarPares,
	operaciones,
	contadores,
	reglas: [cadaApunteAcierta, nuncaSuben],
	leyenda: { activo: 'El apunte que se acaba de escribir', borrar: 'Sale de la pila', visitado: 'Hay que mirarlo' },
	estados: ['activo', 'comparando', 'encontrado', 'nuevo', 'borrar', 'visitado'],
	memoria: 'un apunte por cada valor: el doble que una pila normal.',
	escenarios: [
		{
			titulo: 'Llega un nuevo mínimo y se va', texto: 'Entran un valor grande y uno pequeño. Al salir el pequeño, el mínimo de antes sigue apuntado.',
			preparar: apilar(5, 3), mostrar: [...apilar(7, 1), ...desapilar(), minimo], muestra: ['pares.apunta.mayor', 'pares.apunta.menor', 'pares.queda.vuelve', 'pares.minimo']
		},
		{
			titulo: 'Sacarlos todos', texto: 'El menor cambia dos veces y nunca hay que buscarlo.',
			preparar: apilar(5, 3, 7, 3, 1), mostrar: desapilar(5), muestra: ['pares.queda.vuelve', 'pares.queda.sigue', 'queda.vacia']
		},
		{
			titulo: 'Con apuntes y sin ellos', texto: 'La misma pregunta contestada de las dos maneras.',
			preparar: apilar(18, 6, 25, 11, 30), mostrar: [aMano, minimo], muestra: ['aMano.mira', 'aMano.fin', 'pares.minimo']
		},
		{
			titulo: 'Apuntes que se repiten', texto: 'Si llegan de menor a mayor, todos los apuntes dicen lo mismo. La otra variante se los ahorra.',
			preparar: apilar(2, 4, 6), mostrar: apilar(8, 10), muestra: ['pares.apunta.mayor']
		},
		{
			titulo: 'El primero de todos', texto: 'Con la pila vacía no hay con quién comparar.',
			mostrar: [...apilar(12), mirar, ...desapilar(), minimo], muestra: ['pares.apunta.primero', 'queda.vacia', 'vacia.minimo']
		}
	],
	retos: [
		{
			titulo: 'Que vuelva el 3', texto: 'Consigue que el menor vuelva a ser 3 sin apilar nada.', preparar: apilar(8, 3, 6, 2, 4), limite: 3,
			pista: 'Mira los apuntes: cada uno dice cuál será el menor cuando su valor esté en la cima.', solucion: desapilar(2),
			logrado: ({ modelo, operaciones: hechas }) => modelo.apuntes.at(-1)?.v === 3 && !hechas.includes('apilar')
		},
		{
			titulo: 'Cuatro mínimos distintos', texto: 'Con la pila vacía, apila cuatro valores que dejen cuatro apuntes diferentes.', limite: 4,
			pista: 'Cada uno que llegue tiene que ser el menor hasta ese momento.', solucion: apilar(20, 15, 10, 5),
			logrado: ({ modelo }) => new Set(modelo.apuntes.map(a => a.v)).size === 4
		}
	],
	casosLimite
};

const auxiliar = {
	titulo: 'Pila auxiliar',
	resumen: 'Los apuntes van en otra pila, y solo se añade uno cuando llega alguien menor o igual.',
	modelo: PilaConAuxiliar,
	dibujar: dibujarAuxiliar,
	operaciones,
	contadores,
	reglas: [elUltimoEsElMenor, nuncaSuben],
	leyenda: { borrar: 'Sale de la pila', visitado: 'Hay que mirarlo' },
	estados: ['comparando', 'encontrado', 'nuevo', 'borrar', 'visitado'],
	memoria: 'entre un solo apunte en total y uno por cada valor, según el orden en que lleguen.',
	escenarios: [
		{
			titulo: 'Solo se apunta lo que hace falta', texto: 'El 7 entra sin apunte y sale sin tocar la auxiliar. El 1 deja el suyo y se lo lleva.',
			preparar: apilar(5, 3), mostrar: [...apilar(7, 1), ...desapilar(2)], muestra: ['aux.noApunta', 'aux.apunta.menor', 'aux.sale.suyo', 'aux.queda', 'aux.sale.deOtro']
		},
		{
			titulo: 'Dos veces el mismo mínimo', texto: 'Llega otro 3. ¿Hace falta apuntarlo si ya hay un 3 apuntado?',
			preparar: apilar(5, 3), mostrar: [...apilar(3), ...desapilar(), minimo], muestra: ['aux.apunta.igual', 'aux.sale.suyo', 'aux.queda.igual', 'aux.minimo']
		},
		{
			titulo: 'De menor a mayor: un solo apunte', texto: 'El mejor caso. El primero en llegar es el menor, y nadie lo mejora.',
			preparar: apilar(2, 4, 6), mostrar: [...apilar(8, 10), minimo], muestra: ['aux.noApunta', 'aux.minimo']
		},
		{
			titulo: 'De mayor a menor: todos apuntados', texto: 'El peor caso. Cada uno que llega es el nuevo mínimo, y las dos pilas acaban iguales.',
			preparar: apilar(20, 16, 11), mostrar: apilar(8, 4), muestra: ['aux.apunta.menor']
		},
		{
			titulo: 'Hasta que no quede nada', texto: 'El apunte de la base es el último en irse.',
			preparar: apilar(4, 9), mostrar: [...desapilar(2), minimo], muestra: ['aux.sale.deOtro', 'queda.vacia', 'vacia.minimo']
		}
	],
	retos: [
		{
			titulo: 'Cinco valores y dos apuntes', texto: 'Con la pila vacía, apila cinco valores de forma que en la auxiliar solo haya dos.', limite: 5,
			pista: 'El primero siempre se apunta. De los demás, solo uno puede ser igual o menor que los que ya están.', solucion: apilar(6, 2, 9, 5, 7),
			logrado: ({ modelo }) => modelo.pila.length === 5 && modelo.apuntes.length === 2
		},
		{
			titulo: 'Entrar y salir sin dejar rastro', texto: 'Mete tres valores y sácalos sin que cambie nada en la auxiliar.', preparar: apilar(15, 10), limite: 6,
			pista: 'Solo se apuntan los que son iguales o menores que el mínimo.', solucion: [...apilar(12, 30, 11), ...desapilar(3)],
			logrado: ({ modelo, claves }) => modelo.valores.join() === '15,10' && claves.filter(c => c === 'aux.noApunta').length === 3 && claves.filter(c => c === 'aux.sale.deOtro').length === 3
		}
	],
	casosLimite
};

const fallo = {
	titulo: 'Auxiliar con fallo',
	resumen: 'La misma idea con el error más común: solo se apunta si es menor, y los iguales se quedan sin apunte.',
	modelo: PilaConFallo,
	dibujar: dibujarAuxiliar,
	operaciones,
	contadores,
	reglas: [elUltimoDeberiaSerElMenor, nuncaSuben],
	leyenda: { borrar: 'Sale de la pila', visitado: 'Hay que mirarlo', error: 'El menor de verdad, sin apunte' },
	estados: ['comparando', 'encontrado', 'nuevo', 'borrar', 'visitado', 'error'],
	memoria: 'la de la versión correcta, menos los apuntes de los repetidos: justo los que luego se echan en falta.',
	escenarios: [
		{
			titulo: 'El apunte que falta', texto: 'Hay dos 3 y un solo apunte. Sale uno de los dos y la auxiliar empieza a equivocarse.',
			preparar: apilar(5, 3), mostrar: [...apilar(3), ...desapilar(), minimo], muestra: ['estricta.noApunta.igual', 'estricta.sale.ajeno', 'estricta.falla', 'estricta.minimo.mal']
		},
		{
			titulo: 'Sin repetidos no se nota', texto: 'Por eso cuesta tanto encontrar este fallo: casi siempre contesta bien.',
			preparar: apilar(5, 3), mostrar: [...apilar(7, 1), ...desapilar(), minimo], muestra: ['aux.noApunta', 'aux.apunta.menor', 'aux.queda', 'estricta.minimo.bien']
		},
		{
			titulo: 'De mal en peor', texto: 'La auxiliar se queda vacía, y el siguiente que llega se apunta como si fuera el menor.',
			preparar: apilar(3, 3), mostrar: [...desapilar(), ...apilar(8), minimo], muestra: ['estricta.falla.sinApuntes', 'estricta.apunta.primero', 'estricta.minimo.mal']
		}
	],
	retos: [
		{
			titulo: 'Hazla mentir', texto: 'Consigue que la auxiliar conteste un número que no es el menor.', preparar: apilar(6), limite: 4,
			pista: 'Hacen falta dos iguales, y que salga uno de ellos.', solucion: [...apilar(2, 2), ...desapilar(), minimo],
			logrado: ({ claves }) => claves.includes('estricta.minimo.mal')
		}
	],
	casosLimite
};

export default definir({
	id: 'pila-minimo',
	textos,
	guia,
	estados: ['activo', 'comparando', 'encontrado', 'nuevo', 'borrar', 'visitado', 'error'],
	variantes: { pares, auxiliar, fallo }
});
