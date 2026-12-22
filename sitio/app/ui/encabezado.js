// Cabecera común: marca, buscador, tema y ayuda.

import { h, botonIcono, icono } from './dom.js';
import { aplicarTema, guardar, temaActual } from './preferencias.js';
import { buscar } from '../estructuras/catalogo.js';

export const direccion = (id, variante) => `estructura.html?e=${id}${variante ? `&v=${variante}` : ''}`;

export function encabezado({ migas } = {}) {
	aplicarTema();
	const tema = botonIcono(temaActual() === 'oscuro' ? 'sol' : 'luna', 'Cambiar entre tema claro y oscuro', () => {
		const nuevo = temaActual() === 'oscuro' ? 'claro' : 'oscuro';
		guardar('tema', nuevo);
		aplicarTema(nuevo);
		tema.replaceChildren(icono(nuevo === 'oscuro' ? 'sol' : 'luna'));
	});
	return h('header.cabecera', {},
		h('a.marca', { href: './', 'aria-label': 'Estructuras de datos, paso a paso: inicio' }, marca(), h('span', {}, 'Estructuras de datos', h('small', {}, 'paso a paso'))),
		migas && h('nav.migas', { 'aria-label': 'Dónde estás' }, migas),
		buscador(),
		h('div.cabecera-botones', {}, h('a.boton-icono', { href: 'guia.html', title: 'Cómo leer los dibujos', 'aria-label': 'Cómo leer los dibujos' }, icono('ayuda')), tema));
}

/** La marca son dos nodos de una lista: la primera pieza que se aprende. */
function marca() {
	const caja = document.createElement('span');
	caja.className = 'marca-dibujo';
	caja.innerHTML = '<svg viewBox="0 0 64 28" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2.4"><rect x="1.5" y="5" width="25" height="18" rx="4"/><path d="M17.5 5v18"/><rect x="42" y="5" width="20.5" height="18" rx="4" class="marca-nuevo"/><path d="M22 14h16" stroke-linecap="round"/></g><path d="M42 14l-7-3.6v7.2z" fill="currentColor"/></svg>';
	return caja;
}

export function buscador({ grande = false } = {}) {
	const lista = h('ul.resultados', { role: 'listbox', id: grande ? 'resultados-grande' : 'resultados', hidden: true });
	let elegido = -1;
	const campo = h('input.campo.campo-buscar', {
		type: 'search', placeholder: 'Buscar una estructura', 'aria-label': 'Buscar una estructura', role: 'combobox', 'aria-expanded': 'false', 'aria-controls': lista.id, autocomplete: 'off',
		oninput: () => pintar(), onfocus: () => campo.value && pintar(), onkeydown: e => {
			const opciones = [...lista.querySelectorAll('a')];
			if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
				e.preventDefault();
				elegido = Math.max(0, Math.min(opciones.length - 1, elegido + (e.key === 'ArrowDown' ? 1 : -1)));
				opciones.forEach((o, i) => o.parentElement.setAttribute('aria-selected', String(i === elegido)));
			}
			else if (e.key === 'Enter' && opciones.length) {
				location.href = opciones[Math.max(0, elegido)].href;
			}
			else if (e.key === 'Escape') {
				cerrar();
			}
		}
	});
	const cerrar = () => {
		lista.hidden = true;
		campo.setAttribute('aria-expanded', 'false');
	};
	const pintar = () => {
		elegido = -1;
		const halladas = campo.value.trim() ? buscar(campo.value).slice(0, 8) : [];
		lista.replaceChildren(...(halladas.length
			? halladas.map(e => h('li', { role: 'option' }, h('a', { href: direccion(e.id), tabIndex: -1 }, h('strong', {}, e.titulo), h('span', {}, e.resumen))))
			: [h('li.nada', {}, 'No hay ninguna con ese nombre. Prueba con «pila», «hash» o «grafo».')]));
		lista.hidden = !campo.value.trim();
		campo.setAttribute('aria-expanded', String(!lista.hidden));
	};
	const caja = h(`div.buscador${grande ? '.grande' : ''}`, { role: 'search' }, icono('buscar'), campo, lista);
	document.addEventListener('click', e => !caja.contains(e.target) && cerrar());
	if (!grande) {
		document.addEventListener('keydown', e => {
			if (e.key === '/' && !['INPUT', 'SELECT', 'TEXTAREA'].includes(document.activeElement?.tagName)) {
				e.preventDefault();
				campo.focus();
			}
		});
	}
	return caja;
}
