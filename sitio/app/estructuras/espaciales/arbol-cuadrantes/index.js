import { definir, elemento, numero, opcion, texto } from '../../../nucleo/definir.js';
import { CuadrantesPuntos, MAXIMO, NIVEL_TOPE } from './modelo.js';
import { CuadrantesImagen, PIXELES, escribirPixel } from './modelo-imagen.js';
import { LADO, escribirPunto } from './plano.js';
import { dibujarAmbos, dibujarSoloArbol, dibujarSoloPlano } from './dibujo.js';
import { dibujarImagenYArbol, dibujarSoloArbolImagen, dibujarSoloImagen } from './dibujo-imagen.js';
import textos from './textos.js';
import guia from './guia.js';

const sinCulpables = lista => lista.length === 0 || lista;

// ---- Puntos ---------------------------------------------------------------------

/** Un sitio al azar, a ser posible lejos de los puntos que ya están. */
function sitioLibre(m, azar) {
	const sitios = Array.from({ length: 8 }, () => ({ x: azar.entre(2, LADO - 3), y: azar.entre(2, LADO - 3) }));
	const holgura = p => Math.min(16, ...m.puntos().map(q => Math.hypot(p.x - q.x, p.y - q.y)));
	return escribirPunto(sitios.reduce((a, b) => (holgura(b) > holgura(a) ? b : a)));
}

const punto = texto('valor', 'Punto (x, y)', {
	largo: 9, patron: /^([0-5]?\d|6[0-3])[\s,;]+([0-5]?\d|6[0-3])$/, proponer: sitioLibre, ayuda: `escribe dos números de 0 a ${LADO - 1}, como 40, 12.`
});

const lado = (nombre, titulo, desde, hasta) => numero(nombre, titulo, { min: 0, max: LADO, proponer: (_, azar) => azar.entre(desde, hasta) });

const insertar = (...puntos) => puntos.map(([x, y]) => ['insertar', { valor: escribirPunto({ x, y }) }]);

const REPARTIDOS = [[12, 50], [44, 37], [26, 21], [54, 57], [50, 9], [9, 10], [36, 44]];
const PEGADOS = [[45, 41], [12, 48], [20, 14]];

const puntos = {
	titulo: 'De puntos',
	resumen: 'Cada cuadro admite unos pocos puntos. Si llega uno de más, se parte en cuatro.',
	modelo: CuadrantesPuntos,
	dibujar: dibujarAmbos,
	vistas: {
		ambos: { titulo: 'Plano y árbol', dibujar: dibujarAmbos },
		plano: { titulo: 'Solo el plano', dibujar: dibujarSoloPlano },
		arbol: { titulo: 'Solo el árbol', dibujar: dibujarSoloArbol }
	},
	vistaMovil: 'plano',
	estados: ['activo', 'comparando', 'nuevo', 'encontrado', 'borrar', 'descartado', 'solucion'],
	contadores: { mirados: 'Puntos mirados' },
	parametros: { capacidad: { titulo: 'Puntos por cuadro', min: 1, max: 4, inicial: 1 } },
	memoria: 'un nodo por cuadro. Cada vez que se parte uno aparecen cuatro, y muchos quedan vacíos.',
	costes: [
		{ operacion: 'Insertar o buscar', medio: 'log n', peor: 'n', porque: 'Con los puntos repartidos, cada nivel descarta tres cuartas partes del plano. Si están todos amontonados en un cuadro del tamaño mínimo, hay que mirarlos uno a uno.' },
		{ operacion: 'Puntos de un rectángulo', medio: '√n', peor: 'n', porque: 'Solo dan trabajo los cuadros que cruza el borde del rectángulo. A eso se suma listar los puntos que haya dentro.' },
		{ operacion: 'Eliminar', medio: 'log n', peor: 'n' }
	],
	operaciones: {
		insertar: { titulo: 'Insertar', principal: true, campos: [punto] },
		rectangulo: {
			titulo: 'Rectángulo', ayuda: 'Los puntos que caen dentro de un rectángulo',
			campos: [lado('x1', 'x desde', 0, 28), lado('x2', 'x hasta', 36, LADO), lado('y1', 'y desde', 0, 28), lado('y2', 'y hasta', 36, LADO)]
		},
		eliminar: { titulo: 'Eliminar', frecuencia: 7, campos: [elemento('punto', 'Punto', m => m.puntos().map(p => [p.id, `${p.v} (${escribirPunto(p)})`]).sort())] },
		vaciar: { titulo: 'Vaciar' }
	},
	reglas: [
		{
			texto: 'Ningún cuadro guarda más puntos de los que admite, salvo que ya sea del tamaño mínimo.',
			revisar: m => sinCulpables(m.hojas().filter(h => h.puntos.length > m.capacidad && h.nivel < NIVEL_TOPE))
		},
		{
			texto: 'Un cuadro solo está partido si sus puntos no caben juntos.',
			revisar: m => sinCulpables(m.nodos().filter(n => n.hijos && m.puntos(n).length <= m.capacidad))
		}
	],
	escenarios: [
		{
			titulo: 'Un punto de más', texto: 'Aquí cabe un punto por cuadro. Al llegar el segundo, el cuadro se parte en cuatro.',
			preparar: insertar(...REPARTIDOS.slice(0, 6)), mostrar: insertar(REPARTIDOS[6]), muestra: ['bajar', 'noCabe', 'partir']
		},
		{
			titulo: 'Dos puntos muy juntos', texto: 'Hay solo cuatro puntos, y aun así el árbol se hace muy hondo en un sitio.',
			preparar: insertar(...PEGADOS), mostrar: insertar([42, 44]), muestra: ['partir.juntos', 'partir']
		},
		{
			titulo: 'Quitar un punto y fundir', texto: 'Sin uno de los dos vecinos, las divisiones que los separaban sobran y se deshacen una detrás de otra.',
			preparar: insertar(...PEGADOS, [42, 44]), mostrar: [['eliminar', { punto: 'D' }]], muestra: ['eliminar.sale', 'fundir', 'fundir.otra', 'fundir.no']
		},
		{
			titulo: 'Los puntos de un rectángulo', texto: 'Los cuadros que quedan fuera se descartan enteros y los que caben se aceptan enteros.',
			preparar: insertar(...REPARTIDOS, [60, 42], [21, 60]), mostrar: [['rectangulo', { x1: 5, x2: 64, y1: 32, y2: 64 }]], muestra: ['rango.fuera', 'rango.entero', 'rango.medio', 'rango.hojaSi']
		},
		{
			titulo: 'Justo en la línea', texto: 'El punto cae en el borde entre dos cuadros. Hace falta una norma para saber de quién es.',
			preparar: insertar([14, 46], [50, 15]), mostrar: insertar([32, 44]), muestra: ['bajar.linea']
		},
		{
			titulo: 'Tres puntos por cuadro', texto: 'Los mismos siete puntos del primer ejemplo, con más sitio en cada cuadro: casi no hay que partir.',
			parametros: { capacidad: 3 }, preparar: insertar(...REPARTIDOS.slice(0, 6)), mostrar: insertar(REPARTIDOS[6]), muestra: ['entra.caben']
		}
	],
	retos: [
		{
			titulo: 'Cuatro divisiones de golpe', texto: 'Con un solo punto, provoca al menos cuatro divisiones seguidas.', preparar: insertar([20, 40]), limite: 1,
			pista: 'Lo que cuenta es la distancia al punto que ya está. Prueba muy cerca de él.',
			solucion: insertar([22, 43]), logrado: ({ claves }) => claves.filter(c => c.startsWith('partir')).length >= 4
		},
		{
			titulo: 'Tan solo un cuadro', texto: 'Elimina los puntos que hagan falta para que el plano se quede sin divisiones.', preparar: insertar([10, 10], [55, 12], [40, 50]), limite: 2,
			pista: 'Aquí cabe un punto por cuadro.', solucion: [['eliminar', { punto: 'A' }], ['eliminar', { punto: 'B' }]],
			logrado: ({ modelo }) => !modelo.raiz.hijos && modelo.puntos().length === 1
		}
	],
	casosLimite: [
		[['rectangulo', { x1: 0, x2: 9, y1: 0, y2: 9 }], ...insertar([10, 10], [10, 10]), ['rectangulo', { x1: 0, x2: LADO, y1: 0, y2: LADO }], ['rectangulo', { x1: 12, x2: 20, y1: 0, y2: 30 }], ['eliminar', { punto: 'A' }], ['eliminar', { punto: 'A' }]],
		// Dos puntos pegados: se llega al tamaño mínimo sin separarlos.
		[...insertar([10, 10], [11, 11], [11, 10], [32, 10], [10, 32], [63, 63], [0, 0]), ['eliminar', { punto: 'A' }], ['eliminar', { punto: 'B' }], ['eliminar', { punto: 'C' }]],
		insertar(...Array.from({ length: MAXIMO + 1 }, (_, i) => [(i * 23) % 61, (i * 37) % 59])),
		{ parametros: { capacidad: 4 }, acciones: [...insertar([10, 10], [11, 11], [10, 11], [11, 10], [12, 12], [40, 40]), ['eliminar', { punto: 'E' }], ['eliminar', { punto: 'F' }]] }
	]
};

// ---- Imagen -----------------------------------------------------------------------

const pixel = texto('valor', 'Fila, columna', {
	largo: 4, patron: /^[1-8][\s,;]+[1-8]$/, proponer: (_, azar) => escribirPixel(azar.entero(PIXELES), azar.entero(PIXELES)),
	ayuda: `escribe la fila y la columna, de 1 a ${PIXELES}, como 3, 5.`
});

const pintar = (...pixeles) => pixeles.map(valor => ['pintar', { valor }]);
const comprimir = dibujo => ['comprimir', { dibujo }];

const region = {
	titulo: 'De imagen',
	resumen: 'Un dibujo de tinta y papel en blanco: las zonas de un solo color se guardan en un solo cuadro.',
	modelo: CuadrantesImagen,
	dibujar: dibujarImagenYArbol,
	vistas: {
		ambos: { titulo: 'Dibujo y árbol', dibujar: dibujarImagenYArbol },
		imagen: { titulo: 'Solo el dibujo', dibujar: dibujarSoloImagen },
		arbol: { titulo: 'Solo el árbol', dibujar: dibujarSoloArbolImagen }
	},
	vistaMovil: 'imagen',
	estados: ['activo', 'comparando', 'nuevo', 'frontera', 'solucion'],
	leyenda: { frontera: 'Mezcla colores: falta partirlo' },
	contadores: { sumas: 'Cuadros sumados' },
	memoria: 'un nodo por cuadro. Con zonas lisas grandes, muchos menos que píxeles; en el peor dibujo, un tercio más.',
	costes: [
		{ operacion: 'Comprimir', medio: 'n', peor: 'n', porque: 'Aquí n son los píxeles. Basta con leer cada uno una vez si el color de un cuadro se deduce del de sus cuatro partes. Volver a leerlos en cada nivel costaría n log n.' },
		{ operacion: 'Cambiar un píxel', medio: 'log n', peor: 'log n', porque: 'Se parte o se funde, como mucho, una vez por nivel.' },
		{ operacion: 'Contar la tinta', mejor: '1', medio: '√n', peor: 'n', porque: 'Se suma un número por cuadro. Los cuadros pequeños solo aparecen en los bordes de las figuras.' }
	],
	operaciones: {
		pintar: { titulo: 'Cambiar un píxel', principal: true, ayuda: 'Le da la vuelta a su color. Al tocarlo en el dibujo, su sitio pasa a la barra', campos: [pixel] },
		comprimir: {
			titulo: 'Comprimir un dibujo', ayuda: 'Carga un dibujo y construye su árbol',
			campos: [opcion('dibujo', 'Dibujo', [['barco', 'Barco'], ['corazon', 'Corazón'], ['casa', 'Casa'], ['ajedrez', 'Tablero de ajedrez']])]
		},
		contarTinta: { titulo: 'Contar la tinta', ayuda: 'Cuántos píxeles tienen tinta', frecuencia: 2 },
		vaciar: { titulo: 'Dejar en blanco' }
	},
	reglas: [
		{ texto: 'Un cuadro sin partir es todo de un color.', revisar: m => sinCulpables(m.hojas().filter(h => h.tinta === null || m.colorDe(h.f, h.c, h.lado) !== h.tinta)) },
		{ texto: 'Nunca hay cuatro hermanos sin partir del mismo color.', revisar: m => sinCulpables(m.nodos().filter(n => n.hijos?.every(h => !h.hijos && h.tinta !== null && h.tinta === n.hijos[0].tinta))) }
	],
	escenarios: [
		{ titulo: 'Un barco en dieciséis cuadros', texto: 'La vela y el cielo son lisos y no hay que partirlos. El casco pide más detalle.', mostrar: [comprimir('barco')], muestra: ['comprimir.raiz', 'comprimir.parte', 'comprimir.pixeles', 'comprimir.fin'] },
		{ titulo: 'Un píxel en medio de la vela', texto: 'Para cambiar un solo píxel de un cuadro liso hay que partirlo hasta dejarlo solo.', preparar: [comprimir('barco')], mostrar: pintar('2, 7'), muestra: ['pintar.liso', 'pintar.parte', 'pintar.cambia', 'pintar.queda'] },
		{ titulo: 'Tapar el agujero', texto: 'Al devolverle su color, los cuadros se funden de cuatro en cuatro hasta que la vela vuelve a ser uno solo.', preparar: [comprimir('barco'), ...pintar('2, 7')], mostrar: pintar('2, 7'), muestra: ['pintar.suelto', 'pintar.funde', 'pintar.queda'] },
		{ titulo: 'El peor dibujo posible', texto: 'En un tablero de ajedrez no hay dos vecinos iguales: comprimirlo sale peor que no hacer nada.', mostrar: [comprimir('ajedrez')], muestra: ['comprimir.peor'] },
		{ titulo: 'Contar la tinta', texto: 'Un cuadro grande aporta de golpe todos sus píxeles.', preparar: [comprimir('barco')], mostrar: [['contarTinta', {}]], muestra: ['tinta.tamano', 'tinta.pixeles', 'tinta.fin'] }
	],
	retos: [
		{
			titulo: 'Quitar las manchas', texto: 'Hay dos píxeles que sobran. Haz que todo el dibujo quepa en un solo cuadro.', preparar: pintar('3, 2', '6, 7'), limite: 2,
			pista: 'Al cambiar un píxel, su color se da la vuelta.', solucion: pintar('3, 2', '6, 7'), logrado: ({ modelo }) => !modelo.raiz.hijos
		},
		{
			titulo: 'Dos píxeles muy caros', texto: 'Empiezas con todo en blanco. Con solo dos píxeles, haz que se necesiten dieciséis cuadros para guardar el dibujo.', limite: 2,
			pista: 'Cuanto más separados estén, menos divisiones comparten.', solucion: pintar('1, 1', '8, 8'), logrado: ({ modelo }) => modelo.hojas().length >= 16
		}
	],
	casosLimite: [
		[['contarTinta', {}], ...pintar('1, 1', '1, 1', '8, 8'), ['contarTinta', {}]],
		// Cuatro píxeles que acaban formando un cuadro de 2 por 2.
		[...pintar('1, 1', '1, 2', '2, 1', '2, 2'), comprimir('corazon'), comprimir('casa'), ['vaciar', {}]]
	]
};

export default definir({ id: 'arbol-cuadrantes', textos, guia, variantes: { puntos, region } });
