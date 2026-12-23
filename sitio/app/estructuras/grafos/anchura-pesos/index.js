import { definir } from '../../../nucleo/definir.js';
import { vertice, operacionesEditar, parametrosGrafo, arrastrar, casosLimiteGrafo } from '../../_comun/grafo.js';
import { CeroUno, Dial, GRAFOS_CERO_UNO, GRAFOS_DIAL } from './modelo.js';
import { dibujarCeroUno, dibujarDial } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const PESO_MAXIMO = 5;

const recorrer = origen => ['recorrer', { origen }];
const irA = (origen, destino) => ['irA', { origen, destino }];
const unir = (de, a, peso) => ['conectar', { de, a, peso }];
const separar = (de, a) => ['desconectar', { de, a }];
const quitar = vertices => vertices.map(v => ['quitarVertice', { vertice: v }]);
const OTRO = ['agregarVertice', {}];

const operaciones = maximo => ({
	recorrer: { titulo: 'Recorrer', principal: true, campos: [vertice('origen', 'Desde')], ayuda: 'Calcula la distancia del origen a todos los demás. También puedes tocar un vértice.' },
	irA: { titulo: 'Camino', campos: [vertice('origen', 'Desde'), vertice('destino', 'Hasta', { proponer: (m, azar) => azar.elegir(m.vertices)?.id })], ayuda: 'Busca el más barato entre dos vértices y se detiene en cuanto lo tiene.' },
	...operacionesEditar({ conPeso: true, minimo: 0, maximo })
});

const porDistancia = {
	texto: 'Los vértices salen de menor a mayor distancia.',
	revisar: m => {
		const mal = m.definitivos.filter((v, i) => i > 0 && m.distancia[v] < m.distancia[m.definitivos[i - 1]]);
		return mal.length === 0 || mal;
	}
};
const sinAtajos = {
	texto: 'Las aristas de los vértices ya mirados no mejoran ninguna distancia.',
	revisar: m => {
		const mirados = m.definitivos.filter(v => v !== m.actual && v !== m.destino);
		const mal = mirados.flatMap(v => m.vecinos(v).filter(n => m.distancia[n.vertice.id] > m.distancia[v] + n.arista.peso));
		return mal.length === 0 || mal.map(n => n.arista);
	}
};
const bicolaOrdenada = {
	texto: 'La bicola está ordenada, y entre el frente y el final hay como mucho 1 de diferencia.',
	revisar: ({ bicola }) => bicola.every((f, i) => i === 0 || (f.d >= bicola[i - 1].d && f.d - bicola[0].d <= 1)) || bicola
};
const cubetasSinMezcla = {
	texto: 'Todas las fichas de una cubeta tienen la distancia que la cubeta guarda ahora.',
	revisar: m => {
		const mal = m.cubetas.flatMap((cubeta, i) => cubeta.filter(f => f.d !== m.distanciaDeCubeta(i)));
		return mal.length === 0 || mal;
	}
};

const casosLimite = [
	...casosLimiteGrafo,
	[irA('A', 'A'), recorrer('Z'), irA('A', 'Z')],
	[unir('A', 'B', 0), unir('A', 'B', 1), unir('A', 'B', 1)],
	[OTRO, OTRO, irA('A', 'H'), irA('H', 'A'), recorrer('H')],
	[...quitar(['A', 'B', 'C', 'D', 'E', 'F']), recorrer('G'), irA('G', 'G'), ...quitar(['G']), OTRO, recorrer('A')]
];

export default definir({
	id: 'anchura-pesos',
	textos,
	guia,
	estados: ['activo', 'nuevo', 'encontrado', 'frontera', 'visitado', 'descartado', 'solucion', 'borrar'],
	leyenda: { visitado: 'Definitivo', descartado: 'No aporta nada', solucion: 'Camino más corto', encontrado: 'Hemos llegado', borrar: 'Ficha vieja' },
	comun: { arrastrar, contadores: { mejoras: 'Caminos mejorados', viejas: 'Fichas viejas', avances: 'Cubetas avanzadas' }, casosLimite },
	variantes: {
		ceroUno: {
			titulo: 'Pesos 0 y 1',
			resumen: 'Basta una bicola: lo que está igual de cerca entra por el frente, y lo que está un paso más lejos, por el final.',
			modelo: CeroUno,
			dibujar: dibujarCeroUno,
			parametros: parametrosGrafo({ ejemplos: GRAFOS_CERO_UNO, dirigido: false }),
			operaciones: operaciones(1),
			reglas: [bicolaOrdenada, porDistancia, sinAtajos],
			costes: [
				{ operacion: 'Distancias a todos', medio: 'V + A', peor: 'V + A', porque: 'Entrar y salir por un extremo de la bicola cuesta siempre lo mismo. Cada arista se mira una vez, o dos si vale en ambos sentidos.' },
				{ operacion: 'Lo mismo con Dijkstra', medio: '(V + A) log V', peor: '(V + A) log V', porque: 'Con un montículo, cada ficha que entra o sale obliga a recolocar otras.' }
			],
			escenarios: [
				{ titulo: 'Pagar los menos peajes', texto: 'Cada arista de peso 1 es un peaje; las de peso 0, dibujadas a trazos, son gratis. La bicola saca siempre a quien ha pagado menos.', mostrar: [recorrer('A')], muestra: ['descubrir.frente', 'descubrir.final', 'mejora', 'noMejora', 'vieja', 'fin.todos'] },
				{ titulo: 'Un rodeo que sale gratis', texto: 'Pasar por una puerta pesa 0 y romper un muro pesa 1. Recto hay dos muros; dando toda la vuelta, ninguno.', parametros: { ejemplo: 'muros' }, mostrar: [irA('A', 'C')], muestra: ['descubrir.frente', 'llega', 'camino'] },
				{ titulo: 'Entrar no es haber terminado', texto: 'F aparece primero con 2, pero mientras espera se encuentra un camino que cuesta 1.', mostrar: [irA('A', 'F')], muestra: ['aunNo', 'mejora', 'llega'] },
				{ titulo: 'Si todas pesan 1', texto: 'Nadie entra por el frente: la bicola se comporta como una cola normal y el recorrido es el de anchura.', parametros: { ejemplo: 'unos' }, mostrar: [recorrer('A')], muestra: ['descubrir.final', 'fin.todos'] },
				{ titulo: 'Un destino inalcanzable', texto: 'La bicola se vacía sin que G haya aparecido.', parametros: { ejemplo: 'dosPartes' }, mostrar: [irA('A', 'G')], muestra: ['sinCamino'] }
			],
			retos: [
				{
					titulo: 'Un peaje menos', texto: 'De A a G hay que pagar 2 peajes. Deja gratis una sola arista, que no toque a G, para que baste con 1. Después busca el camino.', limite: 2,
					pista: 'De E a F ya se pasa gratis. Falta llegar gratis a E. Al unir dos vértices que ya lo están, cambia el peso de su arista.', solucion: [unir('C', 'E', 0), irA('A', 'G')],
					logrado: ({ modelo, claves }) => claves.includes('llega') && modelo.origen === 'A' && modelo.destino === 'G' && modelo.distancia.G === 1
						&& modelo.aristas.length === 9 && modelo.aristas.filter(e => e.peso === 1).length === 4 && modelo.aristaEntre('F', 'G')?.peso === 1
				}
			]
		},
		dial: {
			titulo: 'Con cubetas (Dial)',
			resumen: 'Para pesos enteros hasta un máximo: unas pocas cubetas, una por distancia, que se reutilizan dando vueltas.',
			modelo: Dial,
			dibujar: dibujarDial,
			parametros: parametrosGrafo({ ejemplos: GRAFOS_DIAL, dirigido: false }),
			operaciones: operaciones(PESO_MAXIMO),
			reglas: [cubetasSinMezcla, porDistancia, sinAtajos],
			costes: [
				{ operacion: 'Distancias a todos', medio: 'V + A', peor: 'V + A', porque: 'Si el peso máximo es pequeño y fijo. Además de mirar las aristas se avanza por las cubetas: como mucho tantas por vértice como valga ese peso.' },
				{ operacion: 'Lo mismo con Dijkstra', medio: '(V + A) log V', peor: '(V + A) log V', porque: 'Con un montículo, cada ficha que entra o sale obliga a recolocar otras. A cambio, le da igual lo grandes que sean los pesos.' }
			],
			escenarios: [
				{ titulo: 'Cinco cubetas para cualquier distancia', texto: 'Las distancias llegan hasta 10, pero bastan cinco cubetas: al acabar la última se vuelve a la primera.', mostrar: [recorrer('A')], muestra: ['dial.cubetas', 'dial.avanza', 'dial.vuelta', 'dial.descubrir.vuelta', 'dial.mejora', 'vieja', 'fin.todos'] },
				{ titulo: 'El camino directo no es el mejor', texto: 'De A a E hay una arista que cuesta 5. Dando un rodeo sale por 3.', parametros: { ejemplo: 'desvio' }, mostrar: [irA('A', 'E')], muestra: ['aunNo', 'dial.mejora', 'llega', 'camino'] },
				{ titulo: 'Con pesos 0 y 1 bastan dos cubetas', texto: 'El mismo grafo de los peajes: las dos cubetas hacen el trabajo de los dos lados de la bicola.', parametros: { ejemplo: 'peajes' }, mostrar: [recorrer('A')], muestra: ['dial.vuelta', 'fin.todos'] },
				{ titulo: 'Dos partes separadas', texto: 'Las cubetas se vacían y hay vértices que nunca han entrado en ninguna.', parametros: { ejemplo: 'dosPartes' }, mostrar: [recorrer('A')], muestra: ['fin.faltan'] }
			],
			retos: [
				{
					titulo: 'Una cubeta más', texto: 'De A a G la distancia es 10 y bastan cinco cubetas. Cambia un peso para que hagan falta seis sin que esa distancia cambie, y busca el camino.', limite: 2,
					pista: 'El número de cubetas depende de la arista que más pesa, aunque el camino no pase por ella.', solucion: [unir('A', 'B', 5), irA('A', 'G')],
					logrado: ({ modelo, claves }) => claves.includes('llega') && modelo.origen === 'A' && modelo.destino === 'G' && modelo.distancia.G === 10 && modelo.cubetas.length === 6 && modelo.aristas.length === 9
				}
			],
			casosLimite: [
				...casosLimite,
				[...GRAFOS_DIAL.ruta.aristas.map(([de, a]) => separar(de, a)), recorrer('A'), unir('A', 'B', 0), recorrer('B'), irA('B', 'A')]
			]
		}
	}
});
