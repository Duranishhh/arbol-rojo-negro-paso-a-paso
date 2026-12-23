import { Modelo } from '../../../nucleo/modelo.js';
import { CUADRO, altura, clasificar, cruce, escribirPunto, huecos, largo, leerNumeros, montadas, partirRegion, recortar } from './plano.js';

export const MAXIMO = 8;
export const MINIMO_LARGO = 10;
const LETRAS = 'ABCDEFGH';
const LADOS = ['delante', 'detras'];
const DICHO = { delante: 'delante', detras: 'detrás' };

const otroLado = lado => (lado === 'delante' ? 'detras' : 'delante');
const numeroDe = t => Number(t.v.slice(1));
const porNombre = (a, b) => a.pared.localeCompare(b.pared) || numeroDe(a) - numeroDe(b);

/**
 * Árbol BSP de paredes en el plano. Cada nodo corta su región con la recta de una
 * de sus paredes; las que cruzan esa recta se parten en dos.
 *
 * Un nodo tiene las paredes que están en su recta («tiene») y, mientras se
 * construye, las que aún no se han repartido («pendientes»).
 */
export class ArbolBsp extends Modelo {
	crear() {
		this.paredes = [];
		this.deshacerArbol();
		this.soltar();
	}

	deshacerArbol() {
		this.raiz = null;
		this.numeros = {};
	}

	/** Olvida lo que solo hace falta mientras dura una operación. */
	soltar() {
		this.actual = null;
		this.ojo = null;
		this.turno = [];
		this.pintadas = [];
		this.vista = [];
	}

	// ---- La escena ------------------------------------------------------------

	anadir({ extremos }) {
		this.soltar();
		const [x1, y1, x2, y2] = leerNumeros(extremos);
		const tramo = { p: { x: x1, y: y1 }, q: { x: x2, y: y2 } };
		if (this.paredes.length >= MAXIMO) {
			this.paso('anadir.llena', { maximo: MAXIMO });
			return;
		}
		if (largo(tramo) < MINIMO_LARGO) {
			this.paso('anadir.corta', { minimo: MINIMO_LARGO });
			return;
		}
		const igual = this.paredes.find(t => mismosExtremos(t, tramo));
		if (igual) {
			this.paso('anadir.repetida', { pared: igual }, marcar({ encontrado: [igual] }));
			return;
		}
		const debajo = this.paredes.find(t => montadas(t, tramo));
		if (debajo) {
			this.paso('anadir.montada', { pared: debajo }, marcar({ encontrado: [debajo] }));
			return;
		}
		const letra = [...LETRAS].find(l => !this.paredes.some(t => t.v === l));
		const pared = { id: letra, v: letra, pared: letra, ...tramo, recta: tramo };
		this.cambiarEscena([...this.paredes, pared].sort(porNombre), 'anadir', { pared, desde: escribirPunto(tramo.p), hasta: escribirPunto(tramo.q) }, marcar({ nuevo: [pared] }));
	}

	quitar({ pared }) {
		this.soltar();
		if (!this.paredes.some(t => t.id === pared)) {
			this.paso('quitar.noEsta', { pared });
			return;
		}
		this.cambiarEscena(this.paredes.filter(t => t.id !== pared), 'quitar', { pared }, {});
	}

	/** Un árbol hecho con otras paredes ya no vale: se tira. */
	cambiarEscena(paredes, clave, datos, marcas) {
		const habia = Boolean(this.raiz);
		this.paredes = paredes;
		this.deshacerArbol();
		this.paso(habia ? `${clave}.rehacer` : clave, datos, marcas);
	}

	vaciar() {
		this.crear();
		this.paso('vaciar');
	}

	// ---- Construir ------------------------------------------------------------

	construir({ eleccion }) {
		this.soltar();
		this.deshacerArbol();
		if (this.paredes.length === 0) {
			this.paso('sinParedes');
			return;
		}
		this.raiz = this.nodo(CUADRO);
		this.raiz.pendientes = [...this.paredes];
		if (this.paredes.length > 1) {
			this.paso('construir.empieza', { lista: this.paredes, n: this.paredes.length }, { activo: [this.raiz] });
		}
		this.repartir(this.raiz, eleccion);
		this.actual = null;
		this.paso('construir.fin', { paredes: this.paredes.length, trozos: this.trozos().length, niveles: this.niveles() });
		this.soltar();
	}

	/** Corta la región de n y reparte sus paredes; después, lo mismo a cada lado. */
	repartir(n, eleccion, padre = null, lado = null) {
		this.actual = n;
		const origen = padre && { padre: padre.tiene[0], donde: DICHO[lado] };
		if (n.pendientes.length === 1) {
			n.tiene = n.pendientes;
			n.pendientes = [];
			this.paso(origen ? 'hoja' : 'hoja.unica', { pared: n.tiene[0], ...origen }, marcar({ encontrado: n.tiene }));
			return;
		}
		this.elegirCorte(n, eleccion, origen);
		if (padre) {
			this.repartirEnteras(n);
		}
		for (const t of [...n.pendientes]) {
			this.colocar(n, t, !padre);
		}
		for (const hacia of LADOS) {
			if (n[hacia]) {
				this.repartir(n[hacia], eleccion, n, hacia);
			}
		}
	}

	elegirCorte(n, eleccion, origen) {
		const lista = [...n.pendientes];
		const menos = eleccion === 'menos';
		const partidas = new Map(lista.map(t => [t, menos ? this.cuantasParte(t, lista) : 0]));
		const corte = lista.reduce((a, b) => (partidas.get(b) < partidas.get(a) ? b : a));
		n.tiene = [corte];
		n.pendientes = lista.filter(t => t !== corte);
		n.corta = true;
		const opciones = menos ? candidatas(corte, lista.filter(t => partidas.get(t) > partidas.get(corte))) : null;
		const clave = `elegir.${menos ? 'menos' : 'primera'}${origen ? '' : 'Raiz'}`;
		this.paso(clave, { corte, lista, parte: decirPartidas(partidas.get(corte)), ...origen, ...opciones?.datos }, marcar({ activo: [corte] }, `corte.${n.id}`), opciones ? { respuesta: opciones.respuesta } : {});
	}

	cuantasParte(corte, lista) {
		const otras = lista.filter(t => t !== corte);
		this.contar('comparaciones', otras.length);
		return otras.filter(t => clasificar(corte.recta, t) === 'cruza').length;
	}

	/** Fuera de la raíz, las que quedan enteras a un lado se reparten de una vez. */
	repartirEnteras(n) {
		const corte = n.tiene[0];
		const grupos = { delante: [], detras: [], recta: [], cruza: [] };
		n.pendientes.forEach(t => grupos[clasificar(corte.recta, t)].push(t));
		const { delante, detras } = grupos;
		if (delante.length + detras.length === 0) {
			return;
		}
		this.contar('comparaciones', delante.length + detras.length);
		LADOS.forEach(lado => grupos[lado].forEach(t => this.pasar(n, t, lado)));
		const clave = delante.length === 0 ? 'enteras.detras' : detras.length === 0 ? 'enteras.delante' : 'enteras.ambos';
		this.paso(clave, { corte, delante, detras, n: delante.length + detras.length, a: delante.length, b: detras.length }, marcar({ activo: [...delante, ...detras] }));
	}

	/** Mira dónde queda un tramo respecto al corte y lo lleva a su sitio. */
	colocar(n, t, preguntar) {
		const corte = n.tiene[0];
		const donde = clasificar(corte.recta, t);
		const extra = preguntar ? { respuesta: ['delante', 'detras', 'cruza', 'recta'].indexOf(donde) } : {};
		this.contar('comparaciones');
		if (donde === 'cruza') {
			this.partir(n, t, extra);
			return;
		}
		if (donde === 'recta') {
			n.pendientes = n.pendientes.filter(k => k !== t);
			n.tiene.push(t);
		}
		else {
			this.pasar(n, t, donde);
		}
		this.paso(`colocar.${donde}`, { pared: t, corte }, marcar({ activo: [t] }), extra);
	}

	partir(n, t, extra) {
		const corte = n.tiene[0];
		const c = cruce(corte.recta, t);
		const primero = altura(corte.recta, t.p) > 0 ? 'delante' : 'detras';
		const trozos = { [primero]: { ...t, q: c }, [otroLado(primero)]: { ...t, p: c } };
		for (const lado of LADOS) {
			const numero = (this.numeros[t.pared] || 0) + 1;
			this.numeros[t.pared] = numero;
			const nombre = `${t.pared}${numero}`;
			trozos[lado] = { ...trozos[lado], id: nombre, v: nombre };
			this.hijo(n, lado).pendientes.push(trozos[lado]);
			this.hijo(n, lado).pendientes.sort(porNombre);
		}
		n.pendientes = n.pendientes.filter(k => k !== t);
		this.contar('divisiones');
		this.paso('colocar.cruza', { pared: { texto: t.v }, corte, uno: trozos.delante, otro: trozos.detras }, marcar({ nuevo: [trozos.delante, trozos.detras] }), extra);
	}

	pasar(n, t, lado) {
		const hijo = this.hijo(n, lado);
		n.pendientes = n.pendientes.filter(k => k !== t);
		hijo.pendientes = [...hijo.pendientes, t].sort(porNombre);
	}

	hijo(n, lado) {
		n[lado] ||= this.nodo(partirRegion(n.region, n.tiene[0].recta)[lado]);
		return n[lado];
	}

	// ---- Pintar ---------------------------------------------------------------

	/** De atrás hacia delante: lo que se pinta después tapa a lo de antes. */
	pintar({ valor }) {
		this.soltar();
		if (!this.raiz) {
			this.paso(this.paredes.length ? 'pintar.sinArbol' : 'sinParedes');
			return;
		}
		const [x, y] = leerNumeros(valor);
		this.ojo = { x, y };
		this.paso('pintar.empieza', { sitio: escribirPunto(this.ojo), corte: this.raiz.tiene[0] });
		this.pintarNodo(this.raiz);
		this.actual = null;
		this.turno = [];
		this.terminarPintura();
		this.soltar();
	}

	pintarNodo(n) {
		const orden = n.delante || n.detras ? this.decidirOrden(n) : ['corte'];
		for (const parte of orden) {
			if (parte === 'corte') {
				this.pintarParedes(n);
			}
			else if (n[parte]) {
				this.pintarNodo(n[parte]);
			}
		}
	}

	/** Primero el lado en el que no está el observador, luego el corte y luego su lado. */
	decidirOrden(n) {
		this.actual = n;
		this.turno = [];
		const corte = n.tiene[0];
		const d = altura(corte.recta, this.ojo);
		this.contar('comparaciones');
		const cerca = d < 0 ? 'detras' : 'delante';
		const lejos = otroLado(cerca);
		const datos = { corte, cerca: DICHO[cerca], lejos: DICHO[lejos] };
		const marcas = this.marcasDePintar({ comparando: [corte, `corte.${n.id}`] });
		if (d === 0) {
			const unLado = LADOS.filter(l => n[l]).length === 1;
			this.paso(unLado ? 'lado.rectaUno' : 'lado.recta', { ...datos, donde: DICHO[n.delante ? 'delante' : 'detras'] }, marcas);
		}
		else if (n.delante && n.detras) {
			this.paso('lado.ambos', datos, marcas, { respuesta: lejos === 'delante' ? 0 : 1 });
		}
		else {
			this.paso(n[lejos] ? 'lado.soloLejos' : 'lado.soloCerca', datos, marcas);
		}
		return [lejos, 'corte', cerca];
	}

	pintarParedes(n) {
		const lista = n.tiene;
		this.actual = n;
		this.turno = lista;
		this.contar('pintadas', lista.length);
		this.pintadas.push(...lista);
		const datos = { lista, n: lista.length };
		if (altura(lista[0].recta, this.ojo) === 0) {
			this.paso('pinta.canto', datos, this.marcasDePintar({ activo: lista }));
			return;
		}
		const { tapadas, ocultas } = this.taparCon(lista);
		const clave = ocultas.length ? 'pinta.oculta' : tapadas.length ? 'pinta.tapa' : 'pinta.libre';
		this.paso(clave, { ...datos, tapadas, ocultas, k: ocultas.length }, this.marcasDePintar({ activo: lista }));
	}

	/** Pone unas paredes en la vista y dice a cuáles de las de antes tapan. */
	taparCon(lista) {
		const nuevos = lista.flatMap(t => huecos(this.ojo, t).map(([de, a]) => ({ de, a, quien: t })));
		const tapadas = new Set();
		let vista = this.vista;
		for (const nuevo of nuevos) {
			vista = vista.flatMap(viejo => {
				if (Math.min(viejo.a, nuevo.a) - Math.max(viejo.de, nuevo.de) < 1e-7) {
					return [viejo];
				}
				tapadas.add(viejo.quien);
				return recortar([viejo.de, viejo.a], [nuevo.de, nuevo.a]).map(([de, a]) => ({ ...viejo, de, a }));
			});
		}
		this.vista = [...vista, ...nuevos];
		const siguen = new Set(vista.map(v => v.quien));
		return { tapadas: [...tapadas], ocultas: [...tapadas].filter(t => !siguen.has(t)) };
	}

	terminarPintura() {
		const vistas = this.pintadas.filter(t => this.vista.some(v => v.quien === t)).sort(porNombre);
		const clave = vistas.length === 0 ? 'pintar.nada' : vistas.length < this.pintadas.length ? 'pintar.finOcultas' : 'pintar.fin';
		const ocultas = this.pintadas.filter(t => !vistas.includes(t)).sort(porNombre);
		this.paso(clave, { orden: this.pintadas, n: this.pintadas.length, vistas, ocultas, v: vistas.length, k: ocultas.length }, marcar({ solucion: vistas }));
	}

	/** Las marcas de un paso, sin olvidar las paredes ya pintadas. */
	marcasDePintar(propias) {
		const nuevas = marcar(propias);
		return { ...marcar({ visitado: this.pintadas.filter(t => !this.turno.includes(t)) }), ...nuevas };
	}

	// ---- Consultas ------------------------------------------------------------

	nodo(region) {
		return { id: this.id(), region, corta: false, tiene: [], pendientes: [], delante: null, detras: null };
	}

	nodos(n = this.raiz) {
		return n ? [n, ...this.nodos(n.delante), ...this.nodos(n.detras)] : [];
	}

	/** Las paredes y trozos que hay en un nodo y en todo lo que cuelga de él. */
	trozos(n = this.raiz) {
		return this.nodos(n).flatMap(k => [...k.tiene, ...k.pendientes]);
	}

	niveles(n = this.raiz) {
		return n ? 1 + Math.max(this.niveles(n.delante), this.niveles(n.detras)) : 0;
	}

	describir() {
		if (this.paredes.length === 0) {
			return 'Plano vacío, sin paredes.';
		}
		const escena = `Paredes: ${this.paredes.map(t => `${t.v} de (${escribirPunto(t.p)}) a (${escribirPunto(t.q)})`).join('; ')}.`;
		return `${escena} ${this.raiz ? `Raíz ${describirNodo(this.raiz)}.` : 'Sin árbol.'}`;
	}
}

function describirNodo(n) {
	const hijos = LADOS.filter(lado => n[lado]).map(lado => `${DICHO[lado]}, ${describirNodo(n[lado])}`);
	const suyas = [...n.tiene, ...n.pendientes].map(t => t.v).join(' con ');
	return `${suyas}${hijos.length ? ` (${hijos.join('; ')})` : ''}`;
}

/** Cuántas paredes parte un corte, dicho dentro de una frase. */
function decirPartidas(n) {
	return n === 0 ? 'no parte ninguna' : n === 1 ? 'solo parte una' : `parte ${n}`;
}

const iguales = (a, b) => a.x === b.x && a.y === b.y;
const mismosExtremos = (a, b) => (iguales(a.p, b.p) && iguales(a.q, b.q)) || (iguales(a.p, b.q) && iguales(a.q, b.p));

/** Marca cada tramo en el plano y en el árbol. Lo que ya es un id se deja igual. */
function marcar(estados, otro) {
	const marcas = Object.fromEntries(Object.entries(estados).map(([estado, cosas]) => [estado, cosas.flatMap(c => (c.v ? [c, `pared.${c.id}`, `chapa.${c.id}`] : [c]))]));
	if (otro) {
		marcas.activo.push(otro);
	}
	return marcas;
}

/** La buena y hasta dos que parten más, o nada si no hay con quién dudar. */
function candidatas(buena, peores) {
	if (peores.length === 0) {
		return null;
	}
	const todas = [buena, ...peores.slice(0, 2)].sort(porNombre);
	return {
		datos: Object.fromEntries(todas.map((t, i) => [`op${i}`, t])),
		respuesta: { correcta: todas.indexOf(buena), opciones: todas.map((_, i) => `{op${i}}`) }
	};
}

/** Los tramos que no están donde dice el árbol respecto a algún corte de encima. */
export function malColocados(m) {
	return m.nodos().filter(n => n.corta).flatMap(n => {
		const { recta } = n.tiene[0];
		const fuera = (tramos, donde) => tramos.filter(t => clasificar(recta, t) !== donde);
		return [...fuera(n.tiene, 'recta'), ...fuera(m.trozos(n.delante), 'delante'), ...fuera(m.trozos(n.detras), 'detras')];
	});
}

/** Las paredes cuyos trozos no suman su largo. */
export function malPartidas(m) {
	if (!m.raiz) {
		return [];
	}
	const suma = pared => m.trozos().filter(t => t.pared === pared.v).reduce((s, t) => s + largo(t), 0);
	return m.paredes.filter(t => Math.abs(suma(t) - largo(t)) > 1e-6);
}
