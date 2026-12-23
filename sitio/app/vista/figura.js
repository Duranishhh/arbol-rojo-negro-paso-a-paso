// El lápiz con el que cada estructura se dibuja.
//
// dibujar(l, modelo) describe el estado completo en cada paso; nunca anima. Si
// una pieza tiene el mismo id en dos pasos seguidos y ha cambiado de sitio, el
// motor la mueve. Por eso los ids salen de los nodos y datos del modelo.
//
// Todas las piezas se sitúan por su centro.

import { mostrar } from '../nucleo/textos.js';
import {
	CELDA, NODO, NIVEL, FICHA_ALTO, CAMPO_DATO, CAMPO_ENLACE, HUECO_LISTA, medir, anchoNodo
} from './medidas.js';
import { colocarArbol } from './disposicion.js';

/** Lo que cabe a lo ancho en un móvil sin que el dibujo se quede pequeño. */
const ANCHO_ESTRECHO = 440;

export class Lapiz {
	/** @param {Map<string, string>} estados id → activo, comparando, nuevo... */
	constructor(estados = new Map(), prefijo = '', estrecho = false) {
		this.estados = estados;
		// Pantalla estrecha: las filas largas se parten.
		this.estrecho = estrecho;
		// En qué renglón cae cada nodo de una lista partida, para que los punteros no tapen los enlaces que bajan.
		this.partidas = new Map();
		this.prefijo = prefijo;
		this.piezas = new Map();
	}

	// ---- Piezas sueltas -------------------------------------------------------

	poner(tipo, id, props) {
		const clave = this.claveDe(id);
		if (this.piezas.has(clave)) {
			throw new Error(`Dos piezas con el mismo id en la figura: ${clave}`);
		}
		const pieza = { tipo, clave, id: String(id), ...props };
		pieza.estado = props.estado ?? this.estados.get(String(id).split('/').pop());
		this.piezas.set(clave, pieza);
		return pieza;
	}

	/** Los ids que empiezan por / son absolutos: sirven para enlazar grupos. */
	claveDe(id) {
		return String(id).startsWith('/') ? String(id).slice(1) : this.prefijo + id;
	}

	/**
	 * Nodo de árbol o vértice.
	 * tono: normal, rojo, negro, doble, tenue, tinta, vacio.
	 * insignia: texto pequeño abajo a la derecha (altura, equilibrio...). Con
	 * insigniaEn se elige otra esquina ('abajo-izq', 'arriba-der', 'arriba-izq').
	 * pie: texto debajo (distancia, prioridad...). doble: contorno doble (fin de palabra).
	 */
	nodo(id, x, y, { texto = '', tono = 'normal', forma = 'circulo', w, h, insignia, insigniaEn, insigniaGrande, pie, doble, estado, desde } = {}) {
		const t = texto === null ? '' : mostrar(texto);
		const ancho = w ?? (forma === 'punto' ? 14 : anchoNodo(t));
		return this.poner('nodo', id, {
			x, y, w: ancho, h: h ?? (forma === 'punto' ? 14 : NODO), texto: t, tono, forma, insignia: aTexto(insignia), insigniaEn, insigniaGrande, pie: aTexto(pie), doble, estado, desde
		});
	}

	/** Hueco de memoria con posición fija. Los valores se ponen encima con valor(). */
	casilla(id, x, y, { w = CELDA, h = CELDA, indice, ladoIndice = 'abajo', tono = 'normal', texto, esquina, lados = 'todos', estado, mono } = {}) {
		return this.poner('casilla', id, { x, y, w, h, indice: aTexto(indice), ladoIndice, tono, texto: aTexto(texto), esquina: aTexto(esquina), lados, estado, mono });
	}

	/** Un dato del modelo, que puede viajar de una casilla a otra. */
	valor(dato, x, y, { w = CELDA - 10, h = CELDA - 10, tono = 'normal', texto, estado, insignia, forma, clave, exacto = false } = {}) {
		const t = texto ?? mostrar(dato.v);
		// Con clave, el mismo dato se dibuja otra vez en otro sitio y comparte su marca.
		return this.poner('valor', clave ?? dato.id, {
			x, y, w: exacto ? w : Math.max(w, Math.ceil(medir(t) + 12)), h, texto: String(t), tono, estado: estado ?? this.estados.get(dato.id), forma, insignia: aTexto(insignia), desde: dato.desde
		});
	}

	/**
	 * Nodo con campos, como los de una lista.
	 * campos: [{ nombre, texto | dato, enlace: true, nulo: true, w, grande }]
	 */
	ficha(id, x, y, { campos, h = FICHA_ALTO, tono = 'normal', estado, desde, pie, insignia, insigniaEn, insigniaGrande } = {}) {
		let ancho = 0;
		const listos = campos.map(c => {
			const texto = c.dato ? mostrar(c.dato.v) : c.texto === undefined ? '' : mostrar(c.texto);
			const w = c.w ?? (c.enlace ? CAMPO_ENLACE : Math.max(CAMPO_DATO, Math.ceil(medir(texto) + 20)));
			const campo = { nombre: c.nombre, texto, w, dx: ancho + w / 2, enlace: Boolean(c.enlace), nulo: Boolean(c.nulo), grande: c.grande ?? c.nombre === 'dato' };
			ancho += w;
			return campo;
		});
		listos.forEach(c => { c.dx -= ancho / 2; });
		return this.poner('ficha', id, { x, y, w: ancho, h, campos: listos, tono, estado, desde, pie: aTexto(pie), insignia: aTexto(insignia), insigniaEn, insigniaGrande });
	}

	/**
	 * Enlace entre dos piezas. El id debe salir de su origen ('n3.sig'), para que
	 * al cambiar de destino la flecha gire en vez de desaparecer.
	 *
	 * puerto, puertoFin: nombre de un campo de ficha, 'arriba', 'abajo', 'izq',
	 * 'der', 'centro' o { dx, dy }. Sin puerto, de borde a borde.
	 * ruta: recta, arco (curva positiva o negativa), lazo, o por fuera: bajo,
	 * sobre, izq, der (con desvio para alejarla).
	 */
	arista(id, de, a, { puerto, puertoFin, flecha = true, ruta = 'recta', curva = 0, desvio = 0, peso, tono = 'normal', trazo = 'solido', estado } = {}) {
		return this.poner('arista', id, {
			de: this.claveDe(de), a: this.claveDe(a), puerto, puertoFin, flecha, ruta, curva, desvio, peso: aTexto(peso), tono, trazo, estado
		});
	}

	/** Fin de un enlace: la barra de «nulo». */
	nulo(id, x, y, { texto = '', forma = 'barra', tono, estado } = {}) {
		return this.poner('nulo', id, { x, y, w: forma === 'hoja' ? 16 : 12, h: 16, texto, forma, tono, estado });
	}

	/**
	 * Puntero con nombre (cabeza, cima, actual, i...). Se coloca solo junto a su
	 * destino y se aparta si ya hay otro en el mismo lado.
	 * fijo: pertenece a la estructura; si no, es una variable de la operación.
	 */
	puntero(nombre, a, { lado, fijo = false, texto, estado } = {}) {
		if (a === null || a === undefined) {
			return null;
		}
		return this.poner('puntero', `puntero:${nombre}`, {
			x: 0, y: 0, a: this.claveDe(a), lado: lado ?? (fijo ? 'arriba' : 'abajo'), automatico: lado === undefined, fijo, texto: texto ?? nombre,
			w: Math.ceil(medir(texto ?? nombre, 13) + 18), h: 22, estado
		});
	}

	/** Texto suelto. clase: nota, titulo, dato, mono, fuerte. ancla: medio, inicio, fin. */
	rotulo(id, x, y, texto, { clase = 'nota', ancla = 'medio', estado } = {}) {
		const t = mostrar(texto);
		const tamano = clase === 'titulo' ? 14 : clase === 'dato' || clase === 'fuerte' ? 16 : 13;
		return this.poner('rotulo', id, { x, y, w: medir(t, tamano), h: tamano * 1.4, texto: t, clase, ancla, estado });
	}

	/** Corchete que abarca un tramo, con su nombre. */
	tramo(id, x1, x2, y, texto = '', { lado = 'arriba', ancla = 'medio', estado, tono = 'normal' } = {}) {
		return this.poner('tramo', id, { x: (x1 + x2) / 2, y, w: Math.abs(x2 - x1), h: 10, texto: mostrar(texto), lado, ancla, estado, tono });
	}

	/** Marca invisible a la que puede apuntar un puntero o un enlace. */
	ancla(id, x, y, w = 0, h = 0) {
		return this.poner('ancla', id, { x, y, w, h });
	}

	/** Sitio reservado: no se ve, pero cuenta para que el encuadre no salte. */
	reserva(id, x, y, w, h) {
		return this.poner('ancla', id, { x, y, w, h, cuenta: true });
	}

	/** Rectángulo de fondo: regiones del plano, bloques, páginas. */
	region(id, x, y, w, h, { tono = 'normal', texto, estado, trazo = 'solido' } = {}) {
		return this.poner('region', id, { x, y, w, h, tono, texto: aTexto(texto), estado, trazo });
	}

	/** Segmento recto entre dos puntos. */
	linea(id, x1, y1, x2, y2, { tono = 'normal', trazo = 'solido', estado, flecha = false } = {}) {
		return this.poner('linea', id, { x: x1, y: y1, x2, y2, w: 0, h: 0, tono, trazo, estado, flecha });
	}

	/** Circunferencia o arco de fondo. */
	circulo(id, x, y, r, { tono = 'normal', trazo = 'solido', estado } = {}) {
		return this.poner('circulo', id, { x, y, w: r * 2, h: r * 2, tono, trazo, estado });
	}

	/** Barra vertical apoyada en y, para comparar tamaños. */
	barra(dato, x, y, { w = 34, alto, tono = 'normal', texto, estado } = {}) {
		return this.poner('barra', dato.id, { x, y: y - alto / 2, w, h: alto, tono, texto: texto ?? mostrar(dato.v), estado, desde: dato.desde });
	}

	/** Sector de un anillo. Ángulos en grados, desde arriba y en sentido horario. */
	sector(id, cx, cy, r1, r2, desde, hasta, { indice, tono = 'normal', estado } = {}) {
		const medio = ((desde + hasta) / 2 - 90) * Math.PI / 180;
		const r = (r1 + r2) / 2;
		return this.poner('sector', id, {
			x: cx + r * Math.cos(medio), y: cy + r * Math.sin(medio), w: r2 - r1, h: r2 - r1, cx, cy, r1, r2, a1: desde, a2: hasta, indice: aTexto(indice), tono, estado
		});
	}

	// ---- Grupos ---------------------------------------------------------------

	/**
	 * Dibuja una zona aparte (la pila auxiliar, la tabla de distancias, la misma
	 * estructura vista como arreglo) y la coloca junto a lo que ya hay. Con
	 * donde: 'aqui' se queda en las coordenadas en que se dibuja, y con
	 * mismosIds sus datos pueden viajar desde fuera del grupo y hacia fuera.
	 */
	grupo(nombre, titulo, dibujar, { donde = 'abajo', separacion = 44, alinear = 'centro', mismosIds = false } = {}) {
		const hijo = new Lapiz(this.estados, mismosIds ? this.prefijo : `${this.prefijo}${nombre}/`, this.estrecho);
		dibujar(hijo);
		if (hijo.piezas.size === 0 && !titulo) {
			return null;
		}
		const caja = hijo.limites() || { x1: 0, y1: 0, x2: 80, y2: 20 };
		if (titulo) {
			hijo.rotulo(mismosIds ? `${nombre}.titulo` : 'titulo', caja.x1, caja.y1 - 20, titulo, { clase: 'titulo', ancla: 'inicio' });
			caja.y1 -= 30;
			caja.x2 = Math.max(caja.x2, caja.x1 + medir(titulo, 14));
		}
		const aqui = this.limites();
		let dx = 0;
		let dy = 0;
		if (aqui && donde !== 'aqui') {
			if (donde === 'abajo' || donde === 'arriba') {
				dy = donde === 'abajo' ? aqui.y2 + separacion - caja.y1 : aqui.y1 - separacion - caja.y2;
				dx = alinear === 'inicio' ? aqui.x1 - caja.x1 : (aqui.x1 + aqui.x2 - caja.x1 - caja.x2) / 2;
			}
			else {
				dx = donde === 'derecha' ? aqui.x2 + separacion - caja.x1 : aqui.x1 - separacion - caja.x2;
				dy = alinear === 'inicio' ? aqui.y1 - caja.y1 : (aqui.y1 + aqui.y2 - caja.y1 - caja.y2) / 2;
			}
		}
		for (const pieza of hijo.piezas.values()) {
			if (this.piezas.has(pieza.clave)) {
				throw new Error(`Dos piezas con el mismo id en la figura: ${pieza.clave}`);
			}
			desplazar(pieza, dx, dy);
			this.piezas.set(pieza.clave, pieza);
		}
		return { x1: caja.x1 + dx, y1: caja.y1 + dy, x2: caja.x2 + dx, y2: caja.y2 + dy };
	}

	// ---- Disposiciones --------------------------------------------------------

	/**
	 * Arreglo en horizontal (o vertical, con la posición 0 abajo).
	 * datos: lista de datos del modelo o null. Las casillas se llaman nombre[i].
	 */
	fila(nombre, datos, {
		x = 0, y = 0, w, h = CELDA, indices = true, ladoIndice, vertical = false, tono, tonoValor, texto, base = 0, insignia, extremos = false
	} = {}) {
		// Casillas iguales, tan anchas como pida el valor más largo.
		const largo = Math.max(0, ...datos.map((d, i) => (d ? medir(texto?.(d, i) ?? mostrar(d.v)) : 0)));
		w = Math.max(w ?? CELDA, Math.ceil(largo) + 18);
		const n = datos.length;
		const pos = i => (vertical ? [x, y - i * h] : [x + (i - (n - 1) / 2) * w, y]);
		datos.forEach((dato, i) => {
			const [cx, cy] = pos(i);
			const lados = n === 1 ? 'todos' : i === 0 ? (vertical ? 'abajo' : 'izq') : i === n - 1 ? (vertical ? 'arriba' : 'der') : 'ninguno';
			this.casilla(`${nombre}[${i}]`, cx, cy, {
				w, h, indice: indices ? base + i : undefined, ladoIndice: ladoIndice ?? (vertical ? 'izq' : 'abajo'), lados,
				tono: tono?.(i, dato) ?? (dato ? 'normal' : 'vacio')
			});
		});
		datos.forEach((dato, i) => {
			if (dato) {
				const [cx, cy] = pos(i);
				this.valor(dato, cx, cy, { w: w - 10, h: h - 10, tono: tonoValor?.(i, dato), texto: texto?.(dato, i), insignia: insignia?.(i, dato) });
			}
		});
		if (extremos) {
			this.ancla(`${nombre}[-1]`, ...pos(-1), w, h);
			this.ancla(`${nombre}[${n}]`, ...pos(n), w, h);
		}
		return { pos, x1: pos(0)[0] - w / 2, x2: pos(n - 1)[0] + w / 2 };
	}

	/**
	 * Árbol con un dato por nodo.
	 * hijos(n) devuelve los hijos; en un árbol binario, [izq, der] con nulos.
	 * campos: nombre de cada enlace, para el id de la arista (n3.izq).
	 */
	arbol(raiz, {
		hijos = n => [n.izq, n.der], campos = ['izq', 'der'], x = 0, y = 0, nivel = NIVEL, separacion = 16,
		texto = n => n.v, tono, insignia, insigniaEn, insigniaGrande, pie, doble, forma, flecha = false, haciaArriba = false, nulos = false, peso, tonoArista, estado, w
	} = {}) {
		const nombreCampo = i => campos[i] ?? `h${i}`;
		const conHojas = n => (hijos(n) || []).map((h, i) => h || (nulos ? { hoja: true, hueco: true, id: `${n.id}.${nombreCampo(i)}.nulo` } : null));
		const ancho = n => (n.hoja ? 20 : w ?? anchoNodo(mostrar(texto(n) ?? '')));
		const puestos = colocarArbol(raiz, n => (n.hoja ? [] : conHojas(n)), ancho, separacion);
		for (const { nodo, x: nx, nivel: k, padre, indice } of puestos) {
			const cx = x + nx;
			const cy = y + k * nivel;
			if (nodo.hoja) {
				this.nulo(nodo.id, cx, cy - 10, { forma: 'hoja', tono: nodo.hueco ? undefined : tono?.(nodo) });
			}
			else {
				this.nodo(nodo.id, cx, cy, {
					texto: texto(nodo) ?? '', tono: tono?.(nodo), insignia: insignia?.(nodo), insigniaEn: insigniaEn?.(nodo), insigniaGrande, pie: pie?.(nodo),
					doble: doble?.(nodo), forma: forma?.(nodo), estado: estado?.(nodo), desde: nodo.desde, w
				});
			}
			if (padre && haciaArriba) {
				// Cada hijo señala a su padre, como en los conjuntos disjuntos.
				this.arista(`${nodo.id}.padre`, nodo.id, padre.id, { flecha: true, peso: peso?.(padre, nodo, indice), tono: tonoArista?.(padre, nodo, indice) });
			}
			else if (padre) {
				this.arista(`${padre.id}.${nombreCampo(indice)}`, padre.id, nodo.id, {
					flecha, peso: peso?.(padre, nodo, indice), tono: tonoArista?.(padre, nodo, indice)
				});
			}
		}
		return puestos;
	}

	/** Varios árboles uno al lado del otro. Mismas opciones que arbol(). */
	bosque(raices, opciones = {}) {
		const { separacionArboles = 36, x = 0, ...resto } = opciones;
		let hasta = null;
		raices.forEach((raiz, i) => {
			const suelto = new Lapiz(this.estados, this.prefijo, this.estrecho);
			suelto.arbol(raiz, resto);
			const caja = suelto.limites();
			const dx = hasta === null ? x : hasta + separacionArboles - caja.x1;
			for (const pieza of suelto.piezas.values()) {
				desplazar(pieza, dx, 0);
				if (this.piezas.has(pieza.clave)) {
					throw new Error(`Dos piezas con el mismo id en la figura: ${pieza.clave} (árbol ${i})`);
				}
				this.piezas.set(pieza.clave, pieza);
			}
			hasta = caja.x2 + dx;
		});
	}

	/**
	 * Árbol con varias claves por nodo (B, B+, 2-3). Las claves son datos, así que
	 * suben y bajan de nodo a la vista. Cada nodo es { id, claves, hijos }.
	 */
	arbolMulti(raiz, {
		claves = n => n.claves, hijos = n => n.hijos || [], capacidad = 0, x = 0, y = 0, ranura = 40, alto = 40, nivel = 92,
		separacion = 22, tono, pie, insignia, enlaceHojas
	} = {}) {
		const ranuras = n => Math.max(1, claves(n).length, typeof capacidad === 'function' ? capacidad(n) : capacidad);
		const ancho = n => claves(n).reduce((s, c) => s + Math.max(ranura, medir(mostrar(c.v)) + 16), 0) + Math.max(0, ranuras(n) - claves(n).length) * ranura;
		const puestos = colocarArbol(raiz, hijos, ancho, separacion);
		const cortes = new Map();
		for (const { nodo, x: nx, nivel: k, padre, indice } of puestos) {
			const cx = x + nx;
			const cy = y + k * nivel;
			const w = ancho(nodo);
			const lista = claves(nodo);
			const fronteras = [-w / 2];
			lista.forEach(c => fronteras.push(fronteras.at(-1) + Math.max(ranura, medir(mostrar(c.v)) + 16)));
			for (let i = lista.length; i < ranuras(nodo); i++) {
				fronteras.push(fronteras.at(-1) + ranura);
			}
			cortes.set(nodo, fronteras);
			this.poner('marco', nodo.id, {
				x: cx, y: cy, w, h: alto, cortes: fronteras.slice(1, -1), usadas: lista.length, tono: tono?.(nodo) ?? 'normal', pie: aTexto(pie?.(nodo)), insignia: aTexto(insignia?.(nodo))
			});
			lista.forEach((c, i) => {
				this.valor(c, cx + (fronteras[i] + fronteras[i + 1]) / 2, cy, { w: 28, h: alto - 12 });
			});
			if (padre) {
				const f = cortes.get(padre);
				const n = claves(padre).length;
				// En los extremos se mete un poco, para no salir de la esquina redondeada.
				const tope = ancho(padre) / 2 - 8;
				this.arista(`${padre.id}.h${indice}`, padre.id, nodo.id, {
					puerto: { dx: Math.max(-tope, Math.min(tope, f[Math.min(indice, n)])), dy: alto / 2 }, puertoFin: 'arriba', flecha: false
				});
			}
		}
		if (enlaceHojas) {
			const hondo = Math.max(...puestos.map(p => p.nivel));
			const hojas = puestos.filter(p => p.nivel === hondo).sort((p, q) => p.x - q.x).map(p => p.nodo.id);
			for (const { nodo } of puestos) {
				const siguiente = enlaceHojas(nodo);
				if (siguiente) {
					// Si se salta a alguna, la flecha pasa por debajo.
					const contigua = hojas.indexOf(siguiente.id) === hojas.indexOf(nodo.id) + 1;
					this.arista(`${nodo.id}.sig`, nodo.id, siguiente.id, contigua ? { puerto: 'der', puertoFin: 'izq' } : { ruta: 'bajo' });
				}
			}
		}
		return puestos;
	}

	/**
	 * Lista enlazada. Dibuja los enlaces que existen de verdad, no los que
	 * debería haber: si un nodo queda suelto, se ve.
	 *
	 * nodos: en el orden en que se quieren ver.
	 * sueltos: [{ nodo, junto }] nodos fuera de la fila, encima del que se indica
	 *          (o al final si junto es null).
	 */
	lista(nodos, {
		x = 0, y = 0, doble = false, circular = false, sueltos = [], hueco = HUECO_LISTA, nulos = true, campo = n => ({ texto: n.v }),
		sig = n => n.sig, ant = n => n.ant, tono, pie, extra = () => [], derechaAIzquierda = false
	} = {}) {
		const campos = n => [
			...(doble ? [{ nombre: 'ant', enlace: true, nulo: nulos && ant(n) === null }] : []),
			{ nombre: 'dato', ...campo(n) },
			...extra(n),
			{ nombre: 'sig', enlace: true, nulo: nulos && sig(n) === null }
		];
		const anchos = new Map();
		const medirFicha = n => {
			const prueba = new Lapiz().ficha('x', 0, 0, { campos: campos(n) });
			anchos.set(n.id, prueba.w);
			return prueba.w;
		};
		// En una pantalla estrecha la fila se parte en renglones que quepan.
		const centros = new Map();
		const renglon = new Map();
		let cursor = 0;
		let total = 0;
		let renglones = 1;
		nodos.forEach(n => {
			const w = medirFicha(n);
			if (this.estrecho && !derechaAIzquierda && cursor > 0 && cursor + w > ANCHO_ESTRECHO) {
				renglones++;
				cursor = 0;
			}
			centros.set(n.id, cursor + w / 2);
			renglon.set(n.id, renglones - 1);
			cursor += w + hueco;
			total = Math.max(total, cursor - hueco);
		});
		const finFila = Math.max(0, cursor - hueco);
		const delSuelto = junto => (junto && centros.has(junto.id) ? renglon.get(junto.id) : renglones - 1);
		// Un nodo suelto necesita sitio encima de su renglón.
		const conSuelto = new Set(sueltos.filter(s => !centros.has(s.nodo.id)).map(s => delSuelto(s.junto)));
		const alturas = [y];
		for (let r = 1; r < renglones; r++) {
			alturas.push(alturas[r - 1] + 124 + (conSuelto.has(r) ? 112 : 0));
		}
		const orden = new Map(nodos.map((n, i) => [n.id, i]));
		const poner = (n, cx, cy) => this.ficha(n.id, cx, cy, { campos: campos(n), tono: tono?.(n), pie: pie?.(n), desde: n.desde });
		const sx = v => x + (derechaAIzquierda ? total / 2 - v : v - total / 2);

		nodos.forEach((n, i) => {
			const r = renglon.get(n.id);
			poner(n, sx(centros.get(n.id)), alturas[r]);
			if (renglones > 1) {
				this.partidas.set(this.claveDe(n.id), { ultimo: r === renglones - 1, abre: r > 0 && renglon.get(nodos[i - 1].id) !== r });
			}
		});
		const porSitio = new Map();
		sueltos.forEach(({ nodo, junto }) => {
			if (orden.has(nodo.id)) {
				return;
			}
			const w = medirFicha(nodo);
			const fila = delSuelto(junto);
			const base = junto && centros.has(junto.id) ? centros.get(junto.id) - anchos.get(junto.id) / 2 - hueco / 2 : finFila + hueco / 2 + (nodos.length ? 0 : w / 2);
			const sitio = `${fila}|${base}`;
			const k = porSitio.get(sitio) || 0;
			porSitio.set(sitio, k + 1);
			poner(nodo, sx(base), alturas[fila] - 116 - k * 64);
		});

		const todos = [...nodos, ...sueltos.map(s => s.nodo).filter(n => !orden.has(n.id))];
		const visibles = new Set(todos.map(n => n.id));
		for (const n of todos) {
			const i = orden.get(n.id);
			const enlazar = (campo, destino, alReves) => {
				if (!destino || !visibles.has(destino.id)) {
					return;
				}
				const j = orden.get(destino.id);
				const dy = doble ? (campo === 'sig' ? -7 : 7) : 0;
				const id = `${n.id}.${campo}`;
				if (i === undefined || j === undefined) {
					this.arista(id, n.id, destino.id, destino === n ? { puerto: campo, puertoFin: 'arriba', ruta: 'sobre' } : { puerto: campo });
					return;
				}
				// Hacia la derecha en el dibujo, según el campo y el sentido de la fila.
				const paso = j - i;
				const haciaDer = (paso > 0) !== derechaAIzquierda;
				if (Math.abs(paso) === 1 && renglon.get(n.id) !== renglon.get(destino.id)) {
					// Cambio de renglón: baja (o sube) por el hueco que hay entre los dos.
					const baja = renglon.get(destino.id) > renglon.get(n.id);
					this.arista(id, n.id, destino.id, { puerto: campo, puertoFin: { lado: baja ? 'arriba' : 'abajo', dx: baja ? -9 : 9 }, ruta: 'salto' });
					return;
				}
				if (Math.abs(paso) === 1) {
					// Un enlace al revés va algo más separado, para no tapar al otro.
					const normal = alReves ? paso < 0 : paso > 0;
					const altura = normal ? dy : dy * 2;
					this.arista(id, n.id, destino.id, {
						puerto: normal ? { campo, dy } : { lado: haciaDer ? 'der' : 'izq', dy: altura }, puertoFin: { lado: haciaDer ? 'izq' : 'der', dy: altura }
					});
					return;
				}
				// Los que saltan o vuelven van por fuera, más lejos cuanto más largos.
				const ruta = alReves ? 'sobre' : 'bajo';
				this.arista(id, n.id, destino.id, { puerto: campo, puertoFin: ruta === 'bajo' ? 'abajo' : 'arriba', ruta, desvio: Math.min(45, 9 * Math.max(0, Math.abs(paso) - 2)) });
			};
			enlazar('sig', sig(n), false);
			if (doble) {
				enlazar('ant', ant(n), true);
			}
		}
		if (circular && nodos.length === 0) {
			this.ancla('vacia', x, y);
		}
		return { x1: sx(0), x2: sx(total), centro: n => sx(centros.get(n.id)), renglones };
	}

	/**
	 * Cuadrícula. celda(f, c) devuelve { dato, texto, tono, estado } o null.
	 * Las casillas se llaman nombre[f,c].
	 */
	matriz(nombre, filas, columnas, celda, { x = 0, y = 0, w = 42, h = 38, cabFilas, cabColumnas, mono = false } = {}) {
		const pos = (f, c) => [x + (c - (columnas - 1) / 2) * w, y + (f - (filas - 1) / 2) * h];
		const valores = [];
		for (let f = 0; f < filas; f++) {
			for (let c = 0; c < columnas; c++) {
				const que = celda(f, c) || {};
				const [cx, cy] = pos(f, c);
				this.casilla(`${nombre}[${f},${c}]`, cx, cy, {
					w, h, tono: que.tono ?? (que.dato || que.texto !== undefined ? 'normal' : 'vacio'), texto: que.texto, estado: que.estado, lados: 'ninguno', mono
				});
				if (que.dato) {
					valores.push([que.dato, cx, cy]);
				}
			}
		}
		valores.forEach(([dato, cx, cy]) => this.valor(dato, cx, cy, { w: w - 10, h: h - 10 }));
		for (let c = 0; cabColumnas && c < columnas; c++) {
			const [cx] = pos(0, c);
			this.rotulo(`${nombre}.col${c}`, cx, pos(0, 0)[1] - h / 2 - 12, cabColumnas(c), { clase: 'mono' });
		}
		for (let f = 0; cabFilas && f < filas; f++) {
			const [cx, cy] = pos(f, 0);
			this.rotulo(`${nombre}.fila${f}`, cx - w / 2 - 10, cy, cabFilas(f), { clase: 'mono', ancla: 'fin' });
		}
		return { pos };
	}

	/**
	 * Tabla hash con encadenamiento o cubetas de cualquier tipo.
	 * cubetas: lista de listas de nodos; cada una crece hacia la derecha.
	 * Los enlaces siguen el orden de la lista. Si se dan sig(n) y primero(i),
	 * se dibujan los de verdad, aunque se salten a alguien.
	 */
	cubetas(nombre, cubetas, { x = 0, y = 0, w = 40, h = 40, salto = 54, etiqueta = i => i, campo = n => ({ texto: n.v }), tono, hueco = 30, sig, primero } = {}) {
		cubetas.forEach((cadena, i) => {
			const cy = y + i * salto;
			const id = `${nombre}[${i}]`;
			this.casilla(id, x, cy, { w, h, indice: etiqueta(i), ladoIndice: 'izq', tono: cadena.length ? 'normal' : 'vacio' });
			let cursor = x + w / 2 + hueco;
			let anterior = null;
			cadena.forEach((n, k) => {
				const ficha = this.ficha(n.id, 0, cy, {
					campos: [{ nombre: 'dato', ...campo(n) }, { nombre: 'sig', enlace: true, nulo: sig ? sig(n) === null : k === cadena.length - 1 }], h: 36, tono: tono?.(n), desde: n.desde
				});
				ficha.x = cursor + ficha.w / 2;
				cursor += ficha.w + hueco;
				if (!sig) {
					this.arista(anterior ? `${anterior.id}.sig` : `${id}.sig`, anterior ? anterior.id : id, n.id, { puerto: anterior ? 'sig' : 'centro' });
				}
				anterior = n;
			});
			if (sig) {
				const orden = new Map(cadena.map((n, k) => [n.id, k]));
				const enlazar = (de, desde, a, puerto) => {
					if (a && orden.has(a.id)) {
						const lejos = orden.get(a.id) !== desde + 1;
						this.arista(`${de}.sig`, de, a.id, { puerto, ...(lejos ? { ruta: 'sobre', puertoFin: 'arriba', desvio: -14 } : {}) });
					}
				};
				enlazar(id, -1, primero ? primero(i) : cadena[0], 'centro');
				cadena.forEach((n, k) => enlazar(n.id, k, sig(n), 'sig'));
			}
		});
	}

	/**
	 * Grafo con posiciones propias.
	 * vertices: [{ id, x, y, texto, tono, pie, insignia }]
	 * aristas: [{ id, de, a, peso, tono }]
	 */
	grafo(vertices, aristas, { dirigido = false, x = 0, y = 0, curva: abierta = 0.2 } = {}) {
		for (const v of vertices) {
			this.nodo(v.id, x + v.x, y + v.y, { texto: v.texto, tono: v.tono, pie: v.pie, insignia: v.insignia, insigniaEn: v.insigniaEn, insigniaGrande: v.insigniaGrande, estado: v.estado });
		}
		const pares = new Map();
		for (const e of aristas) {
			const par = [e.de, e.a].sort().join('|');
			pares.set(par, (pares.get(par) || 0) + 1);
		}
		const vistas = new Map();
		for (const e of aristas) {
			const par = [e.de, e.a].sort().join('|');
			const k = vistas.get(`${e.de}|${e.a}`) || 0;
			vistas.set(`${e.de}|${e.a}`, k + 1);
			// La ida y la vuelta se curvan cada una hacia su derecha: nunca coinciden.
			const curva = pares.get(par) > 1 ? abierta * (Math.floor(k / 2) + 1) * (k % 2 ? -1 : 1) : 0;
			this.arista(e.id, e.de, e.a, {
				flecha: dirigido, peso: e.peso, tono: e.tono, trazo: e.trazo, estado: e.estado,
				ruta: e.de === e.a ? 'lazo' : curva ? 'arco' : 'recta', curva
			});
		}
	}

	/** Anillo de casillas. datos como en fila(). Las casillas se llaman nombre[i]. */
	anillo(nombre, datos, { x = 0, y = 0, r1 = 62, r2 = 116, tono } = {}) {
		const n = datos.length;
		const paso = 360 / n;
		datos.forEach((dato, i) => {
			this.sector(`${nombre}[${i}]`, x, y, r1, r2, i * paso, (i + 1) * paso, { indice: i, tono: tono?.(i, dato) ?? (dato ? 'normal' : 'vacio') });
		});
		const pos = (i, r = (r1 + r2) / 2) => {
			const a = ((i + 0.5) * paso - 90) * Math.PI / 180;
			return [x + r * Math.cos(a), y + r * Math.sin(a)];
		};
		datos.forEach((dato, i) => {
			if (dato) {
				this.valor(dato, ...pos(i), { w: 34, h: 34 });
			}
		});
		return { pos };
	}

	// ---- Cierre ---------------------------------------------------------------

	/** Caja que ocupa lo dibujado, o null si no hay nada. */
	limites() {
		this.colocarPunteros();
		let caja = null;
		for (const p of this.piezas.values()) {
			const c = p.tipo === 'arista' ? cajaDeEnlace(p, this.piezas.get(p.de), this.piezas.get(p.a)) : cajaDe(p);
			if (c) {
				caja = caja
					? { x1: Math.min(caja.x1, c.x1, c.x2), y1: Math.min(caja.y1, c.y1, c.y2), x2: Math.max(caja.x2, c.x1, c.x2), y2: Math.max(caja.y2, c.y1, c.y2) }
					: { ...c };
			}
		}
		return caja;
	}

	/** Pone cada puntero junto a su destino, en fila si coinciden varios. */
	colocarPunteros() {
		const ocupados = new Map();
		for (const p of this.piezas.values()) {
			if (p.tipo !== 'puntero') {
				continue;
			}
			const d = this.piezas.get(p.a);
			if (!d) {
				throw new Error(`El puntero ${p.clave} apunta a ${p.a}, que no está en la figura`);
			}
			if (d.tipo === 'sector' && p.automatico) {
				this.apuntarSector(p, d, ocupados);
				continue;
			}
			const partida = this.partidas.get(p.a);
			if (partida && !partida.ultimo && p.lado === 'abajo') {
				p.lado = 'arriba';
			}
			const sitio = `${p.a}|${p.lado}`;
			const previos = ocupados.get(sitio) || 0;
			const margen = 20 + (p.lado === 'abajo' && (d.indice || d.pie) && (d.ladoIndice ?? 'abajo') === 'abajo' ? 18 : 0);
			if (p.lado === 'arriba' || p.lado === 'abajo') {
				const s = p.lado === 'arriba' ? -1 : 1;
				p.x = partida?.abre && p.lado === 'arriba' ? d.x + p.w / 2 + 2 : d.x;
				p.y = d.y + s * (d.h / 2 + margen + p.h / 2 + previos * (p.h + 4));
				ocupados.set(sitio, previos + 1);
			}
			else {
				const s = p.lado === 'izq' ? -1 : 1;
				const extra = d.indice !== undefined && d.ladoIndice === p.lado ? 20 : 0;
				p.x = d.x + s * (d.w / 2 + 20 + extra + p.w / 2);
				p.y = d.y + previos * (p.h + 4);
				ocupados.set(sitio, previos + 1);
			}
			p.primero = previos === 0;
		}
	}

	/** En un anillo, el puntero se pone por fuera, en la dirección del sector. */
	apuntarSector(p, d, ocupados) {
		const angulo = ((d.a1 + d.a2) / 2 - 90) * Math.PI / 180;
		const [c, s] = [Math.cos(angulo), Math.sin(angulo)];
		const previos = ocupados.get(p.a) || 0;
		const r = d.r2 + (d.indice === undefined ? 6 : 24);
		const [bx, by] = [d.cx + r * c, d.cy + r * s];
		p.lado = Math.abs(s) > 0.5 ? (s < 0 ? 'arriba' : 'abajo') : c < 0 ? 'izq' : 'der';
		if (p.lado === 'arriba' || p.lado === 'abajo') {
			p.x = bx;
			p.y = by + Math.sign(s) * (14 + p.h / 2 + previos * (p.h + 4));
			ocupados.set(p.a, previos + 1);
		}
		else {
			p.x = bx + Math.sign(c) * (14 + p.w / 2);
			p.y = by + previos * (p.h + 4);
			ocupados.set(p.a, previos + 1);
		}
		p.primero = previos === 0;
	}

	terminar() {
		const caja = this.limites();
		for (const p of this.piezas.values()) {
			if (p.tipo === 'arista') {
				for (const extremo of [p.de, p.a]) {
					if (!this.piezas.has(extremo)) {
						throw new Error(`El enlace ${p.clave} usa ${extremo}, que no está en la figura`);
					}
				}
			}
			for (const n of ['x', 'y', 'w', 'h', 'x2', 'y2']) {
				if (p[n] !== undefined && !Number.isFinite(p[n])) {
					throw new Error(`La pieza ${p.clave} tiene ${n} = ${p[n]}`);
				}
			}
		}
		return { piezas: this.piezas, caja };
	}
}

function aTexto(v) {
	return v === undefined || v === null || v === false ? undefined : mostrar(v);
}

function desplazar(p, dx, dy) {
	if (p.x !== undefined) {
		p.x += dx;
		p.y += dy;
	}
	if (p.x2 !== undefined) {
		p.x2 += dx;
		p.y2 += dy;
	}
	if (p.cx !== undefined) {
		p.cx += dx;
		p.cy += dy;
	}
}

/** Lo que se sale un enlace de los nodos que une. Los rectos no se salen. */
function cajaDeEnlace(p, o, d) {
	if (!o || !d || p.ruta === 'recta' || p.ruta === 'salto') {
		return null;
	}
	const [x1, x2] = [Math.min(o.x - o.w / 2, d.x - d.w / 2), Math.max(o.x + o.w / 2, d.x + d.w / 2)];
	const [y1, y2] = [Math.min(o.y - o.h / 2, d.y - d.h / 2), Math.max(o.y + o.h / 2, d.y + d.h / 2)];
	const fuera = 32 + (p.desvio || 0);
	switch (p.ruta) {
		case 'bajo': return { x1: o.x, y1: y2, x2: d.x, y2: y2 + fuera };
		case 'sobre': return { x1: o.x, y1: y1 - fuera, x2: d.x, y2: y1 };
		case 'der': return { x1: x2, y1: o.y, x2: x2 + fuera, y2: d.y };
		case 'izq': return { x1: x1 - fuera, y1: o.y, x2: x1, y2: d.y };
		case 'lazo': return { x1: o.x - o.w / 2 - 30, y1: o.y - o.h / 2 - 28, x2: o.x, y2: o.y };
	}
	const curva = p.curva || 0.2;
	const [mx, my] = [(o.x + d.x) / 2 - (d.y - o.y) * curva, (o.y + d.y) / 2 + (d.x - o.x) * curva];
	return { x1: mx - 4, y1: my - 4, x2: mx + 4, y2: my + 4 };
}

/** Lo que ocupa una pieza con sus añadidos. */
export function cajaDe(p) {
	switch (p.tipo) {
		case 'arista':
			return null;
		case 'ancla':
			return p.cuenta ? { x1: p.x - p.w / 2, y1: p.y - p.h / 2, x2: p.x + p.w / 2, y2: p.y + p.h / 2 } : null;
		case 'linea':
			return { x1: Math.min(p.x, p.x2), y1: Math.min(p.y, p.y2), x2: Math.max(p.x, p.x2), y2: Math.max(p.y, p.y2) };
		case 'sector':
			return { x1: p.cx - p.r2 - 20, y1: p.cy - p.r2 - 20, x2: p.cx + p.r2 + 20, y2: p.cy + p.r2 + 20 };
		case 'rotulo': {
			const x1 = p.ancla === 'inicio' ? p.x : p.ancla === 'fin' ? p.x - p.w : p.x - p.w / 2;
			return { x1, y1: p.y - p.h / 2, x2: x1 + p.w, y2: p.y + p.h / 2 };
		}
		case 'tramo': {
			const s = p.lado === 'arriba' ? -26 : 26;
			const w = Math.max(p.w, medir(p.texto, 13));
			return { x1: p.x - w / 2, y1: Math.min(p.y, p.y + s), x2: p.x + w / 2, y2: Math.max(p.y, p.y + s) };
		}
		default: {
			const c = { x1: p.x - p.w / 2, y1: p.y - p.h / 2, x2: p.x + p.w / 2, y2: p.y + p.h / 2 };
			if (p.indice !== undefined) {
				if (p.ladoIndice === 'izq') { c.x1 -= 24; }
				else if (p.ladoIndice === 'arriba') { c.y1 -= 18; }
				else { c.y2 += 18; }
			}
			if (p.pie !== undefined) { c.y2 += 18; }
			return c;
		}
	}
}
