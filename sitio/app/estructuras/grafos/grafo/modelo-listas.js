import { GrafoRepresentado } from './modelo.js';

/** Listas de adyacencia: cada vértice, con una lista enlazada de sus vecinos. */
export class GrafoListas extends GrafoRepresentado {
	get donde() {
		return 'las listas';
	}

	representar() {
		this.cabeceras = this.vertices.map(v => ({ v: v.id, primero: null }));
		// Un nodo recién creado al que todavía no señala nadie: { en, nodo }.
		this.suelto = null;
		for (const cab of this.cabeceras) {
			for (const { vertice } of this.vecinos(cab.v).reverse()) {
				cab.primero = { id: this.id(), v: vertice.id, sig: cab.primero };
			}
		}
	}

	cabecera(id) {
		return this.cabeceras.find(c => c.v === id);
	}

	/** Los nodos de la lista de un vértice, siguiendo los enlaces. */
	nodosDe(id) {
		const nodos = [];
		for (let n = this.cabecera(id).primero; n; n = n.sig) {
			nodos.push(n);
		}
		return nodos;
	}

	/** En qué listas se apunta una arista y con qué nombre. */
	mitades({ de, a }) {
		return this.dirigido ? [[de, a]] : [[de, a], [a, de]];
	}

	lugares(arista) {
		return this.mitades(arista).map(([en, quien]) => this.nodosDe(en).find(n => n.v === quien));
	}

	// ---- Unir y separar -------------------------------------------------------

	apuntar(arista) {
		this.mitades(arista).forEach(([en, quien], i) => this.meter(en, quien, arista, i === 0 ? {} : { respuesta: 1 }));
		if (this.dirigido) {
			this.paso('unaSola', { arista: this.nombrar(arista), de: arista.de, a: arista.a }, { activo: [arista] }, { respuesta: 0 });
		}
	}

	/** Un nodo nuevo entra por delante: primero señala él, después lo señalan. */
	meter(en, quien, arista, extra) {
		const cab = this.cabecera(en);
		const nodo = { id: this.id(), v: quien, sig: cab.primero };
		this.suelto = { en, nodo };
		this.contar('enlaces');
		this.paso('listas.nodo', { quien: nodo, en, arista: this.nombrar(arista), adonde: nodo.sig ? 'al que iba primero' : 'a nulo porque va a ser el último' }, { nuevo: [nodo], activo: [arista, `cab:${en}`] }, extra);
		cab.primero = nodo;
		this.suelto = null;
		this.contar('enlaces');
		this.paso('listas.engancha', { quien: nodo, en }, { activo: [arista, `cab:${en}`, `cab:${en}.sig`], nuevo: [nodo] });
	}

	borrar(arista) {
		this.mitades(arista).forEach(([en, quien], i) => {
			const leidos = this.buscarNodo(en, quien);
			const nodo = leidos.at(-1);
			this.paso(i === 0 ? 'listas.busca' : 'listas.buscaOtra', { quien: nodo, en, leidos: leidos.length, arista: this.nombrarSinEnlace(arista) },
				{ activo: [`cab:${en}`], descartado: leidos.slice(0, -1), borrar: [nodo] }, i === 0 ? {} : { respuesta: 1 });
			this.saltarse(en, nodo);
			const previo = leidos.at(-2);
			this.paso('listas.salta', { anterior: previo ? { texto: `El nodo ${previo.v}`, id: previo.id } : `La cabecera de ${en}`, siguiente: nodo.sig, quien }, { activo: [previo ? `${previo.id}.sig` : `cab:${en}.sig`] });
		});
	}

	/** Lee la lista hasta dar con un vértice. Devuelve los nodos leídos. */
	buscarNodo(en, quien) {
		const nodos = this.nodosDe(en);
		const leidos = nodos.slice(0, nodos.findIndex(n => n.v === quien) + 1);
		this.contar('accesos', leidos.length);
		return leidos;
	}

	/** Quien señalaba al nodo pasa a señalar al siguiente. */
	saltarse(en, nodo) {
		const cab = this.cabecera(en);
		if (cab.primero === nodo) {
			cab.primero = nodo.sig;
		}
		else {
			this.nodosDe(en).find(n => n.sig === nodo).sig = nodo.sig;
		}
		this.contar('enlaces');
	}

	// ---- Añadir y quitar vértices ---------------------------------------------

	hacerSitio({ id }) {
		this.cabeceras.push({ v: id, primero: null });
		this.paso('listas.cabecera', { vertice: id }, { nuevo: [`cab:${id}`] });
	}

	olvidar(id) {
		const otras = this.cabeceras.filter(c => c.v !== id).map(c => c.v);
		const suLista = this.nodosDe(id);
		// Si su lista ya nombra a todos los demás, las dos respuestas serían la misma.
		const seDistinguen = suLista.length < otras.length;
		if (this.dirigido && otras.length > 0) {
			this.paso('listas.barrido', { vertice: id }, { activo: [`cab:${id}`] }, seDistinguen ? { respuesta: 1 } : {});
			this.barrerListas(id, otras);
		}
		else if (suLista.length > 0) {
			this.paso('listas.guia', { vertice: id, cuantas: suLista.length, listas: suLista.map(n => n.v) }, { activo: [`cab:${id}`, ...suLista] }, seDistinguen ? { respuesta: 0 } : {});
			suLista.forEach(n => this.quitarDe(n.v, id));
		}
		this.cabeceras = this.cabeceras.filter(c => c.v !== id);
		this.paso('listas.sinCabecera', { vertice: id });
	}

	/** Lee todas las listas, cada una hasta dar con él; las que no lo nombran se cuentan juntas. */
	barrerListas(id, otras) {
		let sinEl = [];
		const contarlas = () => {
			if (sinEl.length > 0) {
				this.paso('listas.noAparece', { vertice: id, cuantas: sinEl.length, listas: sinEl }, { descartado: sinEl.flatMap(en => this.nodosDe(en)) });
				sinEl = [];
			}
		};
		for (const en of otras) {
			const nodos = this.nodosDe(en);
			if (nodos.some(n => n.v === id)) {
				contarlas();
				this.quitarDe(en, id);
			}
			else {
				this.contar('accesos', nodos.length);
				sinEl.push(en);
			}
		}
		contarlas();
	}

	quitarDe(en, id) {
		const nodo = this.buscarNodo(en, id).at(-1);
		this.saltarse(en, nodo);
		this.paso('listas.limpia', { vertice: id, en }, { activo: [`cab:${en}`] });
	}

	// ---- Preguntar ------------------------------------------------------------

	consultar(v, w) {
		const nodos = this.nodosDe(v.id);
		if (nodos.length === 0) {
			this.paso('listas.vacia', { vertice: v }, { activo: [v, `cab:${v.id}`] });
			return;
		}
		const leidos = [];
		for (const nodo of nodos) {
			const previo = leidos.at(-1);
			const pregunta = previo ? { respuesta: 0 } : {};
			this.contar('accesos');
			const esEl = nodo.v === w.id;
			this.paso(esEl ? 'listas.esta' : 'listas.otro', { de: v, a: w, nodo, previo: previo || nodo, leidos: leidos.length + 1 },
				{ activo: [v, w], descartado: leidos, [esEl ? 'encontrado' : 'comparando']: [nodo, esEl && this.aristaEntre(v.id, w.id)].filter(Boolean) }, pregunta);
			if (esEl) {
				return;
			}
			leidos.push(nodo);
		}
		this.paso('listas.seAcaba', { de: v, a: w, previo: leidos.at(-1), leidos: leidos.length }, { activo: [v, w], descartado: leidos }, { respuesta: 1 });
	}

	vecinosDe(v) {
		const nodos = this.nodosDe(v.id);
		if (nodos.length === 0) {
			this.paso('listas.vacia', { vertice: v }, { activo: [v, `cab:${v.id}`] });
			return;
		}
		const marcas = leidos => ({ activo: [v, `cab:${v.id}`], encontrado: [...leidos, ...this.marcasDe(v, leidos.map(n => n.v))] });
		// Con dos ya se ve cómo se avanza; si la lista es larga, el resto va de una vez.
		const sueltos = nodos.length > 3 ? nodos.slice(0, 2) : nodos;
		sueltos.forEach((nodo, i) => {
			this.contar('accesos');
			this.paso(i === 0 ? 'listas.primero' : 'listas.siguiente', { vertice: v, nodo }, marcas(nodos.slice(0, i + 1)));
		});
		const resto = nodos.slice(sueltos.length);
		if (resto.length > 0) {
			this.contar('accesos', resto.length);
			this.paso('listas.demas', { vecinos: resto.map(n => n.v) }, marcas(nodos));
		}
		this.paso('listas.fin', { vertice: v, vecinos: nodos.map(n => n.v), leidos: nodos.length }, marcas(nodos));
	}

	contarGrado(v) {
		const suyos = this.nodosDe(v.id);
		this.contar('accesos', suyos.length);
		this.paso(this.dirigido ? 'listas.salen' : 'listas.grado', { vertice: v, grado: suyos.length }, { activo: [v, `cab:${v.id}`], encontrado: [...suyos, ...suyos.map(n => this.aristaEntre(v.id, n.v))] });
		if (this.dirigido) {
			const ajenos = this.cabeceras.filter(c => c.v !== v.id).flatMap(c => this.nodosDe(c.v));
			const llegan = ajenos.filter(n => n.v === v.id);
			this.contar('accesos', ajenos.length);
			this.paso('listas.llegan', { vertice: v, grado: llegan.length, leidos: ajenos.length }, { activo: [v], encontrado: [...llegan, ...this.aristas.filter(e => e.a === v.id)] }, this.vertices.length > 1 ? { respuesta: 1 } : {});
		}
	}

	describir() {
		return `${super.describir()} Nodos en las listas: ${this.cabeceras.reduce((s, c) => s + this.nodosDe(c.v).length, 0)}.`;
	}
}
