import { definir, numero, presente, lista } from '../../../nucleo/definir.js';
import { MonticuloD } from './modelo.js';
import { dibujarAmbos, dibujarSoloArbol } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const insertar = (...valores) => valores.map(valor => ['insertar', { valor }]);
const construir = (...valores) => ['construir', { valores }];
const extraer = ['extraer', {}];
const rebajar = (valor, nuevo) => ['rebajar', { valor, nuevo }];

const TRECE = [19, 3, 15, 25, 21, 17, 11, 30, 10, 2, 24, 6, 13];

const valoresDe = m => m.datos.map(x => x.v);

/** Casi siempre, uno de dentro y un valor menor; a veces, algo que no vale. */
function proponerRebaja(m, azar) {
	const valor = m.datos.length > 0 && azar.real() < 0.9 ? azar.elegir(valoresDe(m)) : azar.entre(1, 99);
	return { valor, nuevo: azar.real() < 0.85 ? Math.max(-999, valor - azar.entre(1, 30)) : azar.entre(1, 99) };
}

export default definir({
	id: 'monticulo-d',
	textos,
	guia,
	estados: ['activo', 'comparando', 'nuevo', 'borrar', 'encontrado', 'descartado'],
	variantes: {
		minimo: {
			titulo: 'De mínimos',
			resumen: 'En la raíz está el menor y cada nodo tiene hasta d hijos. Cambia d y compara.',
			modelo: MonticuloD,
			dibujar: dibujarAmbos,
			vistas: { ambos: { titulo: 'Árbol y arreglo', dibujar: dibujarAmbos }, arbol: { titulo: 'Solo el árbol', dibujar: dibujarSoloArbol } },
			vistaMovil: 'arbol',
			leyenda: { descartado: 'No tiene hijos: no puede bajar', activo: 'El que se está colocando' },
			parametros: { d: { titulo: 'Hijos por nodo (d)', min: 2, max: 4, inicial: 3 } },
			operaciones: {
				insertar: { titulo: 'Insertar', principal: true, campos: [numero()], ayuda: 'Añade un valor' },
				extraer: { titulo: 'Sacar el menor', ayuda: 'Quita la raíz' },
				rebajar: {
					titulo: 'Rebajar', ayuda: 'Cambia un valor por otro menor',
					campos: [presente(valoresDe), numero('nuevo', 'Nuevo valor')], proponer: proponerRebaja
				},
				construir: { titulo: 'Construir', campos: [lista('valores', 'Valores', { maximo: 16 })], ayuda: 'Cambia lo que haya por una lista nueva y la arregla de una vez' },
				vaciar: { titulo: 'Vaciar' }
			},
			reglas: [
				{
					texto: 'Cada padre es menor o igual que todos sus hijos.',
					revisar: m => {
						const mal = m.datos.filter((x, i) => i > 0 && m.datos[m.posicionPadre(i)].v > x.v);
						return mal.length === 0 || mal;
					}
				},
				{ texto: 'No hay huecos: las posiciones se llenan seguidas.', revisar: m => m.datos.every(Boolean) }
			],
			escenarios: [
				{ titulo: 'Sacar el menor con tres hijos', texto: 'El último sube a la raíz y, en cada nivel, se busca el menor de sus tres hijos.', parametros: { d: 3 }, preparar: [construir(2, 7, 4, 9, 15, 11, 20, 6, 13, 18)], mostrar: [extraer], muestra: ['extraer.ultimo', 'bajar.mejora', 'bajar.sigue', 'bajar.cambio'] },
				{ titulo: 'Insertar: una comparación por nivel', texto: 'El que sube solo mira a su padre, tenga los hermanos que tenga.', parametros: { d: 3 }, preparar: [construir(5, 9, 12, 7, 14, 21, 16, 18, 25)], mostrar: insertar(3), muestra: ['subir.cambio', 'subir.raiz'] },
				{ titulo: 'Cuatro hijos por nodo', texto: 'Con trece valores, sale el menor y entra otro. Fíjate en las comparaciones: el ejemplo siguiente hace lo mismo con dos hijos.', parametros: { d: 4 }, preparar: [construir(...TRECE)], mostrar: [extraer, ...insertar(1)], muestra: ['insertar.fin', 'extraer.fin'] },
				{ titulo: 'Lo mismo con dos hijos', texto: 'Hay un nivel más: insertar cuesta más comparaciones, pero sacar cuesta menos.', parametros: { d: 2 }, preparar: [construir(...TRECE)], mostrar: [extraer, ...insertar(1)], muestra: ['insertar.fin', 'extraer.fin'] },
				{ titulo: 'Rebajar un valor', texto: 'Un valor se hace más pequeño y sube. Es lo que más hace Dijkstra al encontrar caminos más cortos.', parametros: { d: 4 }, preparar: [construir(4, 10, 8, 15, 12, 30, 22, 17, 25)], mostrar: [rebajar(22, 6)], muestra: ['rebajar.cambia', 'subir.cambio', 'subir.para'] },
				{ titulo: 'Construirlo de una vez', texto: 'Se arregla desde el último padre hacia la raíz. Ese último padre solo tiene un hijo.', parametros: { d: 3 }, mostrar: [construir(16, 9, 21, 5, 12, 3, 18, 7)], muestra: ['construir.hojas', 'bajar.unico', 'construir.padre'] }
			],
			retos: [
				{
					titulo: 'Baja por el tercero', texto: 'Saca el menor de forma que su sustituto baje por el tercer hijo de la raíz.', parametros: { d: 3 }, preparar: insertar(2, 6, 9), limite: 3,
					pista: 'El tercer hijo tiene que ser el menor de los tres, y el último valor, uno grande.', solucion: [...insertar(4, 20), extraer],
					logrado: ({ pasos }) => pasos.find(p => p.clave === 'bajar.cambio')?.datos.posicion.texto === '3'
				},
				{
					titulo: 'Del fondo a la raíz', texto: 'Con una sola rebaja, lleva a la raíz un valor del último nivel.', parametros: { d: 3 }, preparar: insertar(4, 10, 8, 15, 20, 12, 30, 18), limite: 1,
					pista: 'Tiene que quedar más pequeño que la raíz actual.', solucion: [rebajar(18, 2)],
					logrado: ({ claves }) => claves.includes('rebajar.fin') && claves.includes('subir.raiz') && claves.filter(c => c === 'subir.cambio').length === 2
				}
			],
			casosLimite: [
				[construir(5), extraer, extraer, rebajar(5, 1)],
				[...insertar(4, 4, 4, 4, 4), extraer, extraer, rebajar(4, 4), rebajar(9, 1), rebajar(4, 3)],
				...[2, 3, 4].map(d => ({ parametros: { d }, acciones: Array.from({ length: 22 }, (_, i) => ['insertar', { valor: 40 - i }]) })),
				[...insertar(7, 8), extraer, ['vaciar', {}], extraer]
			]
		}
	}
});
