import { FlujoMaximo, enumerar } from './modelo.js';

/** Ford y Fulkerson en su forma más simple: vale el primer camino que aparezca. */
export class PorProfundidad extends FlujoMaximo {
	crear({ ejemplo, orden = 'letra' } = {}) {
		this.orden = orden;
		super.crear({ ejemplo });
	}

	limpiar() {
		super.limpiar();
		// En qué camino se usó cada tramo por última vez, para probarlos por turnos.
		this.usado = {};
		this.vez = 0;
	}

	/** Avanza mientras puede. Si se atasca, vuelve atrás y prueba por otro lado. */
	buscar(conDetalle) {
		this.alcanzados = [this.fuente];
		let v = this.fuente;
		while (v !== this.sumidero) {
			const tramo = this.salidas(v).find(t => !this.alcanzados.includes(t.a));
			if (!tramo && this.camino.length === 0) {
				return false;
			}
			if (tramo) {
				this.camino.push(tramo);
				this.alcanzados.push(tramo.a);
				v = tramo.a;
			}
			else {
				this.muertos.push(v);
				v = this.camino.pop().de;
			}
			if (conDetalle) {
				this.contarMovimiento(tramo, v);
			}
		}
		return true;
	}

	contarMovimiento(tramo, v) {
		if (!tramo) {
			this.contarPaso('vuelve', { muerto: this.vertice(this.muertos.at(-1)), v: this.vertice(v) }, this.puntaEn(v));
			return;
		}
		const clave = tramo.vuelta ? 'avanza.vuelta' : v === this.sumidero ? 'avanza.llega' : this.alcanzados.length === 2 ? 'avanza.primero' : 'avanza';
		this.contarPaso(clave, { v: this.vertice(tramo.de), w: this.vertice(v), cabe: this.cabe(tramo) }, this.puntaEn(v));
	}

	puntaEn(v) {
		return { activo: [...this.marcasDelCamino(), v] };
	}

	presentar(conDetalle) {
		if (conDetalle) {
			return;
		}
		const datos = { ...this.extremos(), camino: this.ruta(), muertos: enumerar(this.muertos) };
		this.contarPaso(this.muertos.length > 0 ? 'camino.rodeo' : 'camino', datos, {}, { respuesta: 0 });
		this.contarVueltas();
	}

	mover(cuanto) {
		super.mover(cuanto);
		this.vez++;
		this.camino.forEach(t => { this.usado[`${t.de}>${t.a}`] = this.vez; });
	}

	salidas(v) {
		const tramos = super.salidas(v);
		if (this.orden === 'letra') {
			return tramos;
		}
		const turno = t => this.usado[`${t.de}>${t.a}`] || 0;
		return tramos.sort((p, q) => turno(p) - turno(q));
	}

	/** Si dos caminos se van turnando, el resto de sus turnos se cuenta de una vez. */
	abreviar() {
		const [a, b, c] = this.caminos.slice(-3);
		if (!c || a.ruta !== c.ruta || a.cuanto !== c.cuanto || b.cuanto !== c.cuanto) {
			return;
		}
		const pareja = [b, c];
		let veces = 0;
		while (this.repite(pareja[veces % 2])) {
			this.contar('busquedas');
			this.mover(c.cuanto);
			veces++;
		}
		if (veces > 0) {
			this.olvidarBusqueda();
			this.caminos.push({ id: this.id('c'), ruta: veces === 1 ? 'Otro igual' : `Otros ${veces}, iguales`, tramos: c.tramos, cuanto: veces * c.cuanto });
			this.contarPaso('repetidos', { una: b.ruta, otra: c.ruta, cuanto: c.cuanto, veces, total: this.total(), ...this.extremos() }, { nuevo: [this.caminos.at(-1)] });
		}
	}

	repite({ ruta, cuanto }) {
		this.olvidarBusqueda();
		return this.buscar(false) && this.ruta() === ruta && Math.min(...this.camino.map(t => this.cabe(t))) === cuanto;
	}
}
