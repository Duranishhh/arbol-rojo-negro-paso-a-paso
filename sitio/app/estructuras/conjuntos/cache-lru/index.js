import { definir, numero, presente, texto, lista } from '../../../nucleo/definir.js';
import { CacheLru, CacheFifo, NOMBRES } from './modelo.js';
import { CacheReloj } from './modelo-reloj.js';
import { dibujar } from './dibujo.js';
import { dibujar as dibujarReloj } from './dibujo-reloj.js';
import textos from './textos.js';
import guia from './guia.js';

const guardar = (clave, valor) => ['guardar', { clave, valor }];
const consultar = clave => ['consultar', { clave }];
const pedir = (...claves) => ['pedir', { claves }];

const CUATRO = [guardar(3, 'Ana'), guardar(8, 'Leo'), guardar(5, 'Eva'), guardar(6, 'Hugo')];
/** La misma lista de peticiones para las tres variantes: la 1 se pide a menudo; las demás, poco. */
const FAVORITA = pedir(1, 2, 3, 1, 4, 1, 5, 1, 6, 1, 7, 1);
const VUELTAS = pedir(1, 2, 3, 4, 1, 2, 3, 4, 1, 2, 3, 4);

const CLAVE = { min: 0, max: 999 };
const guardada = presente(m => m.claves(), { nombre: 'clave', titulo: 'Clave', ...CLAVE });
/** Casi siempre una clave nueva; de vez en cuando, una que ya está. */
const cualquiera = numero('clave', 'Clave', { ...CLAVE, proponer: (m, azar) => (m.claves().length > 0 && azar.real() < 0.25 ? azar.elegir(m.claves()) : azar.entre(1, 99)) });
const dato = texto('valor', 'Dato', { largo: 5, patron: /^\p{L}+$/u, ayuda: 'solo letras, como en Ana.', proponer: (_, azar) => azar.elegir(NOMBRES) });
const peticiones = lista('claves', 'Claves', { ...CLAVE, maximo: 12, proponer: (_, azar) => Array.from({ length: 8 }, () => azar.entre(1, 7)) });

const operaciones = {
	guardar: { titulo: 'Guardar', principal: true, campos: [cualquiera, dato], ayuda: 'Guarda una clave con su dato. Si no queda sitio, se olvida otra.' },
	consultar: { titulo: 'Consultar', campos: [guardada], ayuda: 'Pide el dato de una clave. Puede ser acierto o fallo.', frecuencia: 7 },
	pedir: { titulo: 'Pedir varias', campos: [peticiones], ayuda: 'Consulta varias claves seguidas, con un paso por cada una. Las que faltan se traen del almacén lento y se guardan.', frecuencia: 1 },
	vaciar: { titulo: 'Vaciar' }
};

const capacidad = (min, max, inicial = 4) => ({ capacidad: { titulo: 'Entradas que caben', min, max, inicial } });

const cumplen = culpables => culpables.length === 0 || culpables;

const reglaTabla = {
	texto: 'En la tabla y en la lista están las mismas entradas.',
	revisar: m => {
		const [anotadas, enLista] = [m.tabla.filter(Boolean).map(t => t.entrada), m.entradas()];
		return cumplen([...anotadas.filter(e => !enLista.includes(e)), ...enLista.filter(e => !anotadas.includes(e))]);
	}
};
const reglaEnlaces = {
	texto: 'Si una entrada es la siguiente de otra, esa otra es su anterior.',
	revisar: m => cumplen([...m.entradas(), m.fin].filter(e => e.ant.sig !== e))
};
const reglaOrden = frase => ({
	texto: frase,
	revisar: m => cumplen(m.entradas().filter((e, k, todas) => k > 0 && todas[k - 1].turno < e.turno))
});

const costes = (consultar, guardar) => [
	{ operacion: 'Consultar', mejor: '1', medio: '1', peor: 'n', porque: `${consultar} El peor caso es el de la tabla hash: que todas las claves choquen.` },
	{ operacion: 'Guardar', mejor: '1', medio: '1', peor: 'n', porque: guardar }
];
const costesLista = consultar => costes(consultar, 'La que se olvida es siempre la última de la lista: no hay que buscarla.');

const casosLimite = [
	[consultar(5), guardar(5, 'Ana'), consultar(5), guardar(5, 'Leo'), ['vaciar', {}], consultar(5)],
	[...CUATRO, guardar(3, 'Teo'), guardar(6, 'Teo'), guardar(0, 'Ana'), guardar(999, 'Hugo'), consultar(0), consultar(999)],
	[pedir(7), pedir(7, 7, 7)],
	[...CUATRO, pedir(1, 2, 3, 4, 5, 6, 7, 8)]
];
const deUna = { parametros: { capacidad: 1 }, acciones: [guardar(1, 'Ana'), guardar(2, 'Leo'), consultar(2), consultar(1), guardar(2, 'Eva'), pedir(1, 1, 2)] };
const deDos = { parametros: { capacidad: 2 }, acciones: [guardar(1, 'Ana'), guardar(2, 'Leo'), consultar(1), guardar(3, 'Eva'), consultar(2)] };

const es = (dato, clave) => dato.texto === String(clave);
/** ¿Ha habido un acierto con esa clave? */
const acierto = (pasos, clave) => pasos.some(p => ['consultar.acierto', 'fifo.pide'].includes(p.clave) && es(p.datos.x, clave));
/** ¿Se ha olvidado esa clave en algún momento, aunque después haya vuelto a entrar? */
const seOlvido = (pasos, clave) => pasos.some(p => p.clave === 'vaciar'
	|| (['expulsar.tabla', 'reloj.borra'].includes(p.clave) && es(p.datos.x, clave))
	|| (p.clave === 'pedir.expulsa' && es(p.datos.olvidada, clave)));
/** ¿Hay dentro alguna clave que no estuviera al empezar el reto? */
const entraNueva = (modelo, primeras) => modelo.claves().some(c => !primeras.includes(c));

export default definir({
	id: 'cache-lru',
	textos,
	guia,
	estados: ['activo', 'comparando', 'nuevo', 'encontrado', 'borrar', 'descartado', 'error'],
	comun: { operaciones },
	variantes: {
		lru: {
			titulo: 'LRU',
			resumen: 'Se olvida la que lleva más tiempo sin usarse.',
			modelo: CacheLru,
			dibujar,
			parametros: capacidad(1, 6),
			reglas: [reglaTabla, reglaEnlaces, reglaOrden('La lista va de la usada hace menos tiempo a la usada hace más.')],
			costes: costesLista('La tabla lleva a la entrada, y moverla al principio cambia seis enlaces, haya las que haya.'),
			escenarios: [
				{
					titulo: 'Usarla la salva', texto: 'La 3 era la siguiente en irse. Se consulta, pasa al principio, y al guardar la 9 se olvida otra.', preparar: CUATRO,
					mostrar: [consultar(3), guardar(9, 'Noa')], muestra: ['consultar.acierto', 'mover.salta', 'enlazar.inicio', 'guardar.llena', 'lru.elige', 'expulsar.tabla', 'nueva.tabla']
				},
				{
					titulo: 'Con la caché vacía', texto: 'Solo están los dos nodos fijos. La primera entrada se engancha entre ellos.',
					mostrar: [guardar(4, 'Luz'), guardar(7, 'Teo')], muestra: ['guardar.hayHueco', 'nueva.crea', 'enlazar.siguiente', 'nueva.tabla']
				},
				{
					titulo: 'Un fallo y dos aciertos', texto: 'El fallo no cambia el orden. Consultar la primera, tampoco.', preparar: CUATRO,
					mostrar: [consultar(7), consultar(6), consultar(8)], muestra: ['consultar.fallo', 'lru.yaPrimera', 'mover.vuelta']
				},
				{
					titulo: 'Guardar una que ya estaba', texto: 'La caché está llena, pero no se olvida a nadie: solo cambia un dato.', preparar: CUATRO,
					mostrar: [guardar(5, 'Sara')], muestra: ['guardar.existe', 'mover.anterior']
				},
				{
					titulo: 'Una favorita', texto: 'La 1 se pide a menudo, y por eso nunca se olvida. Compara los aciertos con los de FIFO y los del reloj.', parametros: { capacidad: 3 },
					mostrar: [FAVORITA], muestra: ['pedir.entra', 'pedir.expulsa', 'lru.pide', 'pedir.fin']
				},
				{
					titulo: 'Su peor caso', texto: 'Se piden cuatro claves en círculo y solo caben tres: cada una se olvida justo antes de volver a hacer falta.', parametros: { capacidad: 3 },
					mostrar: [VUELTAS], muestra: ['pedir.expulsa', 'pedir.fin']
				}
			],
			retos: [
				{
					titulo: 'Salva a la 3', texto: 'La 3 es la siguiente en irse. En dos operaciones, consigue que entre una clave nueva y que la 3 siga dentro.', preparar: CUATRO, limite: 2,
					pista: 'La que se va es la última de la lista. ¿Cómo deja de serlo la 3?', solucion: [consultar(3), guardar(9, 'Noa')],
					logrado: ({ modelo, pasos }) => entraNueva(modelo, [3, 8, 5, 6]) && !seOlvido(pasos, 3)
				},
				{
					titulo: 'Del revés', texto: 'Con tres consultas, deja la lista en este orden: 3, 8, 5, 6.', preparar: CUATRO, limite: 3,
					pista: 'La última que consultes quedará la primera.', solucion: [consultar(5), consultar(8), consultar(3)],
					logrado: ({ modelo, operaciones: hechas }) => modelo.claves().join() === '3,8,5,6' && hechas.every(o => o === 'consultar')
				}
			],
			casosLimite: [...casosLimite, deUna, deDos]
		},
		fifo: {
			titulo: 'FIFO',
			resumen: 'Se olvida la que llegó antes, se haya usado o no.',
			modelo: CacheFifo,
			dibujar,
			parametros: capacidad(1, 6),
			reglas: [reglaTabla, reglaEnlaces, reglaOrden('La lista va de la última en llegar a la primera.')],
			costes: costesLista('La tabla lleva a la entrada, y no hay que mover nada.'),
			escenarios: [
				{
					titulo: 'Usarla no la salva', texto: 'La 3 se acaba de consultar y, aun así, es la que se olvida. Compáralo con LRU.', preparar: CUATRO,
					mostrar: [consultar(3), guardar(9, 'Noa')], muestra: ['consultar.acierto', 'fifo.quieta', 'fifo.elige', 'expulsar.tabla', 'nueva.tabla']
				},
				{
					titulo: 'Guardar una que ya estaba', texto: 'Cambia su dato, pero no cuenta como una llegada nueva.', preparar: CUATRO,
					mostrar: [guardar(8, 'Sara')], muestra: ['guardar.existe', 'fifo.quieta']
				},
				{
					titulo: 'Una favorita', texto: 'La 1 se pide a menudo y, aun así, se olvida de vez en cuando.', parametros: { capacidad: 3 },
					mostrar: [FAVORITA], muestra: ['pedir.expulsa', 'fifo.pide', 'pedir.fin']
				},
				{
					titulo: 'Con tres sitios, nueve fallos', texto: 'Fíjate en los fallos y compáralos con los del ejemplo siguiente, que tiene un sitio más.', parametros: { capacidad: 3 },
					mostrar: [pedir(1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5)], muestra: ['pedir.expulsa', 'pedir.fin']
				},
				{
					titulo: 'Con cuatro sitios, diez', texto: 'Son las mismas peticiones y hay más sitio, pero se falla más. Esta rareza se llama anomalía de Belady, y en LRU no ocurre.', parametros: { capacidad: 4 },
					mostrar: [pedir(1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5)], muestra: ['pedir.expulsa', 'pedir.fin']
				}
			],
			retos: [
				{
					titulo: 'Usada y olvidada', texto: 'En dos operaciones, consigue un acierto con una clave y que esa misma clave acabe olvidada.', preparar: CUATRO, limite: 2,
					pista: 'La que se va es la que llegó antes, haga lo que haga.', solucion: [consultar(3), guardar(9, 'Noa')],
					logrado: ({ modelo, pasos }) => [3, 8, 5, 6].some(c => acierto(pasos, c) && !modelo.claves().includes(c))
				}
			],
			casosLimite: [...casosLimite, deUna, deDos]
		},
		reloj: {
			titulo: 'Reloj',
			resumen: 'Imita a LRU con una marca por entrada y una manecilla, sin mover nada.',
			modelo: CacheReloj,
			dibujar: dibujarReloj,
			parametros: capacidad(3, 8),
			contadores: { visitas: 'Entradas miradas' },
			reglas: [
				{
					texto: 'En la tabla y en el anillo están las mismas entradas.',
					revisar: reglaTabla.revisar
				},
				{
					texto: 'Si queda alguna casilla libre, la manecilla señala a una de ellas.',
					revisar: m => m.casillas.every(Boolean) || !m.casillas[m.mano] || [m.casillas[m.mano]]
				}
			],
			costes: costes('La tabla lleva a la casilla y solo se pone una marca.', 'De media, la manecilla mira muy pocas entradas. Si todas tienen marca, da una vuelta entera.'),
			escenarios: [
				{
					titulo: 'La marca la salva', texto: 'La 8 se consulta y recupera su marca. Al guardar la 2, la manecilla se la quita y sigue buscando.', preparar: [...CUATRO, guardar(9, 'Noa')],
					mostrar: [consultar(8), guardar(2, 'Teo')], muestra: ['reloj.acierto', 'reloj.marca', 'reloj.perdona', 'reloj.elige', 'reloj.borra', 'reloj.avanza']
				},
				{
					titulo: 'Una vuelta entera', texto: 'Todas tienen marca. La manecilla se las quita una a una hasta volver a la primera.', preparar: CUATRO,
					mostrar: [guardar(9, 'Noa')], muestra: ['reloj.perdona', 'reloj.vuelta', 'reloj.entra']
				},
				{
					titulo: 'Mientras queda sitio', texto: 'Las casillas se llenan en orden y nadie se olvida.', preparar: [guardar(3, 'Ana')],
					mostrar: [guardar(8, 'Leo'), consultar(3), consultar(7)], muestra: ['guardar.hayHueco', 'reloj.entra', 'reloj.anota', 'reloj.yaMarcada', 'consultar.fallo']
				},
				{
					titulo: 'Guardar una que ya estaba', texto: 'También cuenta como usarla: se le pone la marca.', preparar: [...CUATRO, guardar(9, 'Noa')],
					mostrar: [guardar(5, 'Sara')], muestra: ['guardar.existe', 'reloj.marca']
				},
				{
					titulo: 'Una favorita', texto: 'Las mismas peticiones que en LRU y en FIFO. Compara los aciertos.', parametros: { capacidad: 3 },
					mostrar: [FAVORITA], muestra: ['pedir.expulsa', 'reloj.pide', 'pedir.fin']
				}
			],
			retos: [
				{
					titulo: 'Salva a la 8', texto: 'La manecilla señala a la 8, que no tiene marca. En dos operaciones, consigue que entre una clave nueva y que la 8 siga dentro.',
					preparar: [...CUATRO, guardar(9, 'Noa')], limite: 2,
					pista: 'La manecilla deja quedarse a las que tienen marca.', solucion: [consultar(8), guardar(2, 'Teo')],
					logrado: ({ modelo, pasos }) => entraNueva(modelo, [8, 5, 6, 9]) && !seOlvido(pasos, 8)
				}
			],
			casosLimite
		}
	}
});
