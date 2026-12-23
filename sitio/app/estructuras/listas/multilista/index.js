import { definir, elemento, numero, opcion, texto } from '../../../nucleo/definir.js';
import { DosOrdenes, ORDEN } from './modelo.js';
import { Cruzada } from './modelo-cruzada.js';
import { dibujarPlano, dibujarColumna } from './dibujo.js';
import { dibujarCruzada } from './dibujo-cruzada.js';
import textos from './textos.js';
import guia from './guia.js';

// ---- Los mismos registros en dos órdenes -------------------------------------------

const NOMBRES = ['Ana', 'Blas', 'Carla', 'Diego', 'Elena', 'Félix', 'Gema', 'Hugo', 'Irene', 'Julio', 'Leo', 'Marta', 'Nora', 'Óscar', 'Pablo', 'Rosa', 'Sara', 'Tomás'];

const nombre = proponer => texto('nombre', 'Nombre', { patron: /^\p{L}+$/u, largo: 8, ayuda: 'escribe solo letras, sin espacios.', proponer });
const nombreNuevo = nombre((m, azar) => azar.elegir(NOMBRES));
const nombrePresente = nombre((m, azar) => (m.registros.length > 0 && azar.real() < 0.85 ? azar.elegir(m.registros).v : azar.elegir(NOMBRES)));
const edad = numero('edad', 'Edad', { min: 2, max: 110, proponer: (m, azar) => azar.entre(8, 80) });

const personas = (...pares) => pares.map(([n, e]) => ['insertar', { nombre: n, edad: e }]);
const CUATRO = personas(['Carla', 19], ['Ana', 34], ['Gema', 27], ['Diego', 52]);

const enOrden = (m, lista) => m.nodos(lista).filter(n => n.sig[lista] && ORDEN[lista](n, n.sig[lista]) >= 0);

const dosOrdenes = {
	titulo: 'Dos órdenes', resumen: 'Las mismas personas, enlazadas por nombre y también por edad.',
	modelo: DosOrdenes, dibujar: dibujarPlano,
	vistas: { plano: { titulo: 'Nombre y edad', dibujar: dibujarPlano }, columna: { titulo: 'En columna', dibujar: dibujarColumna } },
	vistaMovil: 'columna',
	estados: ['activo', 'comparando', 'nuevo', 'encontrado', 'frontera', 'borrar', 'visitado', 'error'],
	leyenda: { frontera: 'Aún sin colocar en una lista' },
	operaciones: {
		insertar: { titulo: 'Insertar', principal: true, campos: [nombreNuevo, edad], ayuda: 'Un solo nodo que entra en las dos listas.' },
		eliminar: { titulo: 'Eliminar', campos: [nombrePresente], ayuda: 'Hay que sacarlo de las dos.' },
		cambiarEdad: { titulo: 'Cambiar la edad', campos: [nombrePresente, edad], ayuda: 'Fíjate en qué lista se mueve y cuál no.' },
		listar: { titulo: 'Listar', campos: [opcion('orden', 'Orden', [['nombre', 'Por nombre'], ['edad', 'Por edad']])] },
		vaciar: { titulo: 'Vaciar' }
	},
	reglas: [
		{
			texto: 'Las dos listas pasan por los mismos registros.',
			revisar: m => {
				const [unos, otros] = [m.nodos('nombre'), m.nodos('edad')];
				const mal = [...unos.filter(n => !otros.includes(n)), ...otros.filter(n => !unos.includes(n))];
				return mal.length === 0 || mal;
			}
		},
		{
			texto: 'Una va en orden alfabético y la otra, de menor a mayor edad.',
			revisar: m => {
				const mal = [...enOrden(m, 'nombre'), ...enOrden(m, 'edad')];
				return mal.length === 0 || mal;
			}
		}
	],
	costes: [
		{ operacion: 'Insertar', mejor: '1', medio: 'n', peor: 'n', porque: 'Enganchar el nodo cambia como mucho cuatro enlaces. Lo caro es buscar el sitio, y hay que buscarlo en cada lista.' },
		{ operacion: 'Eliminar', mejor: '1', medio: 'n', peor: 'n', porque: 'Hay que saber quién va delante en cada una de las dos listas.' },
		{ operacion: 'Cambiar la edad', mejor: '1', medio: 'n', peor: 'n' },
		{ operacion: 'Listar en cualquiera de los dos órdenes', medio: 'n', peor: 'n', porque: 'No hay que ordenar nada: el orden ya está en los enlaces.' }
	],
	escenarios: [
		{ titulo: 'Entrar en dos listas', texto: 'Elena va en medio de las dos, pero entre personas distintas.', preparar: CUATRO, mostrar: personas(['Elena', 23]), muestra: ['insertar.falta', 'enganchar.enMedio', 'insertar.fin'] },
		{ titulo: 'Los mismos nodos, dos listados', texto: 'Primero por nombre y luego por edad, sin ordenar nada.', preparar: CUATRO, mostrar: [['listar', { orden: 'nombre' }], ['listar', { orden: 'edad' }]], muestra: ['listar.fin.nombre', 'listar.fin.edad'] },
		{ titulo: 'Salir de las dos', texto: 'Encontrar a Gema por nombre no dice quién va delante por edad.', preparar: CUATRO, mostrar: [['eliminar', { nombre: 'Gema' }]], muestra: ['eliminar.falta', 'anterior.es', 'eliminar.fin'] },
		{ titulo: 'Cumplir años', texto: 'Ana cambia de puesto en una lista y en la otra ni se nota.', preparar: CUATRO, mostrar: [['cambiarEdad', { nombre: 'Ana', edad: 60 }]], muestra: ['cambiar.empieza', 'cambiar.dato', 'cambiar.fin'] },
		{ titulo: 'La última y la primera', texto: 'Zoe cierra la lista por nombre y abre la lista por edad.', preparar: CUATRO, mostrar: personas(['Zoe', 6]), muestra: ['enganchar.alFinal', 'enganchar.primero'] }
	],
	retos: [
		{
			titulo: 'Solo una de las dos', texto: 'Haz que Carla sea la persona de más edad sin tocar ningún enlace de la lista por nombre.', preparar: CUATRO, limite: 1,
			pista: 'Eliminarla y volver a meterla cambiaría las dos listas.', solucion: [['cambiarEdad', { nombre: 'Carla', edad: 70 }]],
			logrado: ({ modelo, claves }) => {
				const edadDe = n => n.edad.v;
				const carla = modelo.nodos('nombre').find(n => n.v === 'Carla');
				return claves.includes('cambiar.fin') && modelo.registros.every(n => n === carla || edadDe(n) < edadDe(carla));
			}
		},
		{
			titulo: 'El mismo orden dos veces', texto: 'Inserta a dos personas de manera que las dos listas queden exactamente en el mismo orden.', preparar: personas(['Carla', 19], ['Gema', 27]), limite: 2,
			pista: 'Quien vaya antes en el abecedario tiene que ser también más joven.', solucion: personas(['Ana', 10], ['Zoe', 40]),
			logrado: ({ modelo, claves }) => claves.filter(c => c === 'insertar.fin').length === 2 && modelo.nodos('nombre').every((n, i) => n === modelo.nodos('edad')[i])
		}
	],
	casosLimite: [
		[...personas(['Ana', 30], ['ana', 12]), ['eliminar', { nombre: 'Ana' }], ['eliminar', { nombre: 'Ana' }], ['listar', { orden: 'edad' }]],
		[...personas(['Ana', 30]), ['cambiarEdad', { nombre: 'Ana', edad: 31 }], ['cambiarEdad', { nombre: 'Ana', edad: 31 }], ['cambiarEdad', { nombre: 'Zoe', edad: 31 }]],
		personas(['Marta', 20], ['Leo', 20], ['Ana', 20], ['Zoe', 20], ['Blas', 20], ['Hugo', 20], ['Rosa', 20], ['Nora', 20]),
		[...personas(['Marta', 20], ['Leo', 21], ['Ana', 22]), ['eliminar', { nombre: 'Ana' }], ['eliminar', { nombre: 'Marta' }], ['vaciar', {}], ['vaciar', {}]]
	]
};

// ---- Alumnos y asignaturas ------------------------------------------------------------

const alumno = elemento('alumno', 'Alumno', m => m.alumno.map(a => [a.id, a.v]));
const asignatura = elemento('asignatura', 'Asignatura', m => m.asignatura.map(a => [a.id, a.v]));
const nota = numero('nota', 'Nota', { min: 0, max: 10, proponer: (m, azar) => azar.entre(3, 10) });

const matriculas = (...ternas) => ternas.map(([i, j, n]) => ['apuntar', { alumno: `al${i}`, asignatura: `as${j}`, nota: n }]);
const CURSO = matriculas([0, 0, 7], [0, 2, 9], [1, 1, 5], [1, 3, 8], [2, 0, 6], [3, 1, 9], [3, 2, 4]);

const cruzada = {
	titulo: 'Alumnos y asignaturas', resumen: 'Cada nodo está en la lista de un alumno y en la de una asignatura.',
	modelo: Cruzada, dibujar: dibujarCruzada,
	estados: ['activo', 'comparando', 'nuevo', 'encontrado', 'frontera', 'borrar', 'visitado'],
	leyenda: { frontera: 'Aún sin colocar en una lista' },
	operaciones: {
		apuntar: { titulo: 'Apuntar', principal: true, campos: [alumno, asignatura, nota], ayuda: 'Un nodo que entra en dos listas.' },
		borrar: { titulo: 'Borrar', campos: [alumno, asignatura], ayuda: 'Hay que sacarlo de las dos.' },
		verAlumno: { titulo: 'Asignaturas de…', campos: [alumno], ayuda: 'Sigue su fila.' },
		verAsignatura: { titulo: 'Alumnos de…', campos: [asignatura], ayuda: 'Sigue su columna.' },
		vaciar: { titulo: 'Vaciar' }
	},
	reglas: [
		{
			texto: 'Cada nodo está en la lista de su alumno y en la de su asignatura.',
			revisar: m => {
				const [unos, otros] = [m.porFilas, m.porColumnas];
				const mal = [...unos.filter(n => !otros.includes(n)), ...otros.filter(n => !unos.includes(n))];
				return mal.length === 0 || mal;
			}
		},
		{
			texto: 'Todas las listas van en orden alfabético y sin repetidos.',
			revisar: m => {
				const mal = m.matriculas.filter(n => (n.der && n.der.asignatura <= n.asignatura) || (n.aba && n.aba.alumno <= n.alumno));
				return mal.length === 0 || mal;
			}
		}
	],
	costes: [
		{ operacion: 'Apuntar o borrar', mejor: '1', medio: 'n', peor: 'n', porque: 'Se recorre la lista del alumno y la de la asignatura, no todas.' },
		{ operacion: 'Asignaturas de un alumno', mejor: '1', medio: 'k', peor: 'k', porque: 'Tantos pasos como asignaturas tenga.' },
		{ operacion: 'Alumnos de una asignatura', mejor: '1', medio: 'k', peor: 'k', porque: 'Tantos pasos como alumnos tenga. Ir por columnas cuesta igual que ir por filas.' }
	],
	memoria: 'un nodo con dos enlaces por cada matrícula, y una cabecera por alumno y por asignatura. Los huecos no ocupan nada.',
	escenarios: [
		{ titulo: 'Apuntar a Ana en Física', texto: 'El nodo entra en la fila de Ana y en la columna de Física.', preparar: CURSO, mostrar: matriculas([0, 1, 10]), muestra: ['apuntar.nuevo', 'apuntar.falta', 'apuntar.fin'] },
		{ titulo: 'Quién está en Física', texto: 'Se baja por su columna, sin preguntar alumno por alumno.', preparar: CURSO, mostrar: [['verAsignatura', { asignatura: 'as1' }]], muestra: ['recorrer.primero', 'recorrer.fin.asignatura'] },
		{ titulo: 'Las asignaturas de Diego', texto: 'Los mismos nodos, por el otro enlace.', preparar: CURSO, mostrar: [['verAlumno', { alumno: 'al3' }]], muestra: ['recorrer.siguiente', 'recorrer.fin.alumno'] },
		{ titulo: 'Borrar una matrícula', texto: 'Diego deja Física: hay que salir de su fila y de esa columna.', preparar: CURSO, mostrar: [['borrar', { alumno: 'al3', asignatura: 'as1' }]], muestra: ['borrar.falta', 'cruzada.anteriorEs', 'borrar.fin'] },
		{ titulo: 'Ya estaba apuntada', texto: 'No se crea otro nodo: solo cambia la nota.', preparar: CURSO, mostrar: matriculas([2, 0, 10]), muestra: ['lista.esta', 'apuntar.yaEstaba'] }
	],
	retos: [
		{
			titulo: 'Cerrar Física', texto: 'Deja Física sin ningún alumno, pero que nadie pierda las demás asignaturas.', preparar: CURSO, limite: 2,
			pista: 'Mira la columna de Física: hay dos nodos.', solucion: [['borrar', { alumno: 'al1', asignatura: 'as1' }], ['borrar', { alumno: 'al3', asignatura: 'as1' }]],
			logrado: ({ modelo }) => modelo.asignatura[1].primero === null && modelo.matriculas.length === 5
		},
		{
			titulo: 'Las mismas asignaturas', texto: 'Haz que Ana y Diego tengan exactamente las mismas asignaturas, sin borrar nada.', preparar: CURSO, limite: 2,
			pista: 'A cada uno le falta una de las que tiene el otro.', solucion: matriculas([0, 1, 6], [3, 0, 7]),
			logrado: ({ modelo, operaciones }) => {
				const de = i => modelo.lista(modelo.alumno[i], 'der').map(n => n.asignatura).join();
				return operaciones.every(o => o === 'apuntar') && de(0) === de(3);
			}
		}
	],
	casosLimite: [
		[['verAlumno', { alumno: 'al0' }], ['borrar', { alumno: 'al0', asignatura: 'as0' }], ...matriculas([2, 2, 0]), ['borrar', { alumno: 'al2', asignatura: 'as2' }], ['verAsignatura', { asignatura: 'as2' }]],
		[...matriculas([1, 1, 5], [1, 1, 5], [1, 2, 1]), ['borrar', { alumno: 'al1', asignatura: 'as0' }], ['borrar', { alumno: 'al1', asignatura: 'as3' }]],
		[...Array.from({ length: 16 }, (_, k) => matriculas([(k * 5) % 4, (k * 7 + (k >> 2)) % 4, k % 11])[0]), ['verAsignatura', { asignatura: 'as3' }], ['vaciar', {}]]
	]
};

export default definir({ id: 'multilista', textos, guia, variantes: { dosOrdenes, cruzada } });
