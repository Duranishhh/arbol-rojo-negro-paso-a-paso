import { Modelo } from '../../../nucleo/modelo.js';
import { PLANO, contiene, distanciaAl, escribirPunto, leerPunto, partir, dentroDe, separados } from './plano.js';

export const MAXIMO = 12;
const LETRAS = 'ABCDEFGHIJKL';

const porNombre = (p, q) => (p.v < q.v ? -1 : 1);
const otroEje = eje => (eje === 'x' ? 'y' : 'x');
const otroLado = lado => (lado === 'izq' ? 'der' : 'izq');

/** Cuántos puntos más quedan en un lado que en el otro al cortar por el que ocupa el puesto i. */
const desequilibrio = (i, total) => Math.abs(2 * i - (total - 1));

/**
 * El puesto por el que conviene cortar una lista ordenada: el del medio. Si empata
 * con los de antes, no vale, porque quedarían a su izquierda; se busca entonces el
 * más parejo de los que no empatan con el anterior.
 */
function mejorCorte(orden, eje) {
	const vale = i => i === 0 || orden[i - 1][eje] < orden[i][eje];
	const medio = Math.floor(orden.length / 2);
	if (vale(medio)) {
		return medio;
	}
	const puestos = orden.map((_, i) => i).filter(vale);
	return puestos.reduce((a, b) => (desequilibrio(b, orden.length) < desequilibrio(a, orden.length) ? b : a));
}

/**
 * Árbol k-d de puntos del plano. Cada nodo corta en dos el trozo que le toca: en
 * la raíz y en los niveles pares, por x; en los impares, por y.
 *
 * El nodo es el sitio del árbol y el punto, lo que hay en él, porque al eliminar
 * los puntos cambian de sitio. Un nodo sin punto es un hueco por rellenar, y
 * recuerda en «corte» por dónde cortaba.
 */
export class ArbolKd extends Modelo {
	crear() {
		this.raiz = null;
		this.soltar();
	}

	/** Olvida lo que solo hace falta mientras dura una operación. */
	soltar() {
		this.nuevo = null;
		this.actual = null;
		this.trozo = null;
		this.marca = null;
		this.mejor = null;
		this.radio = null;
		this.hasta = null;
		this.rect = null;
		this.apagados = [];
		this.hallados = [];
		this.sueltos = [];
	}

	// ---- Insertar -------------------------------------------------------------

	insertar({ valor }) {
		this.soltar();
		const sitio = leerPunto(valor);
		if (this.puntos().length >= MAXIMO) {
			this.paso('lleno', { maximo: MAXIMO });
			return;
		}
		const letra = this.letraLibre();
		const nuevo = { id: letra, v: letra, ...sitio };
		this.trozo = PLANO;
		if (!this.raiz) {
			this.raiz = this.nodo(nuevo);
			this.paso('insertar.raiz', { nuevo }, { nuevo: [nuevo] });
		}
		else {
			this.nuevo = nuevo;
			this.actual = this.raiz;
			this.paso('insertar.empieza', { nuevo, sitio: escribirPunto(sitio), raiz: this.raiz.p }, { nuevo: [nuevo], comparando: [this.raiz.p] });
			this.bajar(nuevo);
		}
		this.soltar();
	}

	/** Baja comparando una coordenada en cada nivel, hasta un lado sin nadie. */
	bajar(nuevo) {
		let n = this.raiz;
		for (let eje = 'x'; ; eje = otroEje(eje)) {
			if (n.p.x === nuevo.x && n.p.y === nuevo.y) {
				this.nuevo = null;
				this.paso('insertar.repetido', { punto: n.p }, { encontrado: [n.p] });
				return;
			}
			const lado = nuevo[eje] < n.p[eje] ? 'izq' : 'der';
			this.trozo = partir(this.trozo, eje, n.p[eje])[lado];
			this.contar('comparaciones');
			this.explicarBajada(nuevo, n, eje, lado);
			if (!n[lado]) {
				n[lado] = this.nodo(nuevo);
				this.nuevo = null;
				this.actual = null;
				this.contar('enlaces');
				this.paso('insertar.cuelga', { nuevo, padre: n.p, como: eje === 'x' ? 'de lado a lado, por y' : 'de arriba abajo, por x' }, { nuevo: [nuevo, `corte.${n[lado].id}`] });
				return;
			}
			n = n[lado];
			this.actual = n;
		}
	}

	explicarBajada(nuevo, n, eje, lado) {
		const empate = nuevo[eje] === n.p[eje];
		const clave = empate ? 'bajar.empate' : `bajar.${eje}${lado === 'izq' ? 'Menor' : 'Mayor'}`;
		const datos = { nodo: n.p, nuevo, a: nuevo[eje], b: n.p[eje], eje, hacia: eje === 'x' ? 'a la derecha' : 'hacia arriba', sitio: escribirPunto(nuevo), suSitio: escribirPunto(n.p) };
		this.paso(clave, datos, { nuevo: [nuevo], comparando: [n.p], activo: [`${n.id}.${lado}`] }, { respuesta: (eje === 'x' ? 0 : 2) + (lado === 'izq' ? 0 : 1) });
	}

	// ---- El más cercano -------------------------------------------------------

	cercano({ valor }) {
		this.soltar();
		if (!this.raiz) {
			this.paso('vacio');
			return;
		}
		this.marca = leerPunto(valor);
		this.paso('cerca.empieza', { sitio: escribirPunto(this.marca) });
		this.acercarse(this.raiz, 'x', PLANO);
		this.trozo = null;
		this.paso('cerca.fin', { mejor: this.mejor, radio: this.radio, medidos: this.cuenta.distancias, total: this.puntos().length }, this.marcas({ solucion: [this.mejor] }));
		this.soltar();
	}

	/** Mide el punto de n y después se asoma a sus dos lados, primero al de la marca. */
	acercarse(n, eje, trozo) {
		this.trozo = trozo;
		this.medir(n.p);
		const mitades = partir(trozo, eje, n.p[eje]);
		const primero = this.marca[eje] < n.p[eje] ? 'izq' : 'der';
		for (const lado of [primero, otroLado(primero)]) {
			// Con un punto justo en la marca no queda nada que mejorar.
			if (n[lado] && this.radio > 0 && this.mereceLaPena(n, lado, mitades[lado])) {
				this.acercarse(n[lado], otroEje(eje), mitades[lado]);
			}
		}
	}

	medir(p) {
		const distancia = Math.hypot(p.x - this.marca.x, p.y - this.marca.y);
		const antes = this.mejor;
		this.contar('distancias');
		if (antes && distancia >= this.radio) {
			this.paso('cerca.peor', { punto: p, distancia, mejor: antes, radio: this.radio }, this.marcas({ activo: [p], encontrado: [antes] }));
			return;
		}
		this.mejor = p;
		this.radio = distancia;
		const clave = distancia === 0 ? 'cerca.encima' : antes ? 'cerca.mejor' : 'cerca.primero';
		this.paso(clave, { punto: p, distancia, antes }, this.marcas({ encontrado: [p] }));
	}

	/** ¿Puede haber alguien más cerca en ese trozo? Si no, se descarta entero. */
	mereceLaPena(n, lado, trozo) {
		const hijo = n[lado].p;
		this.trozo = trozo;
		if (contiene(trozo, this.marca)) {
			if (n[otroLado(lado)]) {
				this.paso('cerca.lado', { hijo, otro: n[otroLado(lado)].p }, this.marcas({ encontrado: [this.mejor], activo: [`${n.id}.${lado}`] }));
			}
			return true;
		}
		const { distancia, punto } = distanciaAl(trozo, this.marca);
		const entra = distancia < this.radio;
		this.hasta = punto;
		if (!entra) {
			this.apagar(n[lado], trozo);
		}
		this.paso(entra ? 'cerca.entra' : 'cerca.poda', { hijo, lejos: distancia, mejor: this.mejor, radio: this.radio },
			this.marcas({ encontrado: [this.mejor], activo: entra ? [`${n.id}.${lado}`] : [] }), { respuesta: entra ? 0 : 1 });
		this.hasta = null;
		return entra;
	}

	// ---- Rectángulo -----------------------------------------------------------

	rectangulo({ x1, x2, y1, y2 }) {
		this.soltar();
		if (!this.raiz) {
			this.paso('vacio');
			return;
		}
		const r = this.rect = { x1: Math.min(x1, x2), x2: Math.max(x1, x2), y1: Math.min(y1, y2), y2: Math.max(y1, y2) };
		this.trozo = PLANO;
		this.paso('rango.empieza', { ...r, raiz: this.raiz.p });
		this.revisar(this.raiz, 'x', PLANO);
		this.trozo = null;
		const lista = [...this.hallados].sort(porNombre);
		this.paso(lista.length ? 'rango.fin' : 'rango.nadie', { lista, mirados: this.cuenta.mirados || 0, total: this.puntos().length }, this.marcas({ solucion: lista }));
		this.soltar();
	}

	/** Un trozo cae fuera, dentro o a medias. Solo a medias hay que mirar punto a punto. */
	revisar(n, eje, trozo) {
		this.trozo = trozo;
		if (separados(trozo, this.rect)) {
			this.apagar(n, trozo);
			this.paso('rango.fuera', { punto: n.p }, this.marcas({ solucion: this.hallados }), { respuesta: 0 });
			return;
		}
		if (dentroDe(trozo, this.rect)) {
			const lista = this.puntos(n).sort(porNombre);
			this.hallados.push(...lista);
			this.paso('rango.entero', { punto: n.p, lista, n: lista.length }, this.marcas({ solucion: this.hallados }), { respuesta: 1 });
			return;
		}
		const { x1, x2, y1, y2 } = this.rect;
		const cae = x1 <= n.p.x && n.p.x <= x2 && y1 <= n.p.y && n.p.y <= y2;
		this.contar('mirados');
		if (cae) {
			this.hallados.push(n.p);
		}
		const clave = `rango.${n.izq || n.der ? 'medio' : 'hoja'}${cae ? 'Si' : 'No'}`;
		this.paso(clave, { punto: n.p }, this.marcas({ solucion: this.hallados, activo: cae ? [] : [n.p] }), { respuesta: 2 });
		const mitades = partir(trozo, eje, n.p[eje]);
		for (const lado of ['izq', 'der']) {
			if (n[lado]) {
				this.revisar(n[lado], otroEje(eje), mitades[lado]);
			}
		}
	}

	// ---- Eliminar -------------------------------------------------------------

	eliminar({ punto }) {
		this.soltar();
		const lugar = this.recorrido().find(r => r.nodo.p.id === punto);
		if (!lugar) {
			this.paso('noEsta', { punto });
			return;
		}
		const { p } = lugar.nodo;
		const quien = { texto: p.v };
		if (!lugar.nodo.izq && !lugar.nodo.der) {
			this.paso('eliminar.elegido', { punto: p }, { borrar: [p] });
			this.descolgar(lugar);
			this.paso(this.raiz ? 'eliminar.hoja' : 'eliminar.ultimo', { punto: quien });
			return;
		}
		this.vaciarNodo(lugar.nodo);
		this.paso('eliminar.hueco', { punto: quien, n: this.puntos(lugar.nodo).length }, { borrar: [lugar.nodo] });
		let hueco = lugar;
		while (hueco.nodo.izq || hueco.nodo.der) {
			hueco = this.rellenar(hueco);
		}
		this.descolgar(hueco);
		this.paso('eliminar.fin', { punto: quien });
	}

	/** Rellena un hueco con el menor de su derecha. Devuelve el hueco que ese deja. */
	rellenar({ nodo, eje }) {
		if (!nodo.der) {
			nodo.der = nodo.izq;
			nodo.izq = null;
			this.contar('enlaces', 2);
			this.paso('eliminar.pasa', { eje }, { borrar: [nodo], activo: [`${nodo.id}.der`] });
		}
		const suyos = this.nodos(nodo.der);
		const debajo = this.recorrido().filter(r => suyos.includes(r.nodo));
		const mirados = this.mirarMenor(debajo[0], eje);
		const menor = mirados.reduce((a, b) => (b.nodo.p[eje] < a.nodo.p[eje] ? b : a));
		this.contar('visitas', mirados.length);
		this.paso('eliminar.busca', { eje, otro: otroEje(eje), mirados: mirados.map(r => r.nodo.p), n: mirados.length }, { borrar: [nodo], comparando: mirados.map(r => r.nodo.p) });

		const { p } = menor.nodo;
		const opciones = this.candidatos(p, debajo.map(r => r.nodo.p), eje);
		this.vaciarNodo(menor.nodo);
		nodo.p = p;
		nodo.corte = null;
		this.contar('movimientos');
		this.paso('eliminar.sube', { punto: p, eje, valor: p[eje], ...opciones?.datos }, { activo: [p, `corte.${nodo.id}`], borrar: [menor.nodo] }, opciones ? { respuesta: opciones.respuesta } : {});
		return this.recorrido().find(r => r.nodo === menor.nodo);
	}

	/** Los nodos que hay que mirar para dar con el de menor coordenada en ese eje. */
	mirarMenor(lugar, eje) {
		const lados = lugar.eje === eje ? ['izq'] : ['izq', 'der'];
		const hijos = lados.map(l => lugar.nodo[l]).filter(Boolean).map(h => this.recorrido().find(r => r.nodo === h));
		return [lugar, ...hijos.flatMap(h => this.mirarMenor(h, eje))];
	}

	/** El bueno y dos que no lo son, por orden alfabético; o nada si no hay con quién dudar. */
	candidatos(bueno, puntos, eje) {
		const malos = puntos.filter(p => p[eje] > bueno[eje]).slice(0, 2);
		if (malos.length === 0) {
			return null;
		}
		const todos = [bueno, ...malos].sort(porNombre);
		return {
			datos: Object.fromEntries(todos.map((p, i) => [`op${i}`, p])),
			respuesta: { correcta: todos.indexOf(bueno), opciones: todos.map((_, i) => `{op${i}}`) }
		};
	}

	vaciarNodo(n) {
		n.corte = { x: n.p.x, y: n.p.y };
		n.p = null;
	}

	descolgar({ padre, lado }) {
		this.contar('enlaces');
		if (padre) {
			padre[lado] = null;
		}
		else {
			this.raiz = null;
		}
	}

	// ---- Equilibrar -----------------------------------------------------------

	/** Lo rehace entero: cada trozo lo corta su punto del medio. */
	equilibrar() {
		this.soltar();
		const puntos = this.puntos();
		if (puntos.length < 3) {
			this.paso('equilibrar.nada');
			return;
		}
		const antes = this.altura();
		if (antes === Math.ceil(Math.log2(puntos.length + 1))) {
			this.paso('equilibrar.yaEsta', { cuantos: puntos.length, antes });
			return;
		}
		this.paso('equilibrar.ver', { cuantos: puntos.length, antes });
		this.raiz = null;
		this.sueltos = [...puntos].sort(porNombre);
		this.paso('equilibrar.suelta');
		let grupos = [{ puntos, padre: null, lado: null }];
		for (let eje = 'x'; grupos.length > 0; eje = otroEje(eje)) {
			const primera = !this.raiz;
			const repartidos = grupos.map(g => this.colgarDelMedio(g, eje));
			const elegidos = repartidos.map(r => r.medio);
			this.sueltos = this.sueltos.filter(p => !elegidos.includes(p));
			if (primera) {
				this.explicarRaiz(repartidos[0], puntos);
			}
			else {
				this.paso('equilibrar.nivel', { eje, lista: elegidos, n: elegidos.length }, { nuevo: elegidos });
			}
			grupos = repartidos.flatMap(({ nodo, menores, mayores }) => [
				{ puntos: menores, padre: nodo, lado: 'izq' },
				{ puntos: mayores, padre: nodo, lado: 'der' }
			]).filter(g => g.puntos.length > 0);
		}
		this.paso('equilibrar.fin', { antes, ahora: this.altura() });
	}

	colgarDelMedio({ puntos, padre, lado }, eje) {
		const orden = [...puntos].sort((p, q) => p[eje] - q[eje]);
		const i = mejorCorte(orden, eje);
		const nodo = this.nodo(orden[i]);
		if (padre) {
			padre[lado] = nodo;
		}
		else {
			this.raiz = nodo;
		}
		return { nodo, medio: orden[i], menores: orden.slice(0, i), mayores: orden.slice(i + 1) };
	}

	explicarRaiz({ medio, menores, mayores }, puntos) {
		const opciones = this.candidatosMedio(medio, puntos);
		const enMedio = menores.length === Math.floor(puntos.length / 2);
		this.paso(enMedio ? 'equilibrar.raiz' : 'equilibrar.raizEmpate',
			{ punto: medio, menores: menores.length, mayores: mayores.length, ...opciones?.datos }, { nuevo: [medio] }, opciones ? { respuesta: opciones.respuesta } : {});
	}

	/** El elegido y los dos extremos, si reparten peor; o nada si no hay con quién dudar. */
	candidatosMedio(medio, puntos) {
		const orden = [...puntos].sort((p, q) => p.x - q.x);
		const desnivel = p => desequilibrio(orden.filter(q => q.x < p.x).length, orden.length);
		const malos = [orden[0], orden.at(-1)].filter(p => desnivel(p) > desnivel(medio));
		if (malos.length === 0) {
			return null;
		}
		const todos = [medio, ...malos].sort(porNombre);
		return {
			datos: Object.fromEntries(todos.map((p, i) => [`op${i}`, p])),
			respuesta: { correcta: todos.indexOf(medio), opciones: todos.map((_, i) => `{op${i}}`) }
		};
	}

	vaciar() {
		this.crear();
		this.paso('vaciar');
	}

	// ---- Consultas ------------------------------------------------------------

	nodo(p) {
		return { id: this.id(), p, corte: null, izq: null, der: null };
	}

	letraLibre() {
		const usadas = new Set(this.puntos().map(p => p.id));
		return [...LETRAS].find(l => !usadas.has(l));
	}

	/** Todos los nodos, de arriba abajo, con su nivel y el trozo de plano que les toca. */
	recorrido(nodo = this.raiz, eje = 'x', trozo = PLANO, padre = null, lado = null, nivel = 0) {
		if (!nodo) {
			return [];
		}
		// Un hueco con un solo lado no corta nada: ese lado se queda con todo el trozo.
		const corta = nodo.p || (nodo.izq && nodo.der && nodo.corte);
		const mitades = corta ? partir(trozo, eje, corta[eje]) : { izq: trozo, der: trozo };
		return [
			{ nodo, eje, trozo, padre, lado, nivel },
			...this.recorrido(nodo.izq, otroEje(eje), mitades.izq, nodo, 'izq', nivel + 1),
			...this.recorrido(nodo.der, otroEje(eje), mitades.der, nodo, 'der', nivel + 1)
		];
	}

	nodos(n = this.raiz) {
		return n ? [n, ...this.nodos(n.izq), ...this.nodos(n.der)] : [];
	}

	puntos(n = this.raiz) {
		return this.nodos(n).filter(k => k.p).map(k => k.p);
	}

	altura(n = this.raiz) {
		return n ? 1 + Math.max(this.altura(n.izq), this.altura(n.der)) : 0;
	}

	/** Descarta un nodo con todo lo que cuelga de él. */
	apagar(n, trozo) {
		this.apagados.push({ id: n.id, trozo, piezas: this.nodos(n).flatMap(k => [k.p.id, `punto.${k.p.id}`, k.id, `corte.${k.id}`, `${k.id}.izq`, `${k.id}.der`]) });
	}

	/** Las marcas de un paso, sin olvidar lo que ya se ha descartado. */
	marcas(propias) {
		return { descartado: this.apagados.flatMap(a => a.piezas), ...propias };
	}

	describir() {
		if (!this.raiz) {
			return 'Plano vacío, sin puntos.';
		}
		const decir = n => {
			const hijos = [n.izq && `izquierda ${decir(n.izq)}`, n.der && `derecha ${decir(n.der)}`].filter(Boolean);
			return `${n.p ? `${n.p.v} en ${escribirPunto(n.p)}` : 'hueco'}${hijos.length ? ` (${hijos.join('; ')})` : ''}`;
		};
		return `Raíz ${decir(this.raiz)}.`;
	}
}

/** Los puntos que no están en el lado que les toca respecto a alguno de los de encima. */
export function malColocados(m) {
	return m.recorrido().filter(r => r.nodo.p).flatMap(({ nodo, eje }) => [
		...m.puntos(nodo.izq).filter(p => p[eje] >= nodo.p[eje]),
		...m.puntos(nodo.der).filter(p => p[eje] < nodo.p[eje])
	]);
}
