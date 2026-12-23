import { definir, numero } from '../../../nucleo/definir.js';
import { BicolaArreglo, BicolaLista, EntradaRestringida, SalidaRestringida } from './modelo.js';
import { dibujarArreglo, dibujarSoloAnillo, dibujarSoloFila, dibujarLista, dibujarPasillo } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const alFrente = (...valores) => valores.map(valor => ['insertarFrente', { valor }]);
const alFinal = (...valores) => valores.map(valor => ['insertarFinal', { valor }]);
const quitarFrente = (veces = 1) => Array.from({ length: veces }, () => ['quitarFrente', {}]);
const quitarFinal = (veces = 1) => Array.from({ length: veces }, () => ['quitarFinal', {}]);

const operaciones = {
	insertarFrente: { titulo: 'Meter al frente', principal: true, frecuencia: 5, campos: [numero()] },
	insertarFinal: { titulo: 'Meter al final', frecuencia: 5, campos: [numero()] },
	quitarFrente: { titulo: 'Quitar del frente' },
	quitarFinal: { titulo: 'Quitar del final' },
	mirar: { titulo: 'Mirar', frecuencia: 2, ayuda: 'Dice quién está en cada extremo, sin sacarlo' },
	vaciar: { titulo: 'Vaciar' }
};

const leer = m => m.valores.join();

// ---- Reglas -------------------------------------------------------------------

const seguidas = {
	texto: 'Los datos ocupan casillas seguidas, del frente al final, dando la vuelta si hace falta.',
	revisar: m => {
		const n = m.casillas.length;
		const ocupadas = m.casillas.filter(Boolean).length;
		const mal = m.casillas.flatMap((d, i) => (Boolean(d) !== ((i - m.frente + n) % n < ocupadas) ? [`a[${i}]`] : []));
		if (mal.length === 0 && m.final !== (m.frente + ocupadas - 1 + n) % n) {
			return [`a[${m.final}]`];
		}
		return mal.length === 0 || mal;
	}
};

const contadorExacto = {
	texto: 'El contador dice cuántas casillas están ocupadas.',
	revisar: m => m.contador === m.casillas.filter(Boolean).length || ['contador']
};

const enlacesEnPareja = {
	texto: 'Si uno es el siguiente de otro, ese otro es su anterior.',
	revisar: m => {
		const mal = m.enOrden.filter(n => n.sig && n.sig.ant !== n);
		return mal.length === 0 || mal;
	}
};

const extremosSinNadie = {
	texto: 'El primero no tiene anterior y el último no tiene siguiente.',
	revisar: m => {
		const mal = [m.frente?.ant && m.frente, m.final?.sig && m.final].filter(Boolean);
		return mal.length === 0 || mal;
	}
};

/** Cada uno que entra por el frente se pone por delante de todos; por el final, por detrás. */
const sitioQueLeToca = d => (d.extremo === 'frente' ? -d.turno : d.turno);

const ordenDeEntrada = texto => ({
	texto,
	revisar: m => {
		const mal = m.enOrden.filter((d, i, todos) => i > 0 && sitioQueLeToca(d) < sitioQueLeToca(todos[i - 1]));
		return mal.length === 0 || mal;
	}
});

// ---- Costes -------------------------------------------------------------------

const costesDeExtremos = [
	{ operacion: 'Meter por un extremo', medio: '1', peor: '1' },
	{ operacion: 'Quitar por un extremo', medio: '1', peor: '1' },
	{ operacion: 'Mirar un extremo', medio: '1', peor: '1' },
	{ operacion: 'Buscar un valor', mejor: '1', medio: 'n', peor: 'n', porque: 'Una bicola no está hecha para esto: habría que mirarlos de uno en uno.' }
];

// ---- Variantes ----------------------------------------------------------------

const arreglo = {
	titulo: 'Arreglo',
	resumen: 'Sobre un arreglo circular: frente y final avanzan y también retroceden.',
	modelo: BicolaArreglo,
	dibujar: dibujarArreglo,
	vistaMovil: 'anillo',
	vistas: {
		ambos: { titulo: 'Anillo y arreglo', dibujar: dibujarArreglo },
		anillo: { titulo: 'Solo el anillo', dibujar: dibujarSoloAnillo },
		fila: { titulo: 'Solo el arreglo', dibujar: dibujarSoloFila }
	},
	parametros: { capacidad: { titulo: 'Casillas', min: 4, max: 8, inicial: 6 } },
	estados: ['activo', 'nuevo', 'borrar', 'encontrado'],
	operaciones,
	reglas: [contadorExacto, seguidas],
	costes: costesDeExtremos,
	memoria: 'el arreglo entero desde el principio, y un número más para el contador.',
	escenarios: [
		{
			titulo: 'Entrar por el frente', texto: 'El frente retrocede una casilla para cada uno. Cuando delante no quedan más, da la vuelta.',
			preparar: [...alFinal(9, 20, 30, 40), ...quitarFrente()], mostrar: alFrente(10, 8), muestra: ['arreglo.entrar.frente.vuelta', 'arreglo.entrar.frente', 'arreglo.guarda.frente']
		},
		{
			titulo: 'Quitar por el final', texto: 'Una cola no lo permite. Aquí el final retrocede una casilla.',
			preparar: alFinal(12, 7, 31, 25), mostrar: quitarFinal(), muestra: ['sale.final', 'arreglo.salir.final']
		},
		{
			titulo: 'El final da la vuelta hacia atrás', texto: 'El último está en la posición 0 y su vecino, en la otra punta del arreglo.',
			preparar: [...alFinal(11, 12, 13, 14, 15, 16), ...quitarFrente(3), ...alFinal(17)], mostrar: quitarFinal(), muestra: ['arreglo.salir.final.vuelta']
		},
		{
			titulo: 'Llenarla por los dos lados', texto: 'Las casillas son de los dos extremos: cuando se acaban, no entra nadie por ninguno.', parametros: { capacidad: 5 },
			preparar: [...alFinal(30, 40), ...alFrente(20)], mostrar: [...alFrente(10), ...alFinal(50), ...alFrente(8)], muestra: ['arreglo.cuenta.llena', 'arreglo.llena']
		},
		{
			titulo: 'De pila y de cola', texto: 'Cuatro llegaron en orden. Por el final sale el más reciente; por el frente, el más antiguo.',
			preparar: alFinal(11, 22, 33, 44), mostrar: [...quitarFinal(), ...quitarFrente()], muestra: ['sale.final', 'sale.frente', 'arreglo.salir.frente']
		}
	],
	retos: [
		{
			titulo: 'Ponlos en orden al llegar', texto: 'Llegan 3, 2, 4 y 1, en ese orden. Elige por dónde entra cada uno para que del frente al final se lea 1, 2, 3, 4.', limite: 4,
			pista: 'Los menores que todos los de dentro, por el frente. Los mayores, por el final.', solucion: [...alFinal(3), ...alFrente(2), ...alFinal(4), ...alFrente(1)],
			logrado: ({ modelo, pasos }) => leer(modelo) === '1,2,3,4' && pasos.filter(p => p.clave === 'arreglo.llega').map(p => p.datos.valor.texto).join() === '3,2,4,1'
		},
		{
			titulo: 'Llénala sin mover el final', texto: 'Ocupa todas las casillas dejando el puntero final donde está.', parametros: { capacidad: 4 }, preparar: alFinal(50), limite: 3,
			pista: 'El final solo se mueve cuando alguien entra o sale por su lado.', solucion: alFrente(40, 30, 20),
			logrado: ({ modelo, operaciones: hechas }) => modelo.contador === modelo.casillas.length && hechas.every(o => o === 'insertarFrente')
		}
	],
	casosLimite: [
		[...quitarFrente(), ...quitarFinal(), ['mirar', {}], ...alFrente(1), ['mirar', {}], ...quitarFinal(), ...alFinal(2), ...quitarFrente()],
		[...alFrente(1, 2, 3, 4, 5, 6, 7), ...quitarFrente(6), ['vaciar', {}], ...quitarFinal()],
		[...alFinal(5, 5, 5, 5, 5, 5), ...quitarFrente(2), ...alFinal(6), ...quitarFinal(5)]
	]
};

const lista = {
	titulo: 'Lista',
	resumen: 'Sobre una lista doble: cada nodo sabe quién va delante y quién va detrás.',
	modelo: BicolaLista,
	dibujar: dibujarLista,
	estados: ['activo', 'nuevo', 'borrar', 'encontrado'],
	operaciones,
	reglas: [enlacesEnPareja, extremosSinNadie],
	costes: costesDeExtremos,
	memoria: 'dos enlaces por cada dato, y solo la de los datos que hay.',
	escenarios: [
		{
			titulo: 'Quitar por el final sin recorrer', texto: 'El enlace al anterior lleva directo al que será el nuevo último.',
			preparar: alFinal(14, 9, 27, 6), mostrar: quitarFinal(), muestra: ['lista.salir.final.puntero', 'lista.salir.final.suelta']
		},
		{
			titulo: 'Entrar por el frente', texto: 'Dos enlaces y un puntero: cuesta lo mismo con tres nodos que con un millón.',
			preparar: alFinal(20, 30), mostrar: alFrente(10), muestra: ['lista.entrar.frente.suyo', 'lista.entrar.frente.vecino', 'lista.entrar.frente.puntero']
		},
		{
			titulo: 'Uno por cada lado', texto: 'Las dos salidas hacen lo mismo, cada una con el enlace contrario.',
			preparar: alFinal(5, 11, 8, 17), mostrar: [...quitarFrente(), ...quitarFinal()], muestra: ['lista.salir.frente.puntero', 'lista.salir.final.puntero']
		},
		{
			titulo: 'Un solo nodo', texto: 'Es el primero y el último: hay que cambiar los dos punteros al entrar y otra vez al salir.',
			mostrar: [...alFrente(18), ...quitarFinal()], muestra: ['lista.entrar.unico', 'lista.entrar.unico.otro', 'lista.salir.unico', 'lista.salir.unico.otro']
		}
	],
	retos: [
		{
			titulo: 'Dale una vuelta', texto: 'Pasa el último al primer puesto: tiene que quedar 9, 2, 5, 7.', preparar: alFinal(2, 5, 7, 9), limite: 2,
			pista: 'Sácalo por un lado y mételo por el otro.', solucion: [...quitarFinal(), ...alFrente(9)], logrado: ({ modelo }) => leer(modelo) === '9,2,5,7'
		}
	],
	casosLimite: [
		[...quitarFrente(), ...quitarFinal(), ['mirar', {}], ...alFinal(1), ['mirar', {}], ...quitarFrente()],
		[...alFrente(1, 2, 3, 4, 5, 6, 7, 8, 9, 10), ['vaciar', {}], ['vaciar', {}]],
		[...alFinal(5, 5), ...quitarFinal(2), ...alFrente(5)]
	]
};

const comunRestringidas = {
	dibujar: dibujarPasillo,
	costes: costesDeExtremos,
	memoria: 'depende de si por dentro hay un arreglo o una lista. La restricción no cambia nada.'
};

const entradaRestringida = {
	...comunRestringidas,
	titulo: 'Entrada restringida',
	resumen: 'Se entra solo por el final y se sale por los dos lados.',
	modelo: EntradaRestringida,
	estados: ['activo', 'comparando', 'nuevo', 'borrar', 'encontrado', 'error'],
	operaciones: {
		...operaciones,
		insertarFrente: { titulo: 'Meter al frente', frecuencia: 1, campos: [numero()], ayuda: 'Prueba: esa puerta está cerrada' },
		insertarFinal: { titulo: 'Meter al final', principal: true, frecuencia: 9, campos: [numero()] },
		capicua: { titulo: '¿Es capicúa?', frecuencia: 2, ayuda: 'Vacía la bicola comparando sus dos extremos' }
	},
	reglas: [ordenDeEntrada('Del frente al final están en el orden en que llegaron.')],
	escenarios: [
		{
			titulo: 'Una puerta para entrar y dos para salir', texto: 'Según la puerta de salida, se comporta como una pila o como una cola.',
			preparar: alFinal(10, 20, 30, 40), mostrar: [...quitarFinal(), ...quitarFrente()], muestra: ['entrada.sale.final', 'entrada.sale.frente']
		},
		{
			titulo: 'La puerta cerrada', texto: 'Por el frente se puede salir, pero no entrar.',
			preparar: alFinal(8, 15, 3), mostrar: [...alFrente(1), ...alFinal(1)], muestra: ['restringida.cerrada.entrada', 'restringida.entrar.final']
		},
		{
			titulo: 'Quitarle trabajo a otro', texto: 'Cada número es una tarea. El dueño usa el final; quien viene a ayudar se lleva la más antigua por el frente.',
			preparar: alFinal(11, 12, 13), mostrar: [...alFinal(14), ...quitarFinal(), ...quitarFrente(), ...quitarFinal()], muestra: ['entrada.sale.final', 'entrada.sale.frente']
		},
		{
			titulo: '¿Se lee igual al revés?', texto: 'Los dos extremos salen a la vez y se comparan.',
			preparar: alFinal(1, 7, 4, 7, 1), mostrar: [['capicua', {}]], muestra: ['capicua.iguales', 'capicua.centro']
		},
		{
			titulo: 'Casi capicúa', texto: 'La primera pareja coincide y la segunda, no.',
			preparar: alFinal(3, 8, 5, 6, 3), mostrar: [['capicua', {}]], muestra: ['capicua.iguales', 'capicua.no']
		}
	],
	retos: [
		{
			titulo: 'Salida a la carta', texto: 'Llegaron 1, 2, 3 y 4. Haz que salgan en este orden: 4, 1, 3, 2. Con la salida restringida sería imposible.', preparar: alFinal(1, 2, 3, 4), limite: 4,
			pista: 'En cada momento solo puedes sacar a uno de los dos extremos.', solucion: [...quitarFinal(), ...quitarFrente(), ...quitarFinal(), ...quitarFrente()],
			logrado: ({ modelo }) => modelo.salieron.map(d => d.v).join() === '4,1,3,2'
		},
		{
			titulo: 'Que salgan en orden', texto: 'Llegan 2, 1 y 3, en ese orden. Haz que salgan de menor a mayor. Puedes sacar a alguien antes de que lleguen todos.', limite: 6,
			pista: 'Mete el 2 y el 1, y mira quién está en el final.', solucion: [...alFinal(2, 1), ...quitarFinal(), ...quitarFrente(), ...alFinal(3), ...quitarFinal()],
			logrado: ({ modelo }) => modelo.salieron.map(d => [d.v, d.turno].join('/')).join() === '1/2,2/1,3/3'
		}
	],
	casosLimite: [
		[...quitarFrente(), ...quitarFinal(), ['mirar', {}], ['capicua', {}], ...alFrente(4), ...alFinal(1), ['mirar', {}], ...quitarFrente(), ...alFinal(2), ...quitarFinal()],
		[...alFinal(1, 2, 3, 4, 5, 6, 7, 8), ...quitarFinal(3), ...quitarFrente(4), ['vaciar', {}]],
		[...alFinal(6, 9, 9, 6), ['capicua', {}], ...alFinal(5), ['capicua', {}], ...alFinal(7), ['capicua', {}]]
	]
};

const salidaRestringida = {
	...comunRestringidas,
	titulo: 'Salida restringida',
	resumen: 'Se entra por los dos lados y se sale solo por el frente.',
	modelo: SalidaRestringida,
	estados: ['activo', 'nuevo', 'borrar', 'encontrado', 'error'],
	operaciones: {
		...operaciones,
		quitarFrente: { titulo: 'Quitar del frente', frecuencia: 7 },
		quitarFinal: { titulo: 'Quitar del final', frecuencia: 1, ayuda: 'Prueba: esa puerta está cerrada' }
	},
	reglas: [ordenDeEntrada('Delante van los que entraron por el frente, el más reciente primero. Detrás, los que entraron por el final, por orden de llegada.')],
	escenarios: [
		{
			titulo: 'Dos puertas para entrar y una para salir', texto: 'Quien entra por el frente se pone delante de todos y sale el primero.',
			preparar: alFinal(10, 20), mostrar: [...alFinal(30), ...alFrente(99), ...quitarFrente(2)], muestra: ['restringida.entrar.frente', 'salida.sale.pila', 'salida.sale.cola']
		},
		{
			titulo: 'La puerta cerrada', texto: 'Por el final se puede entrar, pero no salir.',
			preparar: alFinal(8, 15, 3), mostrar: [...quitarFinal(), ...quitarFrente()], muestra: ['restringida.cerrada.salida']
		},
		{
			titulo: 'Devolverlo a su sitio', texto: 'Sale el primero, no se le puede atender y vuelve al frente sin perder el puesto.',
			preparar: alFinal(41, 52, 63), mostrar: [...quitarFrente(), ...alFrente(41)], muestra: ['salida.sale.cola', 'restringida.entrar.frente']
		}
	],
	retos: [
		{
			titulo: 'Prepara la salida', texto: 'Llegan 1, 2, 3 y 4, en ese orden. Elige sus puertas para que salgan así: 4, 2, 1, 3. Con la entrada restringida sería imposible.', limite: 8,
			pista: 'Cuando hayan entrado todos, del frente al final se tiene que leer 4, 2, 1, 3.', solucion: [...alFinal(1), ...alFrente(2), ...alFinal(3), ...alFrente(4), ...quitarFrente(4)],
			logrado: ({ modelo }) => modelo.salieron.map(d => [d.v, d.turno].join('/')).join() === '4/4,2/2,1/1,3/3'
		}
	],
	casosLimite: [
		[...quitarFrente(), ...quitarFinal(), ['mirar', {}], ...alFrente(4), ['mirar', {}], ...quitarFrente(), ...alFinal(1), ...quitarFrente()],
		[...alFrente(1, 2, 3, 4), ...alFinal(5, 6, 7, 8), ...quitarFrente(7), ['vaciar', {}]],
		[...alFinal(5, 5), ...quitarFrente(2)]
	]
};

export default definir({
	id: 'bicola',
	textos,
	guia,
	estados: ['activo', 'comparando', 'nuevo', 'borrar', 'encontrado', 'error'],
	variantes: { arreglo, lista, entradaRestringida, salidaRestringida }
});
