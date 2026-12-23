import { Modelo } from '../../../nucleo/modelo.js';

export const MAXIMO = 4;
export const MINIMO = 2;
export const TOPE = 14;
export const PLANO = { ancho: 20, alto: 14 };

// ---- Cuentas con rectángulos { x1, y1, x2, y2 }. El área se mide en cuadros. ----------

export const area = r => (r.x2 - r.x1) * (r.y2 - r.y1);
export const unir = (...rs) => ({
	x1: Math.min(...rs.map(r => r.x1)), y1: Math.min(...rs.map(r => r.y1)),
	x2: Math.max(...rs.map(r => r.x2)), y2: Math.max(...rs.map(r => r.y2))
});
export const iguales = (a, b) => a.x1 === b.x1 && a.y1 === b.y1 && a.x2 === b.x2 && a.y2 === b.y2;
export const abarca = (a, b) => iguales(unir(a, b), a);
/** También vale tocarse por un borde. */
export const seTocan = (a, b) => a.x1 <= b.x2 && b.x1 <= a.x2 && a.y1 <= b.y2 && b.y1 <= a.y2;
/** Cuántos cuadros crecería un rectángulo para abarcar a otro. */
const crecer = (a, b) => area(unir(a, b)) - area(a);

/** El rectángulo de una entrada: ella misma, o la caja de su nodo. */
export const cajaDe = entrada => entrada.caja ?? entrada;
export const cajasDe = nodo => nodo.entradas.map(cajaDe);

const nombre = nodo => ({ texto: nodo.caja ? nodo.caja.v : 'la raíz', id: nodo.caja ? nodo.caja.id : nodo.id });
const enLista = cosas => ({ texto: cosas.map(c => c.v).join(', ').replace(/, ([^,]+)$/, ' y $1') });

/**
 * Árbol R, con las reglas de Guttman. Las hojas guardan rectángulos; los demás
 * nodos, otros nodos. Cada nodo menos la raíz tiene su caja, la más pequeña que
 * abarca todo lo que lleva dentro. La altura de una hoja es 0.
 */
export class ArbolR extends Modelo {
	crear() {
		this.raiz = this.nodo(0, []);
		// Lo que ahora mismo no cuelga del árbol: el recién llegado o los que esperan.
		this.fuera = [];
		this.recoger();
	}

	/** Quita del dibujo lo que solo hace falta durante una operación. */
	recoger() {
		this.zona = null;
		// Cuántos cuadros crecería cada caja, por su id, y cómo quedaría la elegida.
		this.crecen = null;
		this.tanteo = null;
		// Los dos grupos en los que se está repartiendo un nodo.
		this.grupos = null;
	}

	nodo(altura, entradas) {
		return { id: this.id(), altura, entradas, caja: null };
	}

	// ---- Insertar -------------------------------------------------------------------------

	insertar({ izquierda, derecha, abajo, arriba }) {
		const lados = this.ordenar(izquierda, derecha, abajo, arriba);
		if (this.rectangulos().length >= TOPE) {
			this.paso('lleno', { tope: TOPE });
			return;
		}
		if (area(lados) === 0) {
			this.paso('insertar.plano');
			return;
		}
		const igual = this.rectangulos().find(r => iguales(r, lados));
		if (igual) {
			this.paso('insertar.repetido', { igual }, { encontrado: [igual] });
			return;
		}
		const letra = this.letraLibre();
		const nuevo = { id: letra, v: letra, ...lados };
		this.fuera = [nuevo];
		this.paso('insertar.llega', { nuevo, ancho: lados.x2 - lados.x1, alto: lados.y2 - lados.y1 }, { nuevo: [nuevo] });
		this.colocar(nuevo, 0);
	}

	ordenar(a, b, c, d) {
		return { x1: Math.min(a, b), x2: Math.max(a, b), y1: Math.min(c, d), y2: Math.max(c, d) };
	}

	/** Mete una entrada en un nodo de esa altura y arregla lo que quede por encima. */
	colocar(entrada, altura) {
		const camino = [];
		let nodo = this.raiz;
		while (nodo.altura > altura) {
			this.contar('visitas');
			camino.push(nodo);
			// Mientras se elimina, la raíz puede quedarse un momento con una sola caja.
			nodo = nodo.entradas.length > 1 ? this.elegir(nodo, cajaDe(entrada)) : nodo.entradas[0];
		}
		this.recoger();
		this.fuera = this.fuera.filter(e => e !== entrada);
		nodo.entradas.push(entrada);
		this.contar('visitas');
		const cabe = nodo.entradas.length <= MAXIMO;
		const datos = { entrada: cajaDe(entrada), nodo: nombre(nodo), hay: nodo.entradas.length - 1, maximo: MAXIMO };
		const clave = datos.hay === 0 ? 'colocar.primero' : cabe ? 'colocar.cabe' : 'colocar.noCabe';
		this.paso(clave, datos, { nuevo: [cajaDe(entrada)], [cabe ? 'activo' : 'error']: [nodo, nodo.caja] });
		this.subir(nodo, camino, cajaDe(entrada));
	}

	/** Baja a la caja que menos crece; si empatan, a la más pequeña. */
	elegir(nodo, caja) {
		const opciones = nodo.entradas.map(hijo => ({ hijo, crece: crecer(hijo.caja, caja), area: area(hijo.caja) }));
		const menos = Math.min(...opciones.map(o => o.crece));
		const empatadas = opciones.filter(o => o.crece === menos);
		const menorArea = Math.min(...empatadas.map(o => o.area));
		const elegida = empatadas.find(o => o.area === menorArea).hijo;
		this.contar('calculos', opciones.length);
		this.crecen = Object.fromEntries(opciones.map(o => [o.hijo.caja.id, o.crece]));
		this.tanteo = unir(elegida.caja, caja);

		const clave = empatadas.length === 1 ? 'elegir.menos' : empatadas.filter(o => o.area === menorArea).length === 1 ? 'elegir.empate' : 'elegir.igual';
		const crecen = opciones.map(o => `${o.hijo.caja.v}, ${o.crece}`).join('; ');
		this.paso(clave, { entrada: caja, elegida: elegida.caja, crecen, menos }, { nuevo: [caja], activo: [elegida.caja] },
			clave === 'elegir.menos' ? { respuesta: { correcta: nodo.entradas.indexOf(elegida), opciones: cajasDe(nodo).map(c => c.v) } } : {});
		return elegida;
	}

	/** De abajo arriba: divide lo que rebosa y estira las cajas que se han quedado cortas. */
	subir(nodo, camino, entrada) {
		let cambios = 0;
		for (;;) {
			const padre = camino.pop() ?? null;
			if (nodo.entradas.length > MAXIMO) {
				this.dividir(nodo, padre);
				cambios++;
			}
			else if (this.ajustar(nodo)) {
				this.paso('ajustar.crece', { caja: nodo.caja, entrada }, { activo: [nodo.caja] });
				cambios++;
			}
			if (!padre) {
				break;
			}
			nodo = padre;
		}
		if (cambios === 0 && this.raiz.altura > 0) {
			this.paso('ajustar.nada', { entrada }, { encontrado: [entrada] });
		}
	}

	/** Deja la caja de un nodo justa. Devuelve si ha cambiado. */
	ajustar(nodo) {
		if (!nodo.caja) {
			return false;
		}
		const justa = unir(...cajasDe(nodo));
		if (iguales(nodo.caja, justa)) {
			return false;
		}
		Object.assign(nodo.caja, justa);
		return true;
	}

	// ---- Dividir un nodo ------------------------------------------------------------------

	/** División cuadrática: dos semillas y un reparto. El padre recibe un nodo más. */
	dividir(nodo, padre) {
		this.contar('divisiones');
		const [uno, otro] = this.repartir(nodo);
		this.recoger();
		// Los nombres se eligen antes de mover nada, con todas las cajas a la vista.
		const libres = this.nombresLibres();
		const nuevo = this.nodo(nodo.altura, otro.entradas);
		nodo.caja ??= this.cajaVacia(libres.shift());
		nuevo.caja = this.cajaVacia(libres.shift());
		nodo.entradas = uno.entradas;
		this.ajustar(nodo);
		this.ajustar(nuevo);
		const datos = { uno: nodo.caja, otro: nuevo.caja, deUno: enLista(cajasDe(nodo)), deOtro: enLista(cajasDe(nuevo)) };
		const marcas = { activo: [nodo.caja], nuevo: [nuevo.caja] };
		if (!padre) {
			this.raiz = this.nodo(nodo.altura + 1, [nodo, nuevo]);
			this.paso('dividir.raiz', datos, marcas);
			return;
		}
		padre.entradas.splice(padre.entradas.indexOf(nodo) + 1, 0, nuevo);
		if (padre.entradas.length > MAXIMO) {
			this.paso('dividir.rebosa', { ...datos, padre: nombre(padre), maximo: MAXIMO }, { ...marcas, error: [padre] });
			return;
		}
		this.paso('dividir.hecho', datos, marcas);
	}

	repartir(nodo) {
		const quedan = [...nodo.entradas];
		const [a, b] = this.semillas(quedan);
		const grupos = this.grupos;
		quedan.splice(quedan.indexOf(a), 1);
		quedan.splice(quedan.indexOf(b), 1);
		while (quedan.length > 0) {
			// Con lo que queda, ¿hay un grupo que lo necesita todo para llegar al mínimo?
			const corto = grupos.find(g => g.entradas.length + quedan.length === MINIMO);
			if (corto) {
				const [ultima] = quedan;
				this.apuntar(corto, ...quedan.splice(0));
				this.paso('dividir.minimo', { entrada: cajaDe(ultima), semilla: corto.semilla, minimo: MINIMO }, { activo: [cajaDe(ultima)] });
				return grupos;
			}
			this.apuntarLaMasClara(quedan, grupos);
		}
		return grupos;
	}

	/** Las dos entradas a las que más les sobra: el área de su caja común menos las de las dos. */
	semillas(entradas) {
		const parejas = entradas.flatMap((a, i) => entradas.slice(i + 1).map(b => {
			const junta = unir(cajaDe(a), cajaDe(b));
			return { a, b, junta, sobra: area(junta) - area(cajaDe(a)) - area(cajaDe(b)) };
		}));
		this.contar('calculos', parejas.length);
		const peor = parejas.reduce((mejor, p) => (p.sobra > mejor.sobra ? p : mejor));
		const { a, b, junta, sobra } = peor;
		this.grupos = [a, b].map(e => ({ semilla: cajaDe(e), entradas: [e], caja: { ...unir(cajaDe(e)) } }));
		this.tanteo = junta;
		this.paso(sobra > 0 ? 'dividir.semillas' : 'dividir.semillasPegadas', { a: cajaDe(a), b: cajaDe(b), sobra }, { activo: [cajaDe(a), cajaDe(b)] }, this.preguntarPareja(parejas, peor));
		this.tanteo = null;
		return [a, b];
	}

	/** Tres parejas para elegir: la buena, la que menos vacío deja y una intermedia. */
	preguntarPareja(parejas, buena) {
		const otras = parejas.filter(p => p.sobra < buena.sobra).sort((p, q) => q.sobra - p.sobra);
		if (buena.sobra <= 0 || otras.length < 2) {
			return {};
		}
		const rotulo = p => `${cajaDe(p.a).v} y ${cajaDe(p.b).v}`;
		const opciones = [buena, otras[Math.floor((otras.length - 1) / 2)], otras.at(-1)].map(rotulo).sort();
		return { respuesta: { correcta: opciones.indexOf(rotulo(buena)), opciones } };
	}

	/** Reparte primero a quien más cambia de un grupo al otro. */
	apuntarLaMasClara(quedan, grupos) {
		const cuentas = quedan.map(entrada => ({ entrada, crece: grupos.map(g => crecer(g.caja, cajaDe(entrada))) }));
		this.contar('calculos', 2 * cuentas.length);
		const diferencia = c => Math.abs(c.crece[0] - c.crece[1]);
		const clara = cuentas.reduce((mejor, c) => (diferencia(c) > diferencia(mejor) ? c : mejor));
		const [enA, enB] = clara.crece;
		const { va, motivo } = enA === enB ? this.desempatar(grupos) : { va: enA < enB ? 0 : 1 };
		quedan.splice(quedan.indexOf(clara.entrada), 1);
		this.apuntar(grupos[va], clara.entrada);

		const entrada = cajaDe(clara.entrada);
		const datos = { entrada, a: grupos[0].semilla, b: grupos[1].semilla, enA, enB, semilla: grupos[va].semilla, motivo };
		const clave = enA === enB ? 'dividir.empate' : cuentas.length > 1 ? 'dividir.siguiente' : 'dividir.ultima';
		this.paso(clave, datos, { activo: [entrada] }, enA === enB ? {} : { respuesta: va });
	}

	desempatar(grupos) {
		const [a, b] = grupos.map(g => area(g.caja));
		if (a !== b) {
			return { va: a < b ? 0 : 1, motivo: 'que ocupa menos' };
		}
		const [c, d] = grupos.map(g => g.entradas.length);
		return c !== d ? { va: c < d ? 0 : 1, motivo: 'que tiene menos' } : { va: 0, motivo: 'por elegir uno' };
	}

	apuntar(grupo, ...entradas) {
		grupo.entradas.push(...entradas);
		Object.assign(grupo.caja, unir(...grupo.entradas.map(cajaDe)));
	}

	// ---- Buscar ---------------------------------------------------------------------------

	buscar({ desdeX, hastaX, desdeY, hastaY }) {
		if (this.vacio()) {
			return;
		}
		this.zona = this.ordenar(desdeX, hastaX, desdeY, hastaY);
		this.paso('buscar.zona', {}, { activo: [this.raiz] });
		const vistos = { encontrado: [], frontera: [], descartado: [], visitado: [] };
		this.mirar(this.raiz, vistos);
		const { encontrado, visitado } = vistos;
		const datos = { cuales: enLista(encontrado), cuantos: encontrado.length, abiertos: visitado.length, nodos: this.nodos().length };
		this.paso(encontrado.length > 0 ? 'buscar.fin' : 'buscar.nada', datos, { encontrado, descartado: vistos.descartado });
		this.recoger();
	}

	mirar(nodo, vistos) {
		const cajas = cajasDe(nodo);
		const tocan = nodo.entradas.filter(e => seTocan(cajaDe(e), this.zona));
		this.contar('visitas');
		this.contar('comparaciones', cajas.length);
		vistos.frontera = vistos.frontera.filter(c => c !== nodo.caja);
		vistos.descartado.push(...nodo.entradas.filter(e => !tocan.includes(e)).flatMap(e => this.todoLoDe(e)));
		const datos = { nodo: nombre(nodo), cuales: enLista(tocan.map(cajaDe)) };
		const marcas = () => ({ ...vistos, activo: [nodo, nodo.caja] });
		vistos.visitado.push(nodo);
		if (nodo.altura === 0) {
			vistos.encontrado.push(...tocan);
			if (tocan.length > 0) {
				this.paso('buscar.salen', datos, marcas());
			}
			else if (nodo.caja) {
				this.paso('buscar.hueco', datos, marcas());
			}
			return;
		}
		vistos.frontera.push(...tocan.map(cajaDe));
		const cuantas = Math.min(tocan.length, 2);
		this.paso(['buscar.ninguna', 'buscar.una', 'buscar.varias'][cuantas], datos, marcas(), { respuesta: cuantas });
		tocan.forEach(hijo => this.mirar(hijo, vistos));
	}

	/** Una entrada con todo lo que cuelga de ella: cajas y rectángulos. */
	todoLoDe(entrada) {
		return [cajaDe(entrada), ...(entrada.entradas ?? []).flatMap(e => this.todoLoDe(e))];
	}

	vacio() {
		const nada = this.raiz.entradas.length === 0;
		if (nada) {
			this.paso('vacio');
		}
		return nada;
	}

	// ---- Eliminar -------------------------------------------------------------------------

	eliminar({ cual }) {
		if (this.vacio()) {
			return;
		}
		const rect = this.rectangulos().find(r => r.id === cual);
		if (!rect) {
			this.paso('eliminar.noHay', { cual });
			return;
		}
		const camino = this.hallar(this.raiz, rect);
		const hoja = camino.at(-1);
		this.paso('eliminar.esta', { rect, nodo: nombre(hoja) }, { borrar: [rect], activo: [hoja, hoja.caja] });
		hoja.entradas = hoja.entradas.filter(r => r !== rect);
		this.encoger(camino, { texto: rect.v });
		this.reinsertar();
		if (this.raiz.altura > 0 && this.raiz.entradas.length === 1) {
			const [hijo] = this.raiz.entradas;
			const antes = { texto: hijo.caja.v };
			hijo.caja = null;
			this.raiz = hijo;
			this.paso('eliminar.bajaNivel', { caja: antes }, { activo: [hijo] });
		}
	}

	/**
	 * Baja por todas las cajas que lo abarcan entero, hasta dar con su hoja.
	 * Es seguro que está en este nodo mientras no haya habido que elegir entre varias.
	 */
	hallar(nodo, rect, seguro = true) {
		this.contar('visitas');
		if (nodo.altura === 0) {
			if (nodo.entradas.includes(rect)) {
				return [nodo];
			}
			this.paso('hallar.noEsta', { rect, nodo: nombre(nodo) }, { borrar: [rect], activo: [nodo, nodo.caja] });
			return null;
		}
		const posibles = nodo.entradas.filter(e => abarca(e.caja, rect));
		const clave = ['hallar.ninguna', seguro ? 'hallar.una' : 'hallar.siEsta', 'hallar.varias'][Math.min(posibles.length, 2)];
		this.paso(clave, { rect, nodo: nombre(nodo), cuales: enLista(posibles.map(cajaDe)) }, { borrar: [rect], frontera: posibles.map(cajaDe), activo: [nodo] });
		for (const hijo of posibles) {
			const camino = this.hallar(hijo, rect, seguro && posibles.length === 1);
			if (camino) {
				return [nodo, ...camino];
			}
		}
		return null;
	}

	/** De la hoja a la raíz: deshace los nodos que se quedan cortos y ciñe los demás. */
	encoger(camino, rect) {
		const hoja = camino.at(-1);
		this.contarSalida(hoja, rect);
		for (let i = camino.length - 1; i > 0; i--) {
			const [nodo, padre] = [camino[i], camino[i - 1]];
			if (nodo.entradas.length < MINIMO) {
				this.deshacer(nodo, padre);
			}
			else if (this.ajustar(nodo)) {
				this.paso('encoger.si', { caja: nodo.caja }, { activo: [nodo.caja] }, nodo === hoja ? { respuesta: 0 } : {});
			}
			else if (nodo === hoja) {
				this.paso('encoger.no', { caja: nodo.caja, rect }, { activo: [nodo.caja] }, { respuesta: 1 });
			}
		}
	}

	contarSalida(hoja, rect) {
		const datos = { rect, nodo: nombre(hoja), quedan: hoja.entradas.length, minimo: MINIMO };
		if (hoja === this.raiz) {
			this.paso(hoja.entradas.length > 0 ? 'quitar.raiz' : 'quitar.ultimo', datos, { activo: [hoja] });
			return;
		}
		const corto = hoja.entradas.length < MINIMO;
		this.paso(corto ? 'quitar.corto' : 'quitar.basta', { ...datos, queda: enLista(hoja.entradas) }, { activo: [hoja, hoja.caja] }, { respuesta: corto ? 1 : 0 });
	}

	/** El nodo desaparece y lo que le quedaba espera a volver a entrar. */
	deshacer(nodo, padre) {
		padre.entradas = padre.entradas.filter(e => e !== nodo);
		// Delante, porque lo de más arriba tiene que volver a entrar antes.
		this.fuera.unshift(...nodo.entradas);
		this.contar('deshechos');
		const [queda] = nodo.entradas.map(cajaDe);
		const corto = padre !== this.raiz && padre.entradas.length < MINIMO;
		this.paso(corto ? 'deshacer.sigue' : 'deshacer', { nodo: { texto: nodo.caja.v }, padre: nombre(padre), queda }, { frontera: this.fuera.map(cajaDe), ...(corto ? { activo: [padre] } : {}) });
	}

	/** Un nodo entero cuelga a la altura que tenía; un rectángulo, de una hoja. */
	reinsertar() {
		for (const entrada of [...this.fuera]) {
			this.contar('reinserciones');
			this.paso(entrada.caja ? 'reinsertar.nodo' : 'reinsertar.rect', { entrada: cajaDe(entrada) }, { activo: [cajaDe(entrada)] });
			this.colocar(entrada, entrada.caja ? entrada.altura + 1 : 0);
		}
	}

	vaciar() {
		this.crear();
		this.paso('vaciar');
	}

	// ---- Lo que hay -----------------------------------------------------------------------

	/** Todos los nodos, también los que esperan fuera, de arriba abajo. */
	nodos() {
		const bajar = n => [n, ...(n.altura > 0 ? n.entradas.flatMap(bajar) : [])];
		return [this.raiz, ...this.fuera.filter(e => e.caja)].flatMap(bajar);
	}

	rectangulos() {
		return [...this.nodos().filter(n => n.altura === 0).flatMap(n => n.entradas), ...this.fuera.filter(e => !e.caja)];
	}

	letraLibre() {
		const usadas = new Set(this.rectangulos().map(r => r.id));
		// Sin la I ni la O, que se confunden con números.
		return [...'ABCDEFGHJKLMNPQRSTUVWXYZ'].find(l => !usadas.has(l));
	}

	/** Los nombres de caja que no se están usando: R1, R2... */
	nombresLibres() {
		const cajas = this.nodos().filter(n => n.caja).map(n => n.caja.v);
		return Array.from({ length: cajas.length + 2 }, (_, k) => `R${k + 1}`).filter(v => !cajas.includes(v));
	}

	cajaVacia(v) {
		return { id: this.id('c'), v, x1: 0, y1: 0, x2: 0, y2: 0 };
	}

	describir() {
		const contar = n => `${n.caja?.v ?? 'raíz'} (${n.entradas.map(e => (n.altura > 0 ? contar(e) : e.v)).join(', ')})`;
		const espera = this.fuera.length > 0 ? ` Por colocar: ${this.fuera.map(e => cajaDe(e).v).join(', ')}.` : '';
		return (this.raiz.entradas.length > 0 ? `Árbol R: ${contar(this.raiz)}.` : 'Árbol R vacío.') + espera;
	}
}
