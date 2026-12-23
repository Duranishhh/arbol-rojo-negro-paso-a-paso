import { definir, numero, presente, lista } from '../../../nucleo/definir.js';
import { MoverAlFrente, Trasponer, PorFrecuencia } from './modelo.js';
import { vistasSimples, vistasConContador } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const insertar = (...valores) => valores.map(valor => ['insertar', { valor }]);
const buscar = (...valores) => valores.map(valor => ['buscar', { valor }]);
const serie = (...valores) => ['buscarVarios', { valores }];
const existentes = m => m.nodos.map(n => n.v);
const orden = m => existentes(m).join();

/** Búsquedas como las de verdad: unos pocos valores se llevan casi todas. */
function proponerBusquedas(m, azar) {
	const valores = existentes(m);
	const favoritos = valores.length > 0 ? [azar.elegir(valores), azar.elegir(valores)] : [azar.entre(1, 99)];
	return Array.from({ length: 8 }, () => (azar.real() < 0.8 || valores.length === 0 ? azar.elegir(favoritos) : azar.elegir(valores)));
}

const operaciones = {
	buscar: { titulo: 'Buscar', principal: true, campos: [presente(existentes)] },
	buscarVarios: { titulo: 'Buscar varios', campos: [lista('valores', 'Búsquedas', { maximo: 12, proponer: proponerBusquedas })], ayuda: 'Una búsqueda detrás de otra, para ver cuánto cuestan.' },
	insertar: { titulo: 'Insertar', campos: [numero()], ayuda: 'Entra por el final. Cada valor, una sola vez.', frecuencia: 7 },
	eliminar: { titulo: 'Eliminar', campos: [presente(existentes)], frecuencia: 2 },
	vaciar: { titulo: 'Vaciar' }
};

const seLlegaATodos = { texto: 'Buscar cambia el orden, pero desde la cabeza se sigue llegando a todos.', revisar: m => m.nodos.length === m.tamano };

/** Los nodos que tienen detrás a otro que debería ir delante. */
const malColocados = (m, medida) => {
	const mal = m.nodos.filter(n => n.sig && medida(n) < medida(n.sig));
	return mal.length === 0 || mal;
};

const costes = recolocar => [
	{ operacion: 'Buscar', mejor: '1', medio: 'n', peor: 'n', porque: 'Si se busca casi siempre lo mismo, de media se acerca a 1. Pero ninguna regla mejora el peor caso.' },
	{ operacion: 'Recolocar el encontrado', ...recolocar },
	{ operacion: 'Insertar', medio: 'n', peor: 'n', porque: 'Hay que comprobar que el valor no estaba.' },
	{ operacion: 'Eliminar', mejor: '1', medio: 'n', peor: 'n' }
];
const tresEnlaces = { medio: '1', peor: '1', porque: 'Son tres enlaces como mucho, porque al buscar ya se han señalado los nodos de antes.' };

// La misma lista y las mismas búsquedas en las tres variantes, para poder compararlas.
const cinco = insertar(10, 20, 30, 40, 50);
const mismaSerie = serie(50, 40, 50, 50, 40, 50, 40, 40);

export default definir({
	id: 'lista-autoorganizada',
	textos,
	guia,
	estados: ['activo', 'comparando', 'nuevo', 'encontrado', 'visitado', 'borrar'],
	comun: { operaciones },
	variantes: {
		frente: {
			titulo: 'Mover al frente',
			resumen: 'El valor encontrado pasa a ser el primero.',
			modelo: MoverAlFrente,
			dibujar: vistasSimples.fila.dibujar,
			vistas: vistasSimples,
			vistaMovil: 'columna',
			reglas: [{ texto: 'Cuanto más reciente es su última búsqueda, más adelante está un nodo.', revisar: m => malColocados(m, n => n.vista) }, seLlegaATodos],
			costes: costes(tresEnlaces),
			memoria: 'un enlace por dato. No hace falta apuntar nada más.',
			escenarios: [
				{ titulo: 'Buscar dos veces lo mismo', texto: 'La primera vez cuesta 4 comparaciones. La segunda, 1.', preparar: cinco, mostrar: buscar(40, 40), muestra: ['frente.saca', 'frente.enlaza', 'frente.cabeza', 'regla.yaEsta'] },
				{ titulo: 'Una serie de búsquedas', texto: 'Casi todas piden el 40 o el 50. Prueba la misma serie en las otras dos reglas y compara los totales.', preparar: cinco, mostrar: [mismaSerie], muestra: ['serie.frente', 'serie.yaEsta', 'serie.mejor'] },
				{ titulo: 'El caso malo: dar vueltas', texto: 'Se buscan todos por turno. En la segunda vuelta, el que toca está siempre el último.', preparar: cinco, mostrar: [serie(10, 20, 30, 40, 50, 10, 20, 30, 40, 50)], muestra: ['serie.frente', 'serie.peor'] },
				{ titulo: 'Un capricho pasajero', texto: 'El 50 se busca una sola vez, y aun así se cuela delante del 10.', preparar: cinco, mostrar: [serie(10, 10, 50, 10, 10)], muestra: ['serie.frente', 'serie.peor'] },
				{ titulo: 'El último, y uno que no está', texto: 'Los dos obligan a recorrer la lista entera.', preparar: insertar(10, 20, 30), mostrar: buscar(30, 77), muestra: ['frente.sacaUltimo', 'buscar.no'] }
			],
			retos: [
				{
					titulo: 'Ordenarla buscando', texto: 'Deja la lista como 10, 20, 30 usando solo búsquedas.', preparar: insertar(30, 20, 10), limite: 2,
					pista: 'El último que busques quedará el primero. ¿Cuál tiene que ser?', solucion: buscar(20, 10),
					logrado: ({ modelo, operaciones: hechas }) => orden(modelo) === '10,20,30' && hechas.every(o => o.startsWith('buscar'))
				},
				{
					titulo: 'Que salga cara', texto: 'Con «Buscar varios», escribe una serie en la que mover al frente gaste más que no mover nada.', preparar: insertar(10, 20, 30, 40), limite: 1,
					pista: '¿Qué valor queda el último cuando acabas de buscar a todos los demás?', solucion: [serie(10, 20, 30, 40, 10, 20, 30, 40)],
					logrado: ({ claves }) => claves.includes('serie.peor')
				}
			],
			casosLimite: [
				[['buscar', { valor: 1 }], serie(1, 2), ['eliminar', { valor: 1 }], ...insertar(5), ...buscar(5, 6), ['eliminar', { valor: 5 }]],
				[...insertar(1, 2), ...buscar(2), ['eliminar', { valor: 9 }], ['eliminar', { valor: 1 }], ...insertar(2)],
				[...insertar(1, 2, 3, 4, 5, 6, 7, 8), ['eliminar', { valor: 4 }], ['eliminar', { valor: 1 }], serie(9, 7, 9), serie(6)]
			]
		},
		trasponer: {
			titulo: 'Trasponer',
			resumen: 'El valor encontrado adelanta un puesto, y nada más.',
			modelo: Trasponer,
			dibujar: vistasSimples.fila.dibujar,
			vistas: vistasSimples,
			vistaMovil: 'columna',
			reglas: [seLlegaATodos, { texto: 'Los enlaces acaban en un nulo: nunca dan vueltas.', revisar: m => !m.cabeza || m.nodos.at(-1).sig === null || [m.nodos.at(-1)] }],
			costes: costes(tresEnlaces),
			memoria: 'un enlace por dato. No hace falta apuntar nada más.',
			escenarios: [
				{ titulo: 'Un puesto cada vez', texto: 'El 40 se cambia con el de delante, una vez por búsqueda.', preparar: cinco, mostrar: buscar(40, 40), muestra: ['trasponer.saca', 'trasponer.enlaza', 'trasponer.engancha'] },
				{ titulo: 'Una serie de búsquedas', texto: 'La misma serie que en las otras reglas. Aquí el 40 y el 50 suben despacio.', preparar: cinco, mostrar: [mismaSerie], muestra: ['serie.trasponer', 'serie.mejor'] },
				{ titulo: 'El caso malo: alternar los dos últimos', texto: 'Se cambian el puesto entre ellos una y otra vez, y ninguno sube.', preparar: cinco, mostrar: [serie(50, 40, 50, 40, 50, 40)], muestra: ['serie.trasponer', 'serie.peor'] },
				{ titulo: 'Un capricho pasajero', texto: 'El 50 se busca una sola vez y apenas molesta. Compáralo con mover al frente.', preparar: cinco, mostrar: [serie(10, 10, 50, 10, 10)], muestra: ['serie.yaEsta', 'serie.igual'] },
				{ titulo: 'Llegar a la cabeza', texto: 'El segundo se cambia con el primero: ahora quien cambia es la cabeza.', preparar: insertar(10, 20, 30), mostrar: buscar(20), muestra: ['trasponer.cabeza'] }
			],
			retos: [
				{
					titulo: 'Subir hasta arriba', texto: 'Haz que el 40 llegue a ser el primero usando solo «Buscar».', preparar: insertar(10, 20, 30, 40), limite: 3,
					pista: 'Cada búsqueda vale un puesto.', solucion: buscar(40, 40, 40),
					logrado: ({ modelo, operaciones: hechas }) => modelo.cabeza?.v === 40 && hechas.every(o => o === 'buscar')
				}
			],
			casosLimite: [
				[['buscar', { valor: 1 }], ...insertar(5), ...buscar(5, 6), ['eliminar', { valor: 5 }]],
				[...insertar(1, 2, 3), ...buscar(3, 3, 3), ['eliminar', { valor: 3 }], serie(2, 1, 8)]
			]
		},
		frecuencia: {
			titulo: 'Por frecuencia',
			resumen: 'Cada nodo cuenta sus búsquedas. Los más buscados van delante.',
			modelo: PorFrecuencia,
			dibujar: vistasConContador.fila.dibujar,
			vistas: vistasConContador,
			vistaMovil: 'columna',
			reglas: [{ texto: 'Ningún nodo tiene detrás a otro más buscado que él.', revisar: m => malColocados(m, n => n.veces) }, seLlegaATodos],
			costes: costes({ mejor: '1', medio: 'n', peor: 'n', porque: 'Los enlaces no van hacia atrás: el sitio se busca otra vez desde la cabeza.' }),
			memoria: 'un enlace y un contador por dato.',
			escenarios: [
				{ titulo: 'Adelantar o quedarse', texto: 'El 40 supera al que tiene delante. El 20, después, solo lo iguala.', preparar: [...insertar(10, 20, 30, 40), serie(10, 10, 20)], mostrar: buscar(40, 20), muestra: ['frecuencia.suma', 'frecuencia.sacaUltimo', 'frecuencia.enlaza', 'frecuencia.engancha', 'frecuencia.quieto'] },
				{ titulo: 'Una serie de búsquedas', texto: 'La misma serie que en las otras reglas.', preparar: cinco, mostrar: [mismaSerie], muestra: ['serie.adelanta', 'serie.quieto', 'serie.mejor'] },
				{ titulo: 'Le cuesta olvidar', texto: 'El 10 y el 20 se buscaron mucho en el pasado. Ahora solo interesa el 40, y tarda cinco búsquedas en llegar al principio.', preparar: [...insertar(10, 20, 30, 40), serie(10, 10, 10, 10, 20, 20, 20, 20)], mostrar: [serie(40, 40, 40, 40, 40, 40)], muestra: ['serie.adelanta', 'serie.quieto'] },
				{ titulo: 'Nuevo favorito', texto: 'Al superar a todos, el 30 llega a la cabeza de un salto.', preparar: [...insertar(10, 20, 30), serie(10, 20, 30)], mostrar: buscar(30), muestra: ['frecuencia.sacaUltimo', 'frecuencia.cabeza'] }
			],
			retos: [
				{
					titulo: 'Destronar al primero', texto: 'El 10 se ha buscado dos veces. Consigue que el 30 sea el primero usando solo «Buscar».', preparar: [...insertar(10, 20, 30), serie(10, 10)], limite: 3,
					pista: 'Igualarlo no basta.', solucion: buscar(30, 30, 30),
					logrado: ({ modelo, operaciones: hechas }) => modelo.cabeza?.v === 30 && hechas.every(o => o === 'buscar')
				}
			],
			casosLimite: [
				[['buscar', { valor: 1 }], ...insertar(5), ...buscar(5, 5, 6), ['eliminar', { valor: 5 }]],
				[...insertar(1, 2, 3), ...buscar(3, 2, 2, 1, 3, 3), serie(1, 8, 1, 1)]
			]
		}
	}
});
