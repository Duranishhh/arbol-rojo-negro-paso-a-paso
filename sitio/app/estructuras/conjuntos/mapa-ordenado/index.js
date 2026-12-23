import { definir, numero, presente, texto } from '../../../nucleo/definir.js';
import { MapaEnLista } from './modelo-lista.js';
import { MapaCompacto, LAPIDA } from './modelo-compacto.js';
import { dibujar } from './dibujo.js';
import { dibujarCompacto } from './dibujo-compacto.js';
import textos from './textos.js';
import guia from './guia.js';

/** Pone varias parejas seguidas: poner(42, 'Ana', 7, 'Leo'). */
const poner = (...datos) => Array.from({ length: datos.length / 2 }, (_, k) => ['poner', { clave: datos[2 * k], valor: datos[2 * k + 1] }]);
const buscar = clave => ['buscar', { clave }];
const quitar = clave => ['quitar', { clave }];
const recorrer = ['recorrer', {}];

const NOMBRES = ['Ana', 'Leo', 'Eva', 'Luz', 'Hugo', 'Noa', 'Sara', 'Iker', 'Olga', 'Teo', 'Vera', 'Juan'];
const LIMITES = { min: 0, max: 999 };
const claves = m => m.entradas.map(e => e.v);
const guardada = presente(claves, { nombre: 'clave', titulo: 'Clave', ...LIMITES });

/** Casi siempre una clave nueva; de vez en cuando, una que ya está. */
const cualquiera = numero('clave', 'Clave', { ...LIMITES, proponer: (m, azar) => (m.entradas.length > 0 && azar.real() < 0.2 ? azar.elegir(claves(m)) : azar.entre(1, 99)) });
const valor = texto('valor', 'Valor', { largo: 5, patron: /^\p{L}+$/u, ayuda: 'solo letras, como en Ana.', proponer: (_, azar) => azar.elegir(NOMBRES) });

const operaciones = {
	poner: { titulo: 'Poner', principal: true, campos: [cualquiera, valor], ayuda: 'Asocia un valor a una clave. Si la clave ya está, cambia su valor.' },
	buscar: { titulo: 'Buscar', campos: [guardada], ayuda: 'Da el valor de una clave' },
	quitar: { titulo: 'Quitar', campos: [guardada], ayuda: 'Quita la clave y su valor', frecuencia: 5 },
	recorrer: { titulo: 'Recorrer', ayuda: 'Visita todas las entradas en orden' },
	vaciar: { titulo: 'Vaciar' }
};

const cumplen = lista => lista.length === 0 || lista;

// ---- Reglas de la fila enlazada ----------------------------------------------------

const enCubetas = m => m.cubetas.flatMap((_, i) => m.cadena(i));
const reglasLista = [
	{
		texto: 'Las mismas entradas están en las cubetas y en la fila.',
		revisar: m => {
			const [tabla, fila] = [enCubetas(m), m.entradas];
			return cumplen([...tabla.filter(e => !fila.includes(e)), ...fila.filter(e => !tabla.includes(e))]);
		}
	},
	{
		texto: 'Si una es la siguiente de otra en la fila, esa otra es su anterior.',
		revisar: m => cumplen(m.entradas.filter(e => (e.sig && e.sig.ant !== e) || (e.ant && e.ant.sig !== e)))
	},
	{
		texto: 'La fila va de la más antigua a la más reciente.',
		revisar: m => cumplen(m.entradas.filter((e, k, todas) => k > 0 && todas[k - 1].turno >= e.turno))
	}
];

// ---- Reglas de las entradas seguidas -----------------------------------------------

/** ¿Se llega a la entrada desde su casilla natural sin toparse con una vacía? */
function seEncuentra(m, entrada) {
	for (let t = 0; t < m.m; t++) {
		const posicion = m.indices[(entrada.v + t) % m.m];
		if (posicion === null) {
			return false;
		}
		if (posicion !== LAPIDA && m.guardadas[posicion] === entrada) {
			return true;
		}
	}
	return false;
}

const reglasCompacto = [
	{
		texto: 'Cada índice señala una entrada con clave, nunca un hueco.',
		revisar: m => cumplen(m.indices.flatMap((p, i) => (Number.isInteger(p) && !m.guardadas[p] ? [`t[${i}]`] : [])))
	},
	{
		texto: 'A cada clave se llega desde su casilla sin encontrar antes una vacía.',
		revisar: m => cumplen(m.entradas.filter(e => !seEncuentra(m, e)))
	},
	{
		texto: 'Las entradas van de la más antigua a la más reciente.',
		revisar: m => cumplen(m.entradas.filter((e, k, todas) => k > 0 && todas[k - 1].turno >= e.turno))
	}
];

const ida = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
const casosLimite = [
	[recorrer, buscar(4), quitar(4), ...poner(4, 'Ana'), recorrer, ...poner(4, 'Leo'), quitar(4), recorrer, ['vaciar', {}]],
	[...ida.flatMap(k => poner(k, 'Ana')), recorrer, quitar(3), ...poner(50, 'Eva'), recorrer],
	[...ida.slice(0, 7).flatMap(k => poner(k * 80, 'Ana')), quitar(80), quitar(560), quitar(240), buscar(320), buscar(720)],
	[...poner(7, 'Ana', 15, 'Leo', 23, 'Eva'), buscar(23), quitar(7), buscar(23), buscar(31), ...poner(31, 'Noa')]
];

export default definir({
	id: 'mapa-ordenado',
	textos,
	guia,
	estados: ['activo', 'comparando', 'nuevo', 'encontrado', 'borrar', 'visitado'],
	comun: { operaciones },
	variantes: {
		lista: {
			titulo: 'Fila enlazada',
			resumen: 'Una tabla hash cuyas entradas forman, además, una lista doble por orden de llegada.',
			modelo: MapaEnLista,
			dibujar,
			parametros: {
				orden: { titulo: 'La fila va por', opciones: [['llegada', 'Orden de llegada'], ['uso', 'Orden de uso']], inicial: 'llegada' },
				cubetas: { titulo: 'Cubetas', min: 3, max: 7, inicial: 5 }
			},
			reglas: reglasLista,
			costes: [
				{ operacion: 'Poner', mejor: '1', medio: '1', peor: 'n', porque: 'Engancharla al final de la fila cuesta siempre lo mismo. Lo que varía es la cadena de su cubeta.' },
				{ operacion: 'Buscar', mejor: '1', medio: '1', peor: 'n', porque: 'Igual que en una tabla hash: la fila no interviene.' },
				{ operacion: 'Quitar', mejor: '1', medio: '1', peor: 'n', porque: 'Soltarla de la fila es inmediato: la entrada conoce a sus vecinas.' },
				{ operacion: 'Recorrer en orden', medio: 'n', peor: 'n', porque: 'Solo pasa por las entradas. En una tabla hash normal hay que mirar también las cubetas vacías.' }
			],
			escenarios: [
				{
					titulo: 'Una entrada, dos sitios', texto: 'Llega la clave 7: se engancha en su cubeta, para encontrarla, y al final de la fila, para recordar el orden.', preparar: poner(42, 'Ana', 13, 'Leo', 30, 'Eva'),
					mostrar: poner(7, 'Luz'), muestra: ['poner.nueva', 'poner.enCadena', 'fila.anterior', 'fila.siguiente']
				},
				{
					titulo: 'Recorrer por orden de llegada', texto: 'Las cubetas están desordenadas, pero la fila recuerda quién llegó antes.', preparar: poner(42, 'Ana', 13, 'Leo', 30, 'Eva', 7, 'Luz', 21, 'Noa'),
					mostrar: [recorrer], muestra: ['recorrer.visita', 'recorrer.fin']
				},
				{
					titulo: 'Quitar una de en medio', texto: 'Hay que soltarla de su cubeta y de la fila. Sus vecinas se enlazan entre sí.', preparar: poner(42, 'Ana', 7, 'Luz', 13, 'Leo', 12, 'Teo'),
					mostrar: [quitar(7)], muestra: ['cadena.salta', 'fila.saltaSiguiente', 'fila.saltaAnterior']
				},
				{
					titulo: 'Cambiar el valor no la mueve', texto: '42 recibe otro valor y sigue la primera. Si se quita y se vuelve a poner, pasa al final.', preparar: poner(42, 'Ana', 13, 'Leo', 30, 'Eva'),
					mostrar: [...poner(42, 'Sara'), quitar(42), ...poner(42, 'Sara')], muestra: ['poner.cambia', 'fila.nuevaPrimera', 'fila.siguiente']
				},
				{
					titulo: 'Lo último que se ha usado', texto: 'Con orden de uso, buscar una clave la manda al final. Al principio queda la que lleva más tiempo sin usarse.', parametros: { orden: 'uso' },
					preparar: poner(42, 'Ana', 13, 'Leo', 30, 'Eva', 21, 'Noa'), mostrar: [buscar(13)], muestra: ['uso.seMueve', 'fila.saltaSiguiente', 'uso.anterior', 'fila.siguiente']
				}
			],
			retos: [
				{
					titulo: 'De la primera a la última', texto: 'Haz que la entrada 42 pase al final de la fila, con su mismo valor.', preparar: poner(42, 'Ana', 13, 'Leo', 30, 'Eva'), limite: 2,
					pista: 'Ponerla otra vez no basta: si ya está, no se mueve.', solucion: [quitar(42), ...poner(42, 'Ana')],
					logrado: ({ modelo }) => modelo.ultima?.v === 42 && modelo.ultima.valor.v === 'Ana' && modelo.entradas.length === 3
				},
				{
					titulo: 'En medio de las dos', texto: 'Quita una sola entrada que esté en medio de la fila y también en medio de la cadena de su cubeta.', preparar: poner(22, 'Ana', 13, 'Leo', 7, 'Eva', 42, 'Noa', 30, 'Teo'), limite: 1,
					pista: 'Sigue las líneas discontinuas: la única cadena larga es la de la cubeta 2.', solucion: [quitar(7)],
					logrado: ({ claves: vistas }) => vistas.includes('cadena.salta') && vistas.includes('fila.saltaAnterior')
				}
			],
			casosLimite: [
				...casosLimite,
				[...poner(5, 'Ana', 10, 'Leo', 15, 'Eva'), quitar(5), quitar(15), quitar(10)]
			]
		},
		compacto: {
			titulo: 'Entradas seguidas',
			resumen: 'Las entradas se guardan según llegan, y una tabla de índices dice dónde está cada una.',
			modelo: MapaCompacto,
			memoria: 'las entradas seguidas y una tabla de índices con casillas libres. Cada índice es solo un número pequeño, así que las casillas libres salen baratas.',
			dibujar: dibujarCompacto,
			reglas: reglasCompacto,
			costes: [
				{ operacion: 'Poner', mejor: '1', medio: '1 amortizado', peor: 'n', porque: 'Casi siempre es inmediato. De vez en cuando toca rehacer la tabla entera.' },
				{ operacion: 'Buscar', mejor: '1', medio: '1', peor: 'n', porque: 'Con mala suerte, muchas claves empiezan por la misma casilla.' },
				{ operacion: 'Quitar', mejor: '1', medio: '1', peor: 'n', porque: 'Deja un hueco y una lápida; no mueve a nadie.' },
				{ operacion: 'Recorrer en orden', medio: 'n', peor: 'n', porque: 'Es leer un arreglo de principio a fin. Los huecos también cuestan una lectura, hasta que se rehace la tabla.' }
			],
			escenarios: [
				{
					titulo: 'Guardar detrás y apuntar dónde', texto: 'A 26 le toca una casilla ocupada. Su entrada va detrás de todas; en los índices solo se apunta su posición.', preparar: poner(42, 'Ana', 13, 'Leo', 7, 'Eva', 16, 'Noa'),
					mostrar: poner(26, 'Luz'), muestra: ['indices.otra', 'indices.vacia', 'entradas.alFinal', 'indices.apunta']
				},
				{
					titulo: 'Quitar deja un hueco', texto: 'Nadie se mueve: queda un hueco en las entradas y una lápida en los índices. Buscar 26 pasa por encima de ella.', preparar: poner(42, 'Ana', 13, 'Leo', 26, 'Luz', 7, 'Eva'),
					mostrar: [quitar(42), buscar(26)], muestra: ['entradas.hueco', 'indices.ponLapida', 'indices.lapida', 'buscar.valor']
				},
				{
					titulo: 'Recorrer es leer seguido', texto: 'Los índices no hacen falta: basta con leer las entradas de izquierda a derecha.', preparar: [...poner(42, 'Ana', 13, 'Leo', 16, 'Luz', 7, 'Eva'), quitar(13)],
					mostrar: [recorrer], muestra: ['entradas.lee', 'entradas.salta', 'recorrer.finCompacto']
				},
				{
					titulo: 'Quitar los huecos', texto: 'No queda sitio detrás, pero solo quedan dos entradas: se copian juntas en una tabla del mismo tamaño.', preparar: [...poner(42, 'Ana', 13, 'Leo', 16, 'Luz', 7, 'Eva', 35, 'Noa'), quitar(42), quitar(16), quitar(7)],
					mostrar: poner(20, 'Teo'), muestra: ['rehacer.aviso', 'rehacer.sinHuecos', 'rehacer.indices', 'rehacer.clave', 'entradas.alFinal']
				},
				{
					titulo: 'Una tabla más grande', texto: 'Siguen estando las cinco entradas, así que la tabla nueva tiene el doble de casillas. El orden no cambia.', preparar: poner(42, 'Ana', 13, 'Leo', 16, 'Luz', 7, 'Eva', 35, 'Noa'),
					mostrar: poner(20, 'Teo'), muestra: ['rehacer.copia', 'rehacer.indices', 'indices.apunta']
				}
			],
			retos: [
				{
					titulo: 'Aprovecha la lápida', texto: 'Pon una clave nueva que acabe apuntada donde está la lápida.', preparar: [...poner(42, 'Ana', 13, 'Leo', 7, 'Eva'), quitar(13)], limite: 1,
					pista: 'La lápida está en la casilla 5. ¿Qué claves dan resto 5 al dividirlas entre 8?', solucion: poner(21, 'Noa'), logrado: ({ claves: vistas }) => vistas.includes('indices.apuntaEnLapida')
				},
				{
					titulo: 'Sin un solo hueco', texto: 'Haz que desaparezcan los dos huecos que hay entre las entradas.', preparar: [...poner(42, 'Ana', 13, 'Leo', 16, 'Luz', 7, 'Eva'), quitar(42), quitar(16)], limite: 2,
					pista: 'Solo se quitan al hacer una tabla nueva, y eso pasa cuando no queda sitio detrás de la última.', solucion: poner(20, 'Teo', 33, 'Noa'),
					logrado: ({ modelo, claves: vistas }) => vistas.includes('rehacer.sinHuecos') && modelo.guardadas.every(Boolean)
				}
			],
			casosLimite: [
				...casosLimite,
				[...ida.slice(0, 10).flatMap(k => poner(k, 'Ana')), quitar(2), quitar(9), ...poner(77, 'Leo'), recorrer],
				[...poner(7, 'Ana', 15, 'Leo', 23, 'Eva', 31, 'Noa'), quitar(15), quitar(23), buscar(31), ...poner(39, 'Teo')],
				[...poner(1, 'Ana', 2, 'Leo', 3, 'Eva', 4, 'Luz', 5, 'Noa'), quitar(1), quitar(2), quitar(3), quitar(4), quitar(5), recorrer, ...poner(6, 'Teo')],
				[...poner(1, 'Ana', 2, 'Leo', 3, 'Eva', 4, 'Luz', 5, 'Noa'), quitar(1), quitar(2), quitar(4), quitar(5), recorrer, ...poner(6, 'Teo')]
			]
		}
	}
});
