import { definir, numero, opcion, posicion } from '../../../nucleo/definir.js';
import { Coordenadas } from './modelo.js';
import { PorFilas } from './modelo-filas.js';
import { Enlazada } from './modelo-enlazada.js';
import { dibujarCoordenadas, dibujarFilas } from './dibujo.js';
import { dibujarLasDos, dibujarApilada } from './dibujo-enlazada.js';
import textos from './textos.js';
import guia from './guia.js';

const enFila = posicion(m => m.filas - 1, 'Fila', 'fila');
const enColumna = posicion(m => m.columnas - 1, 'Columna', 'columna');

/** Una casilla al azar; la mitad de las veces, una que no sea cero. */
function proponerCasilla(m, azar) {
	const llenas = m.matriz.flatMap((datos, fila) => datos.flatMap((dato, columna) => (dato ? [{ fila, columna }] : [])));
	return llenas.length > 0 && azar.real() < 0.5 ? azar.elegir(llenas) : { fila: azar.entero(m.filas), columna: azar.entero(m.columnas) };
}

const valor = numero('valor', 'Valor', { min: -99, max: 999, proponer: (m, azar) => (azar.real() < 0.25 ? 0 : azar.entre(1, 99)) });
const cual = opcion('cual', 'Matriz', [
	['ejemplo', 'Con unos pocos valores'], ['filaVacia', 'Con una fila de ceros'], ['diagonal', 'Solo la diagonal'], ['tablero', 'La mitad ceros'], ['azar', 'Al azar'], ['ceros', 'Toda de ceros']
]);

const comun = {
	estados: ['activo', 'comparando', 'nuevo', 'encontrado', 'visitado', 'descartado', 'frontera', 'borrar'],
	parametros: {
		filas: { titulo: 'Filas', min: 3, max: 5, inicial: 4 },
		columnas: { titulo: 'Columnas', min: 4, max: 6, inicial: 6 }
	},
	operaciones: {
		leer: { titulo: 'Leer', principal: true, campos: [enFila, enColumna], proponer: proponerCasilla, ayuda: 'Prueba también con una casilla que valga cero.' },
		escribir: { titulo: 'Escribir', campos: [valor, enFila, enColumna], proponer: proponerCasilla, ayuda: 'Escribir un cero es dejar de guardarlo.', frecuencia: 9 },
		recorrerFila: { titulo: 'Recorrer una fila', campos: [enFila] },
		recorrerColumna: { titulo: 'Recorrer una columna', campos: [enColumna] },
		cargar: { titulo: 'Cargar otra', campos: [cual], ayuda: 'Guarda una matriz entera desde cero.', frecuencia: 1 }
	}
};

const leer = (fila, columna) => ['leer', { fila, columna }];
const escribir = (v, fila, columna) => ['escribir', { valor: v, fila, columna }];
const cargar = que => ['cargar', { cual: que }];

/** Lo que se lee de la memoria es, casilla por casilla, la matriz. */
const seReconstruye = {
	texto: 'Con lo guardado se puede volver a escribir la matriz entera.',
	revisar: m => m.cargando || m.leida().every((fila, f) => fila.every((v, c) => v === (m.matriz[f][c]?.v ?? 0)))
};

const extremos = [
	[cargar('ceros'), leer(1, 1), ['recorrerFila', { fila: 0 }], ['recorrerColumna', { columna: 0 }], escribir(5, 2, 2), escribir(5, 2, 2), leer(2, 2), escribir(0, 2, 2), escribir(0, 2, 2)],
	{ parametros: { filas: 5, columnas: 6 }, acciones: [cargar('tablero'), escribir(99, 0, 1), escribir(0, 4, 4), escribir(99, 4, 5), cargar('diagonal')] },
	[cargar('ejemplo'), escribir(-99, 0, 0), escribir(999, 3, 5), escribir(0, 3, 5), escribir(0, 3, 4)]
];

// ---- Coordenadas --------------------------------------------------------------------

const coordenadas = {
	titulo: 'Coordenadas', resumen: 'Una lista de tripletas: fila, columna y valor.',
	modelo: Coordenadas, dibujar: dibujarCoordenadas,
	estados: ['activo', 'comparando', 'nuevo', 'encontrado', 'visitado', 'descartado'],
	leyenda: { descartado: 'De filas anteriores' },
	operaciones: { ...comun.operaciones, trasponer: { titulo: 'Trasponer', ayuda: 'Las filas pasan a ser columnas.', frecuencia: 3 } },
	reglas: [
		{ texto: 'No se guarda ningún cero.', revisar: m => m.entradas.every(e => !e || e.dato.v !== 0) },
		{
			texto: 'Las tripletas van en orden: por fila y, dentro de cada fila, por columna.',
			revisar: m => {
				const lugares = m.entradas.filter(Boolean).map(e => e.f.v * 100 + e.c.v);
				return lugares.every((x, i) => i === 0 || lugares[i - 1] < x);
			}
		},
		seReconstruye
	],
	costes: [
		{ operacion: 'Leer una casilla', mejor: '1', medio: 'n', peor: 'n', porque: 'La «n» son los valores guardados. Partiendo por la mitad se podría encontrar antes.' },
		{ operacion: 'Escribir un valor nuevo', medio: 'n', peor: 'n', porque: 'Se pasa por las tripletas de delante y se corren las de detrás. Si no importa el orden y se sabe que no estaba, se añade al final de un salto.' },
		{ operacion: 'Recorrer una fila o una columna', medio: 'n', peor: 'n' },
		{ operacion: 'Trasponer', medio: 'n log n', peor: 'n log n', porque: 'Intercambiar es rápido. Lo que cuesta es volver a ordenar.' }
	],
	memoria: 'tres casillas por cada valor distinto de cero. Compensa si menos de la tercera parte de la matriz no es cero.',
	escenarios: [
		{ titulo: 'Guardar solo lo que no es cero', texto: 'De 24 casillas a siete tripletas, fila a fila.', mostrar: [cargar('ejemplo')], muestra: ['cargar.empieza', 'coo.fila', 'cargar.ahorra'] },
		{ titulo: 'Leer un cero', texto: 'No está guardado, y justo por eso se sabe cuánto vale.', mostrar: [leer(2, 4)], muestra: ['coo.salta', 'busca.sePasa', 'leer.cero'] },
		{ titulo: 'Un valor nuevo en medio', texto: 'Las tripletas de detrás se corren para dejarle hueco.', mostrar: [escribir(35, 1, 5)], muestra: ['coo.hueco', 'coo.entra'] },
		{ titulo: 'Escribir un cero', texto: 'Es la manera de dejar de guardar un valor.', mostrar: [escribir(0, 2, 0)], muestra: ['coo.quita', 'coo.cierra'] },
		{ titulo: 'Trasponer', texto: 'Se cruzan dos números en cada tripleta y se vuelve a ordenar.', mostrar: [['trasponer', {}]], muestra: ['trasponer.cambia', 'trasponer.ordena'] },
		{ titulo: 'Cuando no compensa', texto: 'Con la mitad de la matriz llena, las tripletas ocupan más que ella.', mostrar: [cargar('tablero')], muestra: ['cargar.noAhorra'] }
	],
	retos: [
		{
			titulo: 'Quince casillas', texto: 'Deja la memoria en 15 casillas sin cargar otra matriz.', limite: 2,
			pista: 'Cada tripleta ocupa tres. ¿Cuántas tienen que quedar?', solucion: [escribir(0, 0, 1), escribir(0, 2, 5)],
			logrado: ({ modelo, operaciones }) => modelo.ocupa.total === 15 && operaciones.every(o => o === 'escribir')
		}
	],
	casosLimite: [...extremos, [cargar('ceros'), ['trasponer', {}], cargar('diagonal'), ['trasponer', {}], ['trasponer', {}]], { parametros: { filas: 5, columnas: 6 }, acciones: [cargar('tablero'), ['trasponer', {}], leer(5, 4)] }]
};

// ---- Filas comprimidas ----------------------------------------------------------------

const filas = {
	titulo: 'Filas comprimidas', resumen: 'Tres arreglos: valores, columnas y dónde empieza cada fila.',
	modelo: PorFilas, dibujar: dibujarFilas,
	estados: ['activo', 'comparando', 'nuevo', 'encontrado', 'visitado'],
	contadores: { cambios: 'Inicios corregidos' },
	reglas: [
		{
			texto: 'El primer inicio es 0, ninguno baja y el último dice cuántos valores hay.',
			revisar: m => m.cargando || (m.inicio[0].v === 0 && m.inicio.every((d, f) => f === 0 || m.inicio[f - 1].v <= d.v) && m.inicio.at(-1).v === m.entradas.length)
		},
		{
			texto: 'Dentro de cada fila, las columnas van de menor a mayor.',
			revisar: m => {
				if (m.cargando) {
					return true;
				}
				const mal = m.matriz.flatMap((_, f) => m.entradas.slice(...m.tramoDe(f)).filter(Boolean).filter((e, i, fila) => i > 0 && fila[i - 1].c.v >= e.c.v).map(e => e.c));
				return mal.length === 0 || mal;
			}
		},
		seReconstruye
	],
	costes: [
		{ operacion: 'Leer una casilla', mejor: '1', medio: '1', peor: 'n', porque: 'Se va directo a su fila, que suele tener muy pocos valores. El peor caso es que todos estén en ella.' },
		{ operacion: 'Recorrer una fila', mejor: '1', medio: 'k', peor: 'k', porque: 'Están seguidos en la memoria: es lo que mejor se le da.' },
		{ operacion: 'Recorrer una columna', medio: 'n', peor: 'n', porque: 'Hay que mirar en todas las filas, también en las vacías.' },
		{ operacion: 'Escribir un valor nuevo', mejor: '1', medio: 'n', peor: 'n', porque: 'Se corren los valores de detrás. Además se corrige un inicio por cada fila que quede detrás, y el del final.' }
	],
	memoria: 'dos casillas por cada valor distinto de cero, y una por fila más otra para el final.',
	escenarios: [
		{ titulo: 'Comprimir las filas', texto: 'La fila se apunta una vez, no con cada valor. La fila 1 es toda de ceros.', mostrar: [cargar('filaVacia')], muestra: ['csr.primero', 'csr.siguiente', 'csr.filaVacia', 'csr.final'] },
		{ titulo: 'Ir directo a una fila', texto: 'Con dos inicios se sabe dónde están sus valores.', mostrar: [leer(2, 2)], muestra: ['csr.tramo', 'busca.esta'] },
		{ titulo: 'Un valor nuevo', texto: 'Mover lo de detrás no basta: los inicios se quedan viejos.', mostrar: [escribir(35, 1, 5)], muestra: ['csr.hueco', 'csr.entra', 'csr.sumaInicios'] },
		{ titulo: 'Leer en una fila vacía', texto: 'Dos inicios iguales, y ya está la respuesta.', preparar: [cargar('filaVacia')], mostrar: [leer(1, 3)], muestra: ['csr.tramoVacio', 'leer.cero'] },
		{ titulo: 'Recorrer una fila', texto: 'Sus valores están juntos: no se mira ni uno de más.', mostrar: [['recorrerFila', { fila: 2 }]], muestra: ['csr.tramo', 'recorrer.finFila'] },
		{ titulo: 'Recorrer una columna', texto: 'Lo que peor se le da: hay que buscar en todas las filas.', mostrar: [['recorrerColumna', { columna: 4 }]], muestra: ['columna.hay', 'columna.noHay', 'columna.fin'] }
	],
	retos: [
		{
			titulo: 'Dos inicios iguales', texto: 'Consigue que dos inicios seguidos tengan el mismo número, sin cargar otra matriz.', limite: 1,
			pista: 'Pasa cuando una fila se queda sin valores.', solucion: [escribir(0, 1, 3)],
			logrado: ({ modelo, operaciones }) => operaciones.every(o => o === 'escribir') && modelo.inicio.some((d, f) => f > 0 && modelo.inicio[f - 1].v === d.v)
		},
		{
			titulo: 'El peor sitio', texto: 'Escribe un valor nuevo que obligue a mover todos los que ya hay.', limite: 1,
			pista: 'Tiene que ir delante de todos.', solucion: [escribir(5, 0, 0)],
			logrado: ({ modelo, pasos }) => pasos.some(p => p.clave === 'csr.hueco' && Number(p.datos.cuantos.texto) === modelo.total - 1)
		}
	],
	casosLimite: extremos
};

// ---- Listas cruzadas --------------------------------------------------------------------

const enlazada = {
	titulo: 'Listas cruzadas', resumen: 'Un nodo por valor, enlazado por su fila y por su columna.',
	modelo: Enlazada, dibujar: dibujarLasDos,
	vistas: { dos: { titulo: 'Matriz al lado', dibujar: dibujarLasDos }, apilada: { titulo: 'Matriz encima', dibujar: dibujarApilada } },
	vistaMovil: 'apilada',
	estados: ['activo', 'comparando', 'nuevo', 'encontrado', 'visitado', 'frontera', 'borrar'],
	leyenda: { frontera: 'Aún sin colocar en su columna' },
	reglas: [
		{
			texto: 'Cada nodo está en la lista de su fila y en la de su columna.',
			revisar: m => {
				const [unos, otros] = [m.porFilas, m.porColumnas];
				const mal = [...unos.filter(n => !otros.includes(n)), ...otros.filter(n => !unos.includes(n))];
				return mal.length === 0 || mal;
			}
		},
		{
			texto: 'Hacia la derecha, las columnas crecen; hacia abajo, crecen las filas.',
			revisar: m => {
				const mal = m.nodos.filter(n => (n.der && n.der.columna <= n.columna) || (n.aba && n.aba.fila <= n.fila));
				return mal.length === 0 || mal;
			}
		},
		{ texto: 'No se guarda ningún cero.', revisar: m => m.nodos.every(n => n.v !== 0) }
	],
	costes: [
		{ operacion: 'Leer una casilla', mejor: '1', medio: '1', peor: 'n', porque: 'Solo se pasa por los nodos de su fila, que suelen ser muy pocos.' },
		{ operacion: 'Escribir un valor nuevo', mejor: '1', medio: '1', peor: 'n', porque: 'Se buscan los vecinos en su fila y en su columna, que suelen tener pocos nodos. Enganchar son cuatro enlaces como mucho, y no se mueve nada.' },
		{ operacion: 'Recorrer una fila o una columna', mejor: '1', medio: 'k', peor: 'k', porque: 'Cuesta lo mismo en las dos direcciones.' }
	],
	memoria: 'cinco casillas por cada valor (fila, columna, valor y dos enlaces), y una cabecera por fila y por columna.',
	escenarios: [
		{ titulo: 'Entrar en dos listas', texto: 'El 35 tiene vecinos en su fila y en su columna: cuatro enlaces.', mostrar: [escribir(35, 2, 4)], muestra: ['enl.nuevo', 'enl.faltaColumna', 'enl.fin'] },
		{ titulo: 'Leer un cero', texto: 'Se avanza por la fila hasta pasarse de la columna.', mostrar: [leer(2, 3)], muestra: ['busca.antes', 'busca.sePasa', 'leer.cero'] },
		{ titulo: 'Recorrer una columna', texto: 'Aquí cuesta lo mismo que recorrer una fila.', mostrar: [['recorrerColumna', { columna: 4 }]], muestra: ['enl.recorrePrimero', 'enl.recorreFin'] },
		{ titulo: 'Escribir un cero', texto: 'El nodo tiene que salir de sus dos listas.', mostrar: [escribir(0, 0, 4)], muestra: ['enl.quitar', 'enl.quitaUltimo', 'enl.sigueEnColumna', 'enl.libera'] },
		{ titulo: 'Montarla entera', texto: 'Cada nodo se engancha detrás del último de su fila y debajo del último de su columna.', mostrar: [cargar('ejemplo')], muestra: ['enl.fila'] }
	],
	retos: [
		{
			titulo: 'Dos enlaces nulos', texto: 'Escribe un valor nuevo cuyo nodo se quede con los dos enlaces nulos.', limite: 1,
			pista: 'No puede tener a nadie a su derecha ni debajo.', solucion: [escribir(60, 3, 5)],
			logrado: ({ pasos }) => pasos.some(p => p.clave === 'enl.fin') && !pasos.some(p => p.clave === 'enl.suSiguiente')
		}
	],
	casosLimite: extremos
};

export default definir({ id: 'matriz-dispersa', textos, guia, comun, variantes: { coordenadas, filas, enlazada } });
