import { FlujoMaximo, enumerar, nombrar } from './modelo.js';

/**
 * Dinic: una sola medición de niveles sirve para varios caminos. Dentro de una fase
 * solo se baja de un nivel al siguiente, y lo que ya no sirve no se vuelve a probar.
 */
export class PorNiveles extends FlujoMaximo {
	limpiar() {
		super.limpiar();
		this.fase = 0;
		this.olvidarNiveles();
	}

	olvidarNiveles() {
		this.nivel = {};
		// Por cada vértice, los tramos que bajan un nivel y por cuál va.
		this.bajadas = {};
		this.turno = {};
		// Vértices desde los que ya no se puede bajar en esta fase.
		this.apagados = [];
	}

	unaFase() {
		this.unCamino();
	}

	/** Una fase entera: medir los niveles y empujar mientras se pueda seguir bajando. */
	siguiente(conDetalle) {
		const antes = this.nivel[this.sumidero];
		this.olvidarBusqueda();
		this.contar('busquedas');
		if (!this.medir(conDetalle, antes)) {
			return false;
		}
		let apagados = 0;
		while (this.bajar()) {
			const nuevos = this.apagados.slice(apagados);
			apagados = this.apagados.length;
			this.contarPaso(nuevos.length > 0 ? 'baja.rodeo' : 'baja', { camino: this.ruta(), apagados: enumerar(nuevos) });
			this.contarVueltas();
			this.empujar();
		}
		this.camino = [];
		this.contarPaso('fase.fin', { ...this.extremos(), n: this.nivel[this.sumidero] });
		return true;
	}

	// ---- Medir los niveles ------------------------------------------------------

	/** El nivel de un vértice es a cuántas aristas con sitio está de la fuente. */
	medir(conDetalle, antes) {
		this.olvidarNiveles();
		this.nivel[this.fuente] = 0;
		let ultimos = [this.fuente];
		for (let n = 1; ultimos.length > 0 && !(this.sumidero in this.nivel); n++) {
			const desde = ultimos;
			ultimos = [...new Set(desde.flatMap(v => this.salidas(v).map(t => t.a)))].filter(v => !(v in this.nivel)).sort();
			ultimos.forEach(v => { this.nivel[v] = n; });
			if (conDetalle && ultimos.length > 0) {
				this.contarNivel(n, ultimos);
			}
		}
		this.alcanzados = Object.keys(this.nivel);
		if (!(this.sumidero in this.nivel)) {
			this.olvidarNiveles();
			return false;
		}
		this.fase++;
		this.apagar(conDetalle, antes);
		return true;
	}

	contarNivel(n, nuevos) {
		const llega = nuevos.includes(this.sumidero);
		const clave = n === 1 ? (llega ? 'nivel.directo' : 'nivel.uno') : llega ? 'nivel.llega' : 'nivel';
		this.contarPaso(clave, { ...this.extremos(), n, antes: n - 1, nuevos: enumerar(nuevos) }, { nuevo: nuevos });
	}

	/** Se quedan solo los tramos que van de un nivel al siguiente. */
	apagar(conDetalle, antes) {
		for (const v of Object.keys(this.nivel)) {
			this.bajadas[v] = this.salidas(v).filter(t => this.nivel[t.a] === this.nivel[v] + 1);
			this.turno[v] = 0;
		}
		if (!conDetalle) {
			this.contarPaso('niveles.otra', { ...this.extremos(), antes, n: this.nivel[this.sumidero] }, {}, { respuesta: 0 });
			return;
		}
		const fuera = this.aristas.filter(e => this.apagada(e) && this.flujoDe(e.id) < e.peso);
		this.contarPaso(fuera.length > 0 ? 'apagar' : 'apagar.ninguna', { cuantas: fuera.length, aristas: nombrar(fuera) });
	}

	/** Si en esta fase no se puede bajar por una arista, ni a favor ni en contra. */
	apagada(e) {
		const sirve = vuelta => !this.sinUso({ arista: e.id, de: vuelta ? e.a : e.de, a: vuelta ? e.de : e.a, vuelta });
		return !sirve(false) && !sirve(true);
	}

	sinUso({ arista, de, a, vuelta }) {
		const baja = this.bajadas[de]?.some(t => t.arista === arista && t.vuelta === vuelta);
		return this.sumidero in this.bajadas && (!baja || this.apagados.includes(de) || this.apagados.includes(a));
	}

	// ---- Bajar de nivel en nivel --------------------------------------------------

	/** En profundidad, pero sin volver a probar lo que en esta fase ya ha fallado. */
	bajar() {
		this.olvidarBusqueda();
		let v = this.fuente;
		while (v !== this.sumidero) {
			const tramo = this.bajadas[v][this.turno[v]];
			if (!tramo) {
				if (v === this.fuente) {
					return false;
				}
				this.apagados.push(v);
				v = this.camino.pop().de;
			}
			else if (this.cabe(tramo) === 0 || this.apagados.includes(tramo.a)) {
				this.turno[v]++;
			}
			else {
				this.camino.push(tramo);
				v = tramo.a;
			}
		}
		return true;
	}

	contarPaso(clave, datos, marcas = {}, extra = {}) {
		super.contarPaso(clave, datos, { descartado: this.apagados, ...marcas }, extra);
	}
}
