// Script clásico: pone el tema antes de pintar y avisa si se abrió con doble clic.
(function () {
	var tema = null;
	try { tema = JSON.parse(localStorage.getItem('edpp:tema')); } catch (e) { /* sin almacenamiento */ }
	if (!tema) { tema = window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches ? 'oscuro' : 'claro'; }
	document.documentElement.setAttribute('data-tema', tema);
	if (location.protocol === 'file:') {
		addEventListener('DOMContentLoaded', function () {
			document.body.innerHTML = '<main class="vacio"><h1>Ábrelo con el servidor incluido</h1>' +
				'<p>Los navegadores no dejan cargar esta página con doble clic. En la carpeta del proyecto, ejecuta <kbd>node herramientas/servir.mjs</kbd> y entra en la dirección que te muestre.</p></main>';
		});
	}
})();
