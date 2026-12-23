import { definir } from '../../../nucleo/definir.js';
import { vertice, parametrosGrafo, operacionesEditar, arrastrar, casosLimiteGrafo } from '../../_comun/grafo.js';
import { GRAFOS } from './grafos.js';
import { Kosaraju, KosarajuSinGirar } from './modelo-kosaraju.js';
import { Tarjan } from './modelo-tarjan.js';
import { dibujarKosaraju, dibujarTarjan } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const buscar = origen => ['buscar', { origen }];
const pareja = (de, a) => ['idaYVuelta', { de, a }];
const unir = (de, a) => ['conectar', { de, a }];
const separar = (de, a) => ['desconectar', { de, a }];
const quitar = vertice => ['quitarVertice', { vertice }];
const cumplen = mal => mal.length === 0 || mal;

// ---- Reglas ---------------------------------------------------------------------

const conIdaYVuelta = {
	texto: 'Dentro de un grupo, de cualquiera se llega a cualquier otro.',
	revisar: m => cumplen(m.grupos.flatMap(g => g.miembros.filter(v => { const alcanza = m.alcanzables(v); return g.miembros.some(u => !alcanza.has(u)); })))
};
const nadieFuera = {
	texto: 'A un grupo formado no le falta nadie que tenga ida y vuelta con los suyos.',
	revisar: m => cumplen(m.grupos.flatMap(g => [...m.alcanzables(g.miembros[0])].filter(u => !g.miembros.includes(u) && m.alcanzables(u).has(g.miembros[0]))))
};
const pilaSinGrupo = {
	texto: 'En la pila están los visitados que aún no tienen grupo, por orden de llegada.',
	revisar: m => {
		const esperados = Object.keys(m.numero).filter(v => !m.grupoDe(v)).sort((u, v) => m.numero[u] - m.numero[v]);
		return cumplen([...m.pila, ...esperados].filter(v => m.pila.indexOf(v) !== esperados.indexOf(v)));
	}
};
const alcanceMenor = {
	texto: 'El alcance de un vértice nunca es mayor que su número.',
	revisar: m => cumplen(Object.keys(m.numero).filter(v => m.alcance[v] > m.numero[v]))
};

// ---- Lo que comparten las variantes ---------------------------------------------

const comun = {
	arrastrar,
	parametros: parametrosGrafo({ ejemplos: GRAFOS }),
	operaciones: {
		buscar: { titulo: 'Buscar grupos', principal: true, campos: [vertice('origen', 'Empezar por')], ayuda: 'Elige por dónde empezar. Los grupos salen igual se empiece por donde se empiece.' },
		idaYVuelta: { titulo: '¿Ida y vuelta?', campos: [vertice('de', 'Desde'), vertice('a', 'Hasta')], ayuda: 'Mira si dos vértices van en el mismo grupo: si se puede ir de uno a otro y volver.' },
		...operacionesEditar()
	},
	casosLimite: [
		...casosLimiteGrafo,
		[buscar('Z'), pareja('A', 'Z'), pareja('B', 'B'), pareja('H', 'A'), pareja('A', 'H'), pareja('A', 'E')],
		[quitar('H'), buscar('A'), pareja('A', 'E')],
		[...[...'ABCDEFG'].map(quitar), buscar('H'), ['agregarVertice', {}], buscar('H'), quitar('H'), quitar('A'), ['agregarVertice', {}]]
	]
};
const recorrido = porque => [{ operacion: 'Buscar todos los grupos', medio: 'V + A', peor: 'V + A', porque: `V es el número de vértices y A, el de flechas. ${porque}` }];

const LEYENDA_GRUPOS = { frontera: 'A medias', solucion: 'Por aquí se ha ido' };

export default definir({
	id: 'fuertemente-conexas',
	textos,
	guia,
	comun,
	variantes: {
		kosaraju: {
			titulo: 'Kosaraju',
			resumen: 'Dos recorridos: uno para saber en qué orden se termina y otro, con las flechas al revés, que saca los grupos de uno en uno.',
			modelo: Kosaraju,
			dibujar: dibujarKosaraju,
			estados: ['activo', 'comparando', 'nuevo', 'frontera', 'visitado', 'descartado', 'solucion', 'borrar'],
			leyenda: { ...LEYENDA_GRUPOS, visitado: 'Terminado, en la pila', descartado: 'Lleva a otro grupo', comparando: 'La vuelta' },
			costes: recorrido('Son dos recorridos enteros y, en medio, dar la vuelta a las flechas: el triple de trabajo que un recorrido, pero crece igual.'),
			memoria: 'la pila, el grupo de cada vértice y una copia del grafo con las flechas al revés.',
			reglas: [conIdaYVuelta, nadieFuera],
			escenarios: [
				{ titulo: 'Cuatro grupos', texto: 'Primero se apila a cada uno al terminar con él. Después, con las flechas al revés, sale un grupo cada vez.', mostrar: [buscar('A')], muestra: ['baja', 'termina', 'gira', 'grupo.forma', 'grupo.forma.frena', 'grupo.solo.frena', 'fin.varios', 'resumen.derecha'] },
				{ titulo: '¿Qué es ir en el mismo grupo?', texto: 'De A se llega a E y se vuelve. De A se llega a H, pero no hay vuelta.', mostrar: [pareja('A', 'E'), pareja('A', 'H')], muestra: ['pareja.ida', 'pareja.vuelta', 'pareja.sinVuelta'] },
				{ titulo: 'Empezar por el medio', texto: 'Saliendo de G hay que volver a empezar, pero los grupos son los mismos.', mostrar: [buscar('G')], muestra: ['otro', 'gira', 'grupo.salta', 'fin.varios'] },
				{ titulo: 'Todos en círculo', texto: 'Seis flechas bastan para que todo sea un solo grupo.', parametros: { ejemplo: 'circulo' }, mostrar: [buscar('A')], muestra: ['grupo.forma', 'fin.uno'] },
				{ titulo: 'Sin ciclos', texto: 'En una lista de tareas nadie puede volver: cada una es un grupo, y salen en un orden en el que se podrían hacer.', parametros: { ejemplo: 'tareas' }, mostrar: [buscar('A')], muestra: ['grupo.solo', 'grupo.solo.frena', 'fin.solos', 'resumen.derecha'] }
			],
			retos: [
				{
					titulo: 'Una flecha para unirlos a todos', texto: 'En el grafo de los cuatro grupos, añade una sola flecha para que quede uno solo. Después busca los grupos.', limite: 2,
					pista: 'Mira el resumen: hay un grupo del que se sale y no se entra, y otro al que se entra y no se sale.', solucion: [unir('H', 'A'), buscar('A')],
					logrado: ({ modelo, claves }) => claves.includes('fin.uno') && modelo.vertices.length === 8 && modelo.aristas.length === 14
				}
			]
		},
		tarjan: {
			titulo: 'Tarjan',
			resumen: 'Un solo recorrido. Cada vértice apunta hasta dónde sabe volver, y con eso se sabe cuándo se ha completado un grupo.',
			modelo: Tarjan,
			dibujar: dibujarTarjan,
			estados: ['activo', 'comparando', 'encontrado', 'nuevo', 'frontera', 'visitado', 'descartado', 'solucion', 'borrar'],
			leyenda: { ...LEYENDA_GRUPOS, visitado: 'Terminado, sin grupo aún', descartado: 'No cuenta', comparando: 'Flecha que se mira', encontrado: 'Primero de su grupo' },
			costes: recorrido('Es un solo recorrido: cada vértice entra y sale de la pila una vez, y cada flecha se mira una vez.'),
			memoria: 'dos números por vértice y la pila, además de la de llamadas. No hace falta copiar el grafo.',
			reglas: [conIdaYVuelta, pilaSinGrupo, alcanceMenor],
			escenarios: [
				{ titulo: 'Los mismos cuatro grupos', texto: 'Junto a cada vértice, su número y su alcance. Cuando coinciden al terminar, se cierra un grupo.', mostrar: [buscar('A')], muestra: ['tarjan.vuelve', 'tarjan.cerrada', 'tarjan.hereda', 'tarjan.queda', 'tarjan.saca', 'tarjan.solo', 'resumen.izquierda'] },
				{ titulo: 'Terminado no es cerrado', texto: 'Con B se termina pronto, pero sigue en la pila: cuando C lo mira, cuenta. D, en cambio, ya tiene grupo.', parametros: { ejemplo: 'trio' }, mostrar: [buscar('A')], muestra: ['tarjan.vuelve', 'tarjan.vuelve.terminado', 'tarjan.cerrada', 'tarjan.saca'] },
				{ titulo: 'Empezar por el medio', texto: 'Saliendo de G se cierran dos grupos antes de llegar a los demás. El resultado es el mismo.', mostrar: [buscar('G')], muestra: ['tarjan.otro', 'tarjan.cerrada', 'fin.varios'] },
				{ titulo: 'Todos en círculo', texto: 'La última flecha vuelve al primero, y la noticia pasa de uno en uno hasta él.', parametros: { ejemplo: 'circulo' }, mostrar: [buscar('A')], muestra: ['tarjan.vuelve', 'tarjan.hereda', 'tarjan.primero', 'fin.uno'] },
				{ titulo: 'Sin ciclos', texto: 'Nadie sabe volver a nadie: cada vértice cierra su propio grupo en cuanto termina.', parametros: { ejemplo: 'tareas' }, mostrar: [buscar('A')], muestra: ['tarjan.solo', 'tarjan.cerrada', 'fin.solos'] }
			],
			retos: [
				{
					titulo: 'De cuatro grupos a seis', texto: 'Quita una sola flecha del grafo de los cuatro grupos para que salgan seis. Después busca los grupos.', limite: 2,
					pista: 'Un grupo de tres se puede deshacer entero si todos volvían por la misma flecha.', solucion: [separar('E', 'A'), buscar('A')],
					logrado: ({ modelo, claves }) => claves.includes('fin.varios') && modelo.vertices.length === 8 && modelo.aristas.length === 12 && modelo.grupos.length === 6
				}
			]
		},
		error: {
			titulo: 'Sin girar las flechas',
			resumen: 'El error más repetido con Kosaraju: hacer el segundo recorrido con las flechas tal como estaban. Salen grupos que no lo son.',
			modelo: KosarajuSinGirar,
			dibujar: dibujarKosaraju,
			estados: ['activo', 'comparando', 'nuevo', 'visitado', 'descartado', 'solucion', 'borrar', 'error'],
			leyenda: { ...LEYENDA_GRUPOS, visitado: 'Terminado, en la pila', descartado: 'Lleva a otro grupo', comparando: 'La vuelta', error: 'No deberían ir juntos' },
			costes: recorrido('Se ahorra dar la vuelta a las flechas, pero el resultado no vale.'),
			memoria: 'la pila y el grupo de cada vértice.',
			reglas: [{ ...conIdaYVuelta, orientativa: true }],
			escenarios: [
				{ titulo: 'Un grupo que se lo traga todo', texto: 'Desde A se llega a los demás, pero de H no se puede volver. Aun así acaban todos juntos.', mostrar: [buscar('A')], muestra: ['error.sinGirar', 'error.mezcla'] },
				{ titulo: 'Tareas en el mismo saco', texto: 'No hay ningún ciclo, así que tendrían que salir siete grupos. Salen dos.', parametros: { ejemplo: 'tareas' }, mostrar: [buscar('A')], muestra: ['error.sinGirar', 'error.mezcla'] },
				{ titulo: 'Acertar por suerte', texto: 'Si todos van en el mismo grupo, el recorrido no tiene a dónde escaparse.', parametros: { ejemplo: 'circulo' }, mostrar: [buscar('A')], muestra: ['error.suerte'] }
			],
			retos: [
				{
					titulo: 'Que acierte de todos modos', texto: 'En el grafo de los cuatro grupos, añade una sola flecha para que este método equivocado dé un resultado correcto. Después busca los grupos.', limite: 2,
					pista: 'Si no hubiera más que un grupo, no se podría equivocar.', solucion: [unir('H', 'A'), buscar('A')],
					logrado: ({ modelo, claves }) => claves.includes('error.suerte') && modelo.vertices.length === 8 && modelo.aristas.length === 14
				}
			]
		}
	}
});
