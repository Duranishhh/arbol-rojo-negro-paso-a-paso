import { GrafoRepresentado } from './modelo.js';

/**
 * Representación compacta (CSR): todas las listas de vecinos seguidas en un solo
 * arreglo, y otro que dice dónde empieza la de cada vértice.
 */
export class GrafoCompacto extends GrafoRepresentado {
	get donde() {
		return 'los arreglos';
	}

	representar() {
		this.nombres = this.vertices.map(v => v.id);
		this.destinos = [];
		// Uno más que vértices: el último marca dónde acaba el último tramo.
		this.comienzos = [this.dato(0)];
		for (const id of this.nombres) {
			this.destinos.push(...this.vecinos(id).map(n => this.dato(n.vertice.id)));
			this.comienzos.push(this.dato(this.destinos.length));
		}
		// El vértice cuyo tramo se está leyendo.
		this.leyendo = null;
		// Fila de apoyo mientras se construye: { titulo, valores }.
		this.apoyo = null;
	}

	/** Dónde empieza el tramo de un vértice y dónde empieza el siguiente. */
	tramo(id) {
		const k = this.nombres.indexOf(id);
		return [this.comienzos[k].v, this.comienzos[k + 1].v];
	}

	destinosDe(id) {
		return this.destinos.slice(...this.tramo(id));
	}

	/** En qué tramos se apunta una arista y con qué destino. */
	mitades({ de, a }) {
		return this.dirigido ? [[de, a]] : [[de, a], [a, de]];
	}

	lugares(arista) {
		return this.mitades(arista).map(([en, quien]) => this.destinosDe(en).find(d => d.v === quien));
	}

	// ---- Unir y separar -------------------------------------------------------

	apuntar(arista) {
		this.mitades(arista).forEach(([en, quien], i) => this.meter(en, quien, arista, i === 0 ? {} : { respuesta: 1 }));
		if (this.dirigido) {
			this.paso('unaSola', { arista: this.nombrar(arista), de: arista.de, a: arista.a }, { activo: [arista] }, { respuesta: 0 });
		}
	}

	meter(en, quien, arista, extra) {
		const [, fin] = this.tramo(en);
		const nuevo = this.dato(quien);
		const detras = this.destinos.length - fin;
		this.destinos.splice(fin, 0, nuevo);
		this.contar('movimientos', detras);
		this.paso(detras ? 'compacta.entra' : 'compacta.entraAlFinal', { quien: nuevo, en, posicion: fin, detras, arista: this.nombrar(arista) }, { nuevo: [nuevo], activo: [arista, `com:${en}`] }, extra);
		this.ajustar(en, 1);
		this.paso(this.esElUltimo(en) ? 'compacta.sumaFinal' : 'compacta.suma', { en }, { activo: [arista, ...this.comienzosTras(en)] });
	}

	borrar(arista) {
		this.mitades(arista).forEach(([en, quien], i) => {
			const [ini, fin] = this.tramo(en);
			const p = this.destinos.findIndex((d, k) => k >= ini && k < fin && d.v === quien);
			this.contar('accesos', 2 + p - ini + 1);
			this.destinos.splice(p, 1);
			const detras = this.destinos.length - p;
			this.contar('movimientos', detras);
			this.paso(detras ? 'compacta.sale' : 'compacta.saleUltimo', { quien, en, posicion: p, detras, arista: this.nombrarSinEnlace(arista) }, { activo: [`com:${en}`] }, i === 0 ? {} : { respuesta: 1 });
			this.ajustar(en, -1);
			this.paso(this.esElUltimo(en) ? 'compacta.restaFinal' : 'compacta.resta', { en }, { activo: this.comienzosTras(en) });
		});
	}

	esElUltimo(id) {
		return this.nombres.at(-1) === id;
	}

	/** Los comienzos de los tramos que van detrás del de un vértice. */
	comienzosTras(id) {
		return this.comienzos.slice(this.nombres.indexOf(id) + 1);
	}

	ajustar(id, cuanto) {
		const suyos = this.comienzosTras(id);
		suyos.forEach(d => { d.v += cuanto; });
		this.contar('escrituras', suyos.length);
	}

	// ---- Añadir y quitar vértices ---------------------------------------------

	hacerSitio({ id }) {
		this.nombres.push(id);
		const final = this.copia(this.comienzos.at(-1));
		this.comienzos.push(final);
		this.contar('escrituras');
		this.paso('compacta.vertice', { vertice: id, fin: final }, { nuevo: [final], activo: [`com:${id}`] });
	}

	olvidar(id, suyas) {
		const k = this.nombres.indexOf(id);
		const tramos = new Map(this.nombres.map(n => [n, this.destinosDe(n)]));
		if (suyas.length > 0) {
			const sobran = this.destinos.filter(d => d.v === id || tramos.get(id).includes(d));
			this.contar('accesos', this.destinos.length);
			this.paso('compacta.sobran', { vertice: id, cuantas: sobran.length }, { activo: [`com:${id}`], borrar: sobran });
			const primera = this.destinos.indexOf(sobran[0]);
			this.destinos = this.destinos.filter(d => !sobran.includes(d));
			this.contar('movimientos', this.destinos.length - primera);
			this.paso('compacta.junta', { quedan: this.destinos.length });
		}
		this.nombres.splice(k, 1);
		this.comienzos.splice(k, 1);
		let suma = 0;
		this.nombres.forEach((n, i) => {
			this.comienzos[i].v = suma;
			suma += tramos.get(n).filter(d => this.destinos.includes(d)).length;
		});
		this.comienzos.at(-1).v = suma;
		this.contar('escrituras', this.comienzos.length);
		this.paso(suyas.length ? 'compacta.recalcula' : 'compacta.sinComienzo', { vertice: id }, suyas.length ? { activo: this.comienzos } : {});
	}

	// ---- Preguntar ------------------------------------------------------------

	/** Lee los dos comienzos que delimitan un tramo. Devuelve sus destinos. */
	leerTramo(v) {
		const [ini, fin] = this.tramo(v.id);
		this.leyendo = v.id;
		this.contar('accesos', 2);
		const suyos = this.destinosDe(v.id);
		const k = this.nombres.indexOf(v.id);
		this.paso(suyos.length ? 'compacta.tramo' : 'compacta.tramoVacio', { vertice: v, ini, fin }, { activo: [v, `com:${v.id}`, this.comienzos[k], this.comienzos[k + 1]] }, this.cuantosHay(ini, fin));
		return suyos;
	}

	/** Los tres números que se confunden: el comienzo, el final y la resta. */
	cuantosHay(ini, fin) {
		const opciones = [...new Set([fin - ini, fin, ini, fin + 1])].slice(0, 3).sort((a, b) => a - b);
		return { respuesta: { correcta: opciones.indexOf(fin - ini), opciones: opciones.map(String) } };
	}

	consultar(v, w) {
		const suyos = this.leerTramo(v);
		if (suyos.length > 0) {
			const i = suyos.findIndex(d => d.v === w.id);
			const leidos = i < 0 ? suyos : suyos.slice(0, i);
			this.contar('accesos', i < 0 ? suyos.length : i + 1);
			this.paso(i < 0 ? 'compacta.noEsta' : 'compacta.esta', { de: v, a: w, posicion: this.destinos.indexOf(suyos[i]) },
				{ activo: [v, w, `com:${v.id}`], descartado: leidos, encontrado: i < 0 ? [] : [suyos[i], this.aristaEntre(v.id, w.id)] });
		}
		this.leyendo = null;
	}

	vecinosDe(v) {
		const suyos = this.leerTramo(v);
		if (suyos.length > 0) {
			this.contar('accesos', suyos.length);
			this.paso('compacta.vecinos', { vertice: v, vecinos: suyos.map(d => d.v) }, { activo: [v, `com:${v.id}`], encontrado: [...suyos, ...this.marcasDe(v, suyos.map(d => d.v))] });
		}
		this.leyendo = null;
	}

	contarGrado(v) {
		const [ini, fin] = this.tramo(v.id);
		const k = this.nombres.indexOf(v.id);
		this.leyendo = v.id;
		this.contar('accesos', 2);
		this.paso(this.dirigido ? 'compacta.salen' : 'compacta.grado', { vertice: v, ini, fin, grado: fin - ini }, { activo: [v, `com:${v.id}`, this.comienzos[k], this.comienzos[k + 1]], encontrado: this.vecinos(v.id).map(n => n.arista) });
		this.leyendo = null;
		if (this.dirigido) {
			const llegan = this.destinos.filter(d => d.v === v.id);
			this.contar('accesos', this.destinos.length);
			this.paso('compacta.llegan', { vertice: v, grado: llegan.length }, { activo: [v], encontrado: [...llegan, ...this.aristas.filter(e => e.a === v.id)] }, this.vertices.length > 1 ? { respuesta: 1 } : {});
		}
	}

	// ---- Construir desde las aristas ------------------------------------------

	/** Dos pasadas por las aristas: contar para saber dónde empieza cada tramo, y repartir. */
	construir() {
		if (this.vertices.length === 0) {
			this.paso('construir.nada');
			return;
		}
		const total = this.aristas.length * (this.dirigido ? 1 : 2);
		this.comienzos = Array(this.nombres.length + 1).fill(null);
		this.destinos = Array(total).fill(null);
		this.paso('construir.empieza', { total });
		this.contarDestinos();
		this.sumarComienzos();
		this.repartirDestinos();
		this.apoyo = null;
		this.paso(total ? 'construir.fin' : 'construir.vacios');
	}

	contarDestinos() {
		const cuantos = this.nombres.map(id => this.aristas.filter(e => e.de === id || (!this.dirigido && e.a === id)).length);
		this.apoyo = { titulo: 'Cuántos destinos', valores: cuantos.map(n => this.dato(n)) };
		this.contar('aristas', this.aristas.length);
		this.paso(this.dirigido ? 'construir.cuentaSalen' : 'construir.cuenta', {}, { activo: this.apoyo.valores });
	}

	sumarComienzos() {
		const cuantos = this.apoyo.valores;
		const n = cuantos.length;
		const poner = (k, v) => {
			this.comienzos[k] = this.dato(v);
			this.contar('escrituras');
		};
		poner(0, 0);
		this.paso('construir.primero', { vertice: this.nombres[0] }, { activo: [`com:${this.nombres[0]}`], nuevo: [this.comienzos[0]] });
		// El segundo se ve despacio; los demás salen de la misma cuenta.
		if (n > 1) {
			poner(1, cuantos[0].v);
			this.paso('construir.segundo', { anterior: this.nombres[0], vertice: this.nombres[1], cuantos: cuantos[0], suma: this.comienzos[1] },
				{ activo: [`com:${this.nombres[1]}`], comparando: [cuantos[0]], nuevo: [this.comienzos[1]] }, this.dondeEmpieza(cuantos[0].v));
		}
		const resto = Math.min(n, 2);
		for (let k = resto; k <= n; k++) {
			poner(k, this.comienzos[k - 1].v + cuantos[k - 1].v);
		}
		this.paso('construir.resto', { total: this.comienzos.at(-1) }, { nuevo: this.comienzos.slice(resto) });
	}

	dondeEmpieza(bueno) {
		const opciones = [...new Set([bueno, 1, bueno + 1])].sort((a, b) => a - b);
		return { respuesta: { correcta: opciones.indexOf(bueno), opciones: opciones.map(n => `En la posición ${n}`) } };
	}

	repartirDestinos() {
		if (this.aristas.length === 0) {
			return;
		}
		// Una copia de los comienzos, que irá avanzando al llenarse cada tramo.
		const huecos = this.comienzos.slice(0, -1).map(d => this.copia(d));
		this.apoyo = { titulo: 'Primer hueco libre', valores: huecos };
		this.paso('construir.huecos', {}, { activo: huecos });
		const hechas = [];
		for (const arista of this.aristas) {
			const puestos = this.mitades(arista).map(([en, quien]) => {
				const hueco = huecos[this.nombres.indexOf(en)];
				const p = hueco.v;
				this.destinos[p] = this.dato(quien);
				hueco.v++;
				return { hueco, p, dato: this.destinos[p] };
			});
			this.contar('aristas');
			this.contar('escrituras', 2 * puestos.length);
			this.paso(this.dirigido ? 'construir.reparte' : 'construir.reparteDos', { arista: this.nombrar(arista), de: arista.de, a: arista.a, posicion: puestos[0].p, otra: puestos.at(-1).p },
				{ visitado: [...hechas], activo: [arista, ...puestos.map(x => x.hueco)], nuevo: puestos.map(x => x.dato) }, this.dondeCae(puestos[0].p, arista.de));
			hechas.push(arista);
		}
	}

	/** El hueco bueno, el siguiente y el comienzo del tramo. */
	dondeCae(p, en) {
		const [ini, fin] = this.tramo(en);
		const opciones = [...new Set([p, p + 1, ini, fin])].slice(0, 3).sort((a, b) => a - b);
		return { respuesta: { correcta: opciones.indexOf(p), opciones: opciones.map(n => `En la ${n}`) } };
	}

	describir() {
		return `${super.describir()} Destinos guardados: ${this.destinos.length}.`;
	}
}
