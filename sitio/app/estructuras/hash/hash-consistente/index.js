import { definir, lista, opcion, presente, numero } from '../../../nucleo/definir.js';
import { AnilloSimple, AnilloVirtual, NOMBRES } from './modelo.js';
import { dibujar, dibujarSoloAnillo } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const CLAVE = { min: 0, max: 99 };
const DOCE = [6, 7, 10, 20, 32, 36, 69, 70, 75, 85, 89, 92];

const anadir = (...claves) => claves.map(clave => ['anadirClave', { clave }]);
const buscar = (...claves) => claves.map(clave => ['buscar', { clave }]);
const cargar = (...claves) => ['cargar', { claves }];
const llega = servidor => ['anadirServidor', { servidor }];
const llegaDoble = servidor => ['anadirServidor', { servidor, peso: 'doble' }];
const seVa = servidor => ['quitarServidor', { servidor }];

// ---- Operaciones ------------------------------------------------------------------

const guardada = presente(m => m.claves.map(c => c.v), { nombre: 'clave', titulo: 'Clave', ...CLAVE });
const dentro = m => m.servidores.map(s => s.v);
const fuera = m => NOMBRES.filter(n => !dentro(m).includes(n));

/** Un servidor. Al azar casi siempre sale uno que se pueda usar. */
const servidor = candidatos => opcion('servidor', 'Servidor', NOMBRES, {
	proponer: (m, azar) => {
		const buenos = candidatos(m);
		return azar.elegir(buenos.length > 0 && azar.real() < 0.85 ? buenos : NOMBRES);
	}
});

const operaciones = {
	anadirClave: { titulo: 'Añadir clave', principal: true, campos: [numero('clave', 'Clave', CLAVE)] },
	buscar: { titulo: 'Buscar clave', campos: [guardada] },
	quitarClave: { titulo: 'Quitar clave', campos: [guardada], frecuencia: 5 },
	anadirServidor: { titulo: 'Añadir servidor', campos: [servidor(fuera)], frecuencia: 5 },
	quitarServidor: { titulo: 'Quitar servidor', campos: [servidor(dentro)], frecuencia: 5 },
	cargar: { titulo: 'Añadir varias', campos: [lista('claves', 'Claves', CLAVE)], ayuda: 'Reparte varias claves de una vez', frecuencia: 1 },
	vaciar: { titulo: 'Quitar todas las claves' }
};

const peso = opcion('peso', 'Potencia', [['normal', 'Normal'], ['doble', 'Doble']]);
const operacionesVirtuales = {
	...operaciones,
	anadirServidor: { ...operaciones.anadirServidor, campos: [...operaciones.anadirServidor.campos, peso], ayuda: 'Con el doble de potencia, pone el doble de marcas' }
};

// ---- Reglas -----------------------------------------------------------------------

const reglas = [
	{
		texto: 'Cada clave está en el servidor de la primera marca que encuentra en sentido horario.',
		revisar: m => {
			const duenos = m.duenos();
			const mal = m.claves.filter(c => c.servidor !== duenos[c.posicion]);
			return mal.length === 0 || mal;
		}
	},
	{
		texto: 'No hay dos marcas en la misma posición.',
		revisar: m => new Set(m.marcas.map(marca => marca.posicion)).size === m.marcas.length
	}
];

const vistas = {
	completa: { titulo: 'Anillo y servidores', dibujar },
	anillo: { titulo: 'Solo el anillo', dibujar: dibujarSoloAnillo }
};
const comun = { dibujar, vistas, vistaMovil: 'anillo', reglas, contadores: { mudanzas: 'Claves mudadas' } };
const servidores = { titulo: 'Servidores al empezar', min: 0, max: 4, inicial: 3 };

const buscarMarca = porque => ({ operacion: 'Buscar o añadir una clave', medio: 'log n', peor: 'log n', porque });

// ---- Variantes --------------------------------------------------------------------

const simple = {
	titulo: 'Una marca',
	resumen: 'Cada servidor ocupa un solo punto del anillo.',
	modelo: AnilloSimple,
	operaciones,
	parametros: { servidores },
	costes: [
		buscarMarca('Aquí n es el número de servidores. Sus marcas están ordenadas y la siguiente se encuentra partiendo la lista por la mitad.'),
		{ operacion: 'Claves que se mudan al entrar o salir un servidor', medio: 'k', peor: 'n', porque: 'En este renglón, n son todas las claves y k, las del tramo que cambia de dueño. De media es el total entre el número de servidores.' }
	],
	memoria: 'una marca por servidor, guardada en cada ordenador que tenga que localizar claves.',
	escenarios: [
		{
			titulo: 'Llega un servidor nuevo', texto: 'Solo se mudan las claves que caen en su tramo. Las demás ni se enteran.',
			preparar: [cargar(...DOCE)], mostrar: [llega('D')], muestra: ['servidor.llega', 'servidor.tramo', 'mudanza.entra', 'mudanza.cuentas']
		},
		{
			titulo: 'Una clave busca su servidor', texto: 'La primera avanza hasta la marca siguiente. La segunda tiene que dar la vuelta.',
			preparar: [cargar(4, 13, 41, 58)], mostrar: anadir(9, 27), muestra: ['clave.calcula', 'avanza.sigue', 'avanza.vuelta', 'clave.guarda']
		},
		{
			titulo: 'Se va un servidor', texto: 'Todo lo que guardaba cae sobre el siguiente, que pasa a tener mucho más trabajo.',
			preparar: [llega('D'), cargar(...DOCE)], mostrar: [seVa('C')], muestra: ['quitar.tramo', 'mudanza.sale', 'quitar.apagado', 'mudanza.cuentas']
		},
		{
			titulo: 'Buscar preguntando a uno solo', texto: 'Una clave que está y otra que no.',
			preparar: [cargar(...DOCE)], mostrar: buscar(36, 77), muestra: ['buscar.si', 'buscar.no']
		},
		{
			titulo: 'Un reparto desigual', texto: 'Tres servidores iguales, pero sus tramos no lo son, y las claves lo notan.',
			mostrar: [cargar(...DOCE)], muestra: ['cargar.caen', 'cargar.reparte']
		},
		{
			titulo: 'El primero y el último', texto: 'Un anillo que empieza vacío, y un servidor que no se puede quitar.', parametros: { servidores: 0 },
			mostrar: [...anadir(18), llega('B'), ...anadir(18), seVa('B')], muestra: ['sinServidores', 'servidor.primero', 'quitar.unico']
		}
	],
	retos: [
		{
			titulo: 'Un servidor que no molesta', texto: 'Añade un servidor sin que se mude ninguna clave. Tiene que haber al menos cuatro guardadas.', preparar: [cargar(3, 4, 41, 58)], limite: 2,
			pista: 'Mira qué tramos no tienen claves. Puedes probar con D o con E y deshacer.', solucion: [llega('D')],
			logrado: ({ modelo, claves }) => claves.includes('mudanza.ninguna') && modelo.claves.length >= 4
		},
		{
			titulo: 'Todo para uno', texto: 'Consigue que un solo servidor guarde ocho claves o más, sin añadir ninguna.', preparar: [cargar(...DOCE)], limite: 2,
			pista: 'Cuando un servidor se va, el siguiente se queda con todo lo suyo.', solucion: [seVa('A')],
			logrado: ({ modelo }) => modelo.claves.length === DOCE.length && modelo.claves.every(c => DOCE.includes(c.v)) && modelo.servidores.some(s => modelo.clavesDe(s.v).length >= 8)
		}
	],
	casosLimite: [
		{ parametros: { servidores: 0 }, acciones: [...buscar(5), ['quitarClave', { clave: 5 }], cargar(1, 2), seVa('A'), llega('A'), seVa('A'), llega('C'), ...anadir(0, 99), llega('E'), seVa('C'), seVa('E')] },
		{ parametros: { servidores: 1 }, acciones: [cargar(1, 1, 2), cargar(2, 1), ...buscar(1, 5), llega('B'), seVa('A')] },
		[['vaciar', {}], ...anadir(1, 1), ['quitarClave', { clave: 1 }], ['quitarClave', { clave: 1 }], llega('A'), llega('D'), llega('E')],
		// Las posiciones de estas claves coinciden con las marcas de A, B y C.
		[...anadir(41, 83, 26), ...buscar(41, 83, 26)],
		[cargar(...DOCE), cargar(1, 2, 3, 5, 6), ...anadir(90), cargar(4, 9), cargar(6), ['vaciar', {}]]
	]
};

const virtuales = {
	titulo: 'Nodos virtuales',
	resumen: 'Cada servidor pone varias marcas, y el reparto se iguala.',
	modelo: AnilloVirtual,
	operaciones: operacionesVirtuales,
	parametros: { servidores, marcas: { titulo: 'Marcas por servidor', min: 2, max: 4, inicial: 4 } },
	costes: [
		buscarMarca('Aquí n es el número de marcas, no el de servidores: con más marcas hay algo más donde buscar.'),
		{ operacion: 'Claves que se mudan al entrar o salir un servidor', medio: 'k', peor: 'n', porque: 'En este renglón, n son todas las claves y k, las de los tramos que cambian de dueño. De media se mudan tantas como con una marca, pero entre más servidores.' }
	],
	memoria: 'todas las marcas de todos los servidores. En la práctica se usan decenas o cientos por cada uno.',
	escenarios: [
		{
			titulo: 'Llega un servidor y ayuda a varios', texto: 'Sus cuatro marcas quitan terreno en sitios distintos del anillo.',
			preparar: [cargar(...DOCE)], mostrar: [llega('D')], muestra: ['virtual.llega', 'virtual.tramos', 'mudanza.entra', 'mudanza.cuentas']
		},
		{
			titulo: 'Las mismas claves, mejor repartidas', texto: 'Compara los porcentajes con los de una sola marca: ya no hay un servidor con casi la mitad del anillo.',
			mostrar: [cargar(...DOCE)], muestra: ['cargar.reparte']
		},
		{
			titulo: 'Se va un servidor', texto: 'Su trabajo no cae sobre uno solo: se reparte.',
			preparar: [cargar(...DOCE)], mostrar: [seVa('A')], muestra: ['virtual.sale', 'mudanza.sale', 'quitar.apagado']
		},
		{
			titulo: 'Un servidor el doble de potente', texto: 'Pone el doble de marcas para llevarse una parte mayor.',
			preparar: [cargar(...DOCE)], mostrar: [llegaDoble('E')], muestra: ['virtual.llega', 'virtual.tramos', 'mudanza.entra']
		},
		{
			titulo: 'Buscar entre muchas marcas', texto: 'Hay más marcas, pero la regla no cambia: la primera que aparece.',
			preparar: [cargar(...DOCE)], mostrar: buscar(70, 8), muestra: ['clave.calcula', 'buscar.si', 'buscar.no']
		}
	],
	retos: [
		{
			titulo: 'Que nadie cargue con todo', texto: 'Quita un servidor de forma que sus claves acaben en dos servidores distintos.', preparar: [cargar(...DOCE)], limite: 1,
			pista: 'Imagina el anillo sin las marcas de un servidor. ¿De qué color sería la siguiente marca para cada una de sus claves?', solucion: [seVa('A')],
			logrado: ({ claves }) => claves.filter(c => c === 'mudanza.sale').length >= 2
		}
	],
	casosLimite: [
		{ parametros: { servidores: 0 }, acciones: [llega('A'), ...anadir(0, 99), seVa('A'), llega('B'), seVa('A'), ['vaciar', {}], seVa('B')] },
		{ parametros: { servidores: 4 }, acciones: [llegaDoble('E'), llega('E'), cargar(...DOCE), seVa('A'), seVa('B'), seVa('C'), seVa('D')] },
		{ parametros: { servidores: 1, marcas: 2 }, acciones: [cargar(3, 8), ...buscar(3), llega('B'), ...anadir(5), llegaDoble('C')] }
	]
};

export default definir({
	id: 'hash-consistente',
	textos,
	guia,
	estados: ['activo', 'nuevo', 'encontrado', 'borrar', 'descartado'],
	leyenda: { activo: 'Lo que cambia o se mira ahora', nuevo: 'Acaba de llegar', borrar: 'Se va', descartado: 'No está guardada' },
	comun,
	variantes: { simple, virtuales }
});
