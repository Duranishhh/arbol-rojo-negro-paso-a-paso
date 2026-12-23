import test from 'node:test';
import assert from 'node:assert/strict';
import generalizada from '../../sitio/app/estructuras/listas/lista-generalizada/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { Lapiz } from '../../sitio/app/vista/figura.js';
import { alAzar } from '../kit/bateria.js';

// ---- Referencia: arreglos dentro de arreglos, leídos con JSON --------------------------

const leer = texto => JSON.parse(texto.replace(/[a-z\d]+/gi, '"$&"').replaceAll('(', '[').replaceAll(')', ']'));
const profundidad = x => (Array.isArray(x) ? 1 + Math.max(0, ...x.map(profundidad)) : 0);
const plana = x => x.flat(Infinity);

/** Lee la estructura siguiendo los enlaces a mano, sin fiarse de lo que diga el modelo. */
function aArreglos(primero, vistos = new Set()) {
	const lista = [];
	for (let n = primero; n; n = n.sig) {
		assert.ok(!vistos.has(n), 'a un nodo se llega por dos caminos');
		vistos.add(n);
		lista.push(n.marca === 'lista' ? aArreglos(n.sub, vistos) : n.v);
	}
	return lista;
}

function hacer(...acciones) {
	const sesion = new Sesion(generalizada, { variante: 'marcada' });
	acciones.forEach(([nombre, args]) => sesion.ejecutar(nombre, args || {}));
	return { sesion, m: sesion.modelo, claves: sesion.traza.map(c => c.clave), fin: sesion.traza.at(-1) };
}

const construir = valor => ['construir', { valor }];

test('hace lo mismo que los arreglos anidados', () => {
	for (let semilla = 1; semilla <= 25; semilla++) {
		let esperada = [];
		alAzar(generalizada, 'marcada', { semilla, operaciones: 60, revisar({ modelo: m, traza }, contexto, nombre, args) {
			if (nombre === 'construir') {
				esperada = leer(args.valor);
			}
			assert.deepEqual(aArreglos(m.cabeza), esperada, contexto);
			const { datos } = traza.at(-1);
			if (nombre === 'profundidad') {
				assert.equal(m.medida.cuanto, profundidad(esperada), contexto);
				assert.equal(Number(datos.total.texto ?? datos.total), profundidad(esperada), contexto);
			}
			if (nombre === 'atomos') {
				assert.equal(m.medida.cuanto, plana(esperada).length, contexto);
			}
			if (nombre === 'aplanar') {
				assert.deepEqual(m.nodosDesde(m.plana.cabeza).map(n => n.v), plana(esperada), contexto);
			}
			assert.equal(m.pila, null, contexto);
			assert.equal(m.leyendo, null, contexto);
		} });
	}
});

test('cada nodo se visita una vez, y la pila nunca pasa de la profundidad', () => {
	for (const texto of ['()', '(a)', '((), a)', '(a, (b, (c)), (d))', '((((a))))', '((a, b), (c, (d, ())))']) {
		const nodos = hacer(construir(texto)).m.todos().length;
		for (const nombre of ['profundidad', 'atomos', 'aplanar']) {
			assert.equal(hacer(construir(texto), [nombre]).fin.cuenta.visitas || 0, nodos, `${nombre} de ${texto}`);
			const { m } = hacer(construir(texto));
			let maxima = 0;
			m.grabador = { pasos: 0, alPaso: () => { maxima = Math.max(maxima, m.pila?.length || 0); } };
			m[nombre]();
			assert.equal(maxima, profundidad(leer(texto)), `${nombre} de ${texto}`);
		}
	}
});

test('lo mal escrito se rechaza con su motivo y no cambia la lista', () => {
	const casos = {
		'a': 'mal.sinAbrir', ')': 'mal.sinAbrir', '(a, (b)': 'mal.sinCerrar', '((': 'mal.sinCerrar', '(a), b': 'mal.sobra', '(a))': 'mal.sobra', '()()': 'mal.sobra',
		'(a,, b)': 'mal.orden', '(a, )': 'mal.orden', '(, a)': 'mal.orden', '(a b)': 'mal.orden', '(a (b))': 'mal.orden', '((a) b)': 'mal.orden',
		'(((((a)))))': 'mal.honda', '(a,b,c,d,e,f,g,h,(i))': 'mal.larga'
	};
	for (const [texto, clave] of Object.entries(casos)) {
		const { m, claves } = hacer(construir('(x, (y))'), construir(texto));
		assert.deepEqual(claves, [clave], texto);
		assert.deepEqual(aArreglos(m.cabeza), ['x', ['y']], texto);
	}
});

test('el dibujo tiene los enlaces que existen en cada paso, y ninguno más', () => {
	for (const texto of ['()', '(a, (b, c), d)', '((a, b), (c, (d, ())), e)', '((((a), b), c), d)']) {
		for (const nombre of ['construir', 'profundidad', 'aplanar']) {
			const { m } = hacer(construir(texto));
			m.grabador = { pasos: 0, alPaso: clave => {
				const l = new Lapiz();
				generalizada.variantes.marcada.dibujar(l, m);
				const { piezas } = l.terminar();
				const esperados = m.todos().flatMap(n => [n.sig && `${n.id} → ${n.sig.id}`, n.sub && `${n.id} → ${n.sub.id}`]).filter(Boolean);
				const copias = m.plana ? m.nodosDesde(m.plana.cabeza) : [];
				copias.filter(n => n.sig).forEach(n => esperados.push(`plana/${n.id} → plana/${n.sig.id}`));
				const dibujados = [...piezas.values()].filter(p => p.tipo === 'arista').map(p => `${p.de} → ${p.a}`);
				assert.deepEqual(dibujados.sort(), esperados.sort(), `${nombre} ${texto}, ${clave}`);
				for (const n of m.todos()) {
					const campos = piezas.get(n.id).campos;
					assert.equal(campos[2].nulo, n.sig === null);
					assert.equal(campos[1].nulo, n.marca === 'lista' && n.sub === null);
				}
			} };
			m[nombre]({ valor: texto });
		}
	}
});

test('la respuesta de cada pregunta es la que se ve después', () => {
	const correcta = (clave, ...acciones) => {
		const cuadro = hacer(...acciones).sesion.traza.find(c => c.clave === clave && c.respuesta !== undefined);
		assert.ok(cuadro, `${clave} no pregunta nada`);
		return generalizada.textos[clave].pregunta.opciones[cuadro.respuesta];
	};
	const lista = construir('(a, (b, c), d)');
	assert.match(correcta('atomo.dentro', lista), /abajo/);
	assert.match(correcta('atomo.detras', lista), /previo/);
	assert.match(correcta('sublista.detras', construir('((a), (b))')), /previo/);
	assert.equal(correcta('prof.termina', lista, ['profundidad']), '{total}');
	assert.equal(correcta('prof.fin', construir('(a)'), ['profundidad']), '{total}');
	assert.match(correcta('atomos.baja', lista, ['atomos']), /^Nada/);
	assert.match(correcta('aplanar.baja', lista, ['aplanar']), /^Ella no/);
});

test('lo que se dice de cada sublista al volver de ella es cierto', () => {
	for (const texto of ['((), a)', '(a, (b, (c)), (d))', '((a, b), (c, (d, ())), e)', '(((), (a)), ((b, c)))']) {
		const { m } = hacer(construir(texto));
		let dichas = 0;
		m.grabador = { pasos: 0, alPaso: (clave, { nodo, total, dentro }) => {
			if (['prof.termina', 'prof.terminaVacia', 'prof.sube', 'prof.noSube'].includes(clave)) {
				dichas++;
				assert.equal(total, profundidad(aArreglos(nodo.sub)), `${clave} en ${texto}`);
			}
			if (clave === 'atomos.vuelve') {
				dichas++;
				assert.equal(dentro, plana(aArreglos(nodo.sub)).length, `${clave} en ${texto}`);
			}
		} };
		m.profundidad();
		m.atomos();
		assert.equal(dichas, 3 * m.todos().filter(n => n.marca === 'lista').length, texto);
	}
});

test('aplanar copia: la lista original conserva sus nodos', () => {
	const { m } = hacer(construir('(a, (b, ()), c)'));
	const antes = m.todos().map(n => n.id);
	m.aplanar();
	assert.deepEqual(m.todos().map(n => n.id), antes);
	assert.ok(m.nodosDesde(m.plana.cabeza).every(n => !antes.includes(n.id)));
});
